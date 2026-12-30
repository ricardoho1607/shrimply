import { isExplicitFarmAction, type OrsonActivity, type OrsonOperation } from '../../shared/orsonAgentContract';
import { useState, useRef, useEffect } from 'react';
import { getAuth } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { orsonIdentityKey, OrsonRequestSession, OrsonSessionChangedError } from '../../orson/session';
import { requireCompleteOrsonResponse, OrsonIncompleteResponseError, type OrsonResponse } from '../../orson/responseCompletion';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import app, { db } from '@/config/firebase';
import { isOrsonRegionalFallbackError, SINGAPORE_REGION } from '../services/regionalCallable';
import { buildOrsonAnalysis } from '../../orson/pipeline';
import { extractDailyRecords14d } from '../../orson/metrics';
import { buildMortalityTrace } from '../../orson/mortalityDiagnostic';
import { friendlyOrsonRequestError } from '../../orson/requestError';
import {
  type OrsonAiFunction,
  isOrsonDailyLimitError,
} from '../../orson/aiUsage';
import {
  buildOrsonPromptPackage,
  buildOrsonRequestPrompt,
  isInitialOrsonMetricDefinition,
  cleanOrsonResponse,
  inferOrsonConversationRoute,
  ORSON_CLIENT_TIMEOUT_MS,
  ORSON_FALLBACK_RESPONSE,
  ORSON_MODEL_TIMEOUT_MS,
  ORSON_RESPONSE_TIMEOUT_MS,
  withOrsonTimeout,
} from '../../orson/promptBuilder';
import { normalizeOrsonCalibration } from '../../orson/learning';
import { buildOrsonPredictionSnapshotRequest } from '../../orson/predictionSnapshot';
import type { OrsonCalibrationProfile, OrsonConversationMessage, OrsonHarvestProjection, OrsonMortalityDiagnosticContext } from '../../orson/types';
import { loadCachedOrsonCalibration } from '../../orson/calibrationCache';
import { consumeOrsonCallableStream, type OrsonTextStreamChunk } from '../../orson/callableStream';
import { buildOrsonTimelineHint } from '../../orson/timelineHint';
import { buildOrsonResponsePreview, type OrsonResponsePreview } from '../../orson/responsePreview';
import type { OrsonPhotoAttachment } from '../../orson/photoTriage';

// Types for the chat history
interface Message {
  role: 'user' | 'model';
  parts: { text: string }[];
}

type OrsonAnalysis = ReturnType<typeof buildOrsonAnalysis>;

type SendMessageOptions = {
  companyId?: string;
  scopeInstruction?: string;
  timeZone?: string;
  aiFunction?: OrsonAiFunction;
  calibration?: OrsonCalibrationProfile | null;
  conversationHistory?: OrsonConversationMessage[];
  initialGeneralTurn?: boolean;
  onPartialResponse?: (text: string) => void;
  onPreview?: (preview: OrsonResponsePreview) => void;
  onActivity?: (activity: OrsonActivity) => void;
  onOperation?: (operation: OrsonOperation) => void;
  agentOperationIds?: string[];
  photoAttachment?: OrsonPhotoAttachment;
  onPhotoInspected?: (inspected: boolean) => void;
  onSuggestedPrompt?: (prompt: string) => void;
  projectionSnapshot?: {
    pond: Record<string, unknown>;
    projection: OrsonHarvestProjection;
  };
};

const CACHE_PREFIX = 'orson_cache_';
const CACHE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
const emitProgressiveText = async (
  text: string,
  onPartialResponse: ((text: string) => void) | undefined,
  assertCurrent: () => void,
) => {
  if (!onPartialResponse) return;
  assertCurrent();
  onPartialResponse(text);
};

const getCachedResponse = async (cacheKey: string | null): Promise<string | null> => {
  if (!cacheKey) return null;
  try {
    const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${cacheKey}`);
    if (!cached) return null;
    const parsed = JSON.parse(cached) as { timestamp?: unknown; text?: unknown };
    if (typeof parsed.timestamp !== 'number' || typeof parsed.text !== 'string') return null;
    return Date.now() - parsed.timestamp < CACHE_EXPIRY_MS ? parsed.text : null;
  } catch (error) {
    console.warn('Orson cache could not be read.', error);
    return null;
  }
};

const saveCachedResponse = async (cacheKey: string | null, text: string): Promise<void> => {
  if (!cacheKey) return;
  try {
    await AsyncStorage.setItem(`${CACHE_PREFIX}${cacheKey}`, JSON.stringify({ timestamp: Date.now(), text }));
  } catch (error) {
    console.warn('Orson cache could not be saved.', error);
  }
};

const formatMetric = (value: number | null | undefined, unit: string, decimals = 1) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return `${value.toFixed(decimals)}${unit}`;
};

const getRemoteOrsonLimit = (error: any): {
  aiFunction: OrsonAiFunction;
  quota: OrsonAiFunction | 'total' | 'monthly' | 'weekly-projection';
  limit: number;
  used: number;
} | null => {
  const code = typeof error?.code === 'string' ? error.code : '';
  const details = error?.details ?? error?.customData?.details;
  if (code !== 'functions/resource-exhausted' && code !== 'resource-exhausted') return null;
  if (!details || (details.aiFunction !== 'chat' && details.aiFunction !== 'projection')) return null;
  if (!Number.isFinite(details.limit) || !Number.isFinite(details.used)) return null;
  return {
    aiFunction: details.aiFunction,
    quota: details.quota === 'total' || details.quota === 'monthly' || details.quota === 'weekly-projection'
      ? details.quota
      : details.aiFunction,
    limit: Number(details.limit),
    used: Number(details.used),
  };
};

const applyMortalityContextToAnalysis = (
  baseAnalysis: OrsonAnalysis,
  mortalityContext: OrsonMortalityDiagnosticContext,
  userMessage: string,
  conversationHistory: OrsonConversationMessage[],
  now: Date,
): OrsonAnalysis => {
  const pond = baseAnalysis.normalizedPonds.find((item) => item.id === mortalityContext.pondId) ?? null;
  const selectedMetric = pond
    ? baseAnalysis.metrics.find((item) => item.pondId === pond.id) ?? null
    : null;
  if (!pond || !selectedMetric) return baseAnalysis;
  const mortalityTrace = buildMortalityTrace(pond, selectedMetric, now, mortalityContext);
  const promptPackage = buildOrsonPromptPackage({
    userMessage,
    metrics: baseAnalysis.metrics,
    reports: baseAnalysis.reports,
    outlooks: baseAnalysis.outlooks,
    conversationHistory,
    mortalityTrace,
    lookupRecords: (pondId: string | null, pondName: string) => {
      const target = baseAnalysis.normalizedPonds.find((item) => (pondId ? item.id === pondId : item.pondName === pondName));
      return target ? extractDailyRecords14d(target, target.asOfDate, 14, true) : [];
    },
  });
  return { ...baseAnalysis, promptPackage };
};

const buildLocalOrsonFallback = (analysis: OrsonAnalysis | null): string => {
  if (!analysis || analysis.metrics.length === 0) return ORSON_FALLBACK_RESPONSE;

  const focus = analysis.promptPackage.questionFocus;
  if (focus.route !== 'farm_analysis') return ORSON_FALLBACK_RESPONSE;
  const focusedReport = focus.focusedPondId
    ? analysis.reports.find((report) => report.pondId === focus.focusedPondId)
    : focus.focusedPondName
      ? analysis.reports.find((report) => report.pondName === focus.focusedPondName)
      : null;
  const report = focusedReport ?? [...analysis.reports]
    .sort((a, b) => {
      const rank = { info: 0, watch: 1, warning: 2, critical: 3 };
      return rank[b.overallSeverity] - rank[a.overallSeverity];
    })[0];

  if (!report) return ORSON_FALLBACK_RESPONSE;

  const metrics = analysis.metrics.find((item) => item.pondId === report.pondId || item.pondName === report.pondName);
  const outlook = analysis.outlooks.find((item) => item.pondId === report.pondId || item.pondName === report.pondName);
  const topFindings = report.findings.slice(0, 2);
  const metricLine = [
    formatMetric(metrics?.latestMbwG, 'g MBW'),
    formatMetric(metrics?.estimatedBiomassKg, 'kg biomass', 0),
    formatMetric(metrics?.estimatedSurvivalPercent, '% SR', 0),
    formatMetric(metrics?.fcr, ' FCR', 2),
  ].filter(Boolean).join(', ');

  const lines = [
    `The AI summary is unavailable right now, but Orson's calculated report is available.`,
    `${report.pondName}: ${report.overallSeverity.toUpperCase()}${outlook ? `, 72-hour outlook ${outlook.direction}` : ''}.`,
  ];

  if (metricLine) lines.push(`Current estimate: ${metricLine}.`);

  if (topFindings.length > 0) {
    lines.push(...topFindings.map((finding) => `- ${finding.summary} ${finding.recommendation}`));
  } else {
    lines.push('- No warning or critical pattern was detected from the connected records.');
  }

  return lines.join('\n');
};

export const useGemini = () => {
  const { user, company, loading: authLoading } = useAuth();
  const identity = !authLoading && user?.companyId === company?.id ? orsonIdentityKey(user?.uid, company?.id) : null;
  const requestSessionRef = useRef<OrsonRequestSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [sessionIdentity, setSessionIdentity] = useState(identity);
  if (sessionIdentity !== identity) {
    setSessionIdentity(identity);
    setChatHistory([]); setLoading(false); setError(null);
  }
  useEffect(() => () => requestSessionRef.current?.cancel(), [identity]);
  
  const chatSessionRef = useRef<any>(null);

  const sendMessage = async (
    userMessage: string,
    allPonds: any[],
    options: SendMessageOptions = {},
  ) => {
    requestSessionRef.current?.cancel();
    const session = new OrsonRequestSession(identity);
    requestSessionRef.current = session;
    const assertCurrent = () => {
      session.assertCurrent();
      if (getAuth(app).currentUser?.uid !== user?.uid || options.companyId !== company?.id) throw new OrsonSessionChangedError();
    };
    assertCurrent();
    const farmAction = isExplicitFarmAction(userMessage);
    const explicitAction = Boolean(options.onOperation) && farmAction;
    const requestStartedAt = Date.now();
    setLoading(true);
    setError(null);
    let analysis: OrsonAnalysis | null = null;
    const conversationHistory = options.conversationHistory ?? chatHistory.map((message) => ({
      role: message.role,
      text: message.parts.map((part) => part.text).join('\n'),
    }));

    try {
      if (!explicitAction && (!allPonds || allPonds.length === 0) && inferOrsonConversationRoute(userMessage, conversationHistory) === 'farm_analysis') {
        setLoading(false);
        return "I don't have pond records connected yet. Add pond, water-quality, feed, or sampling data so I can calculate a real Orson risk report.";
      }

      const skipPondAnalysis = options.initialGeneralTurn === true && !conversationHistory.length
        && !options.scopeInstruction && !options.projectionSnapshot && !farmAction
        && (options.aiFunction ?? 'chat') === 'chat' && isInitialOrsonMetricDefinition(userMessage, allPonds);
      let calibration = options.calibration;
      let calibrationMs = 0;
      if (!skipPondAnalysis && calibration === undefined && options.companyId) {
        const calibrationStartedAt = Date.now();
        try {
          calibration = await loadCachedOrsonCalibration(options.companyId, async () => {
            const calibrationSnap = await getDoc(doc(db, 'companies', options.companyId!, 'orsonCalibration', 'current'));
            return normalizeOrsonCalibration(calibrationSnap.exists() ? calibrationSnap.data() : null);
          });
        } catch (calibrationError) {
          console.warn('Orson calibration could not be loaded; using safe defaults.', calibrationError);
          calibration = null;
        }
        calibrationMs = Date.now() - calibrationStartedAt;
      }

      const analysisStartedAt = Date.now();
      const analysisNow = new Date();
      assertCurrent();
      analysis = buildOrsonAnalysis(skipPondAnalysis ? [] : allPonds, userMessage, analysisNow, calibration, undefined, options.timeZone, conversationHistory);
      if (!explicitAction && analysis.diagnosticRequest.requested && analysis.diagnosticRequest.status !== 'selected') {
        setLoading(false);
        return analysis.diagnosticRequest.status === 'ambiguous'
          ? 'More than one pond has recent mortality. Name the pond so I can trace its previous 14 days without mixing pond histories.'
          : 'I could not find a recent mortality record to investigate. Name the pond and record the mortality observation first.';
      }

      let previewCache: { key: string | null; text: string | null } | undefined;
      if (options.onPreview && !farmAction) {
        const preview = buildOrsonResponsePreview(analysis);
        if (preview) {
          const key = options.scopeInstruction ? null : analysis.promptPackage.cacheKey;
          const text = await getCachedResponse(key ? session.storageKey('cache', key) : null);
          previewCache = { key, text };
          assertCurrent();
          if (!text) options.onPreview(preview);
        }
      }

      if (!explicitAction && analysis.diagnosticRequest.requested && analysis.diagnosticRequest.pondId && options.companyId) {
        const diagnosticPondId = analysis.diagnosticRequest.pondId;
        try {
          const functions = getFunctions(app);
          const getMortalityContext = httpsCallable<
            { companyId: string; pondId: string; windowEnd?: string },
            OrsonMortalityDiagnosticContext
          >(functions, 'getOrsonMortalityContext');
          const contextResult = await withOrsonTimeout(
            getMortalityContext({
              companyId: options.companyId,
              pondId: diagnosticPondId,
              windowEnd: analysis.promptPackage.mortalityTrace?.windowEnd,
            }),
            ORSON_RESPONSE_TIMEOUT_MS,
            'Orson diagnostic context timed out.',
          );
          analysis = applyMortalityContextToAnalysis(
            analysis,
            contextResult.data,
            userMessage,
            conversationHistory,
            analysisNow,
          );
        } catch (contextError) {
          console.warn('Orson mortality context could not be loaded; using pond records only.', contextError);
          // Reuse the initial analysis, which already built the mortality trace with default unavailable sources.
        }
      }
      assertCurrent();
      const analysisMs = Date.now() - analysisStartedAt;

      if (!explicitAction && analysis.promptPackage.exactRecordAnswer) {
        const exactText = analysis.promptPackage.exactRecordAnswer;
        await emitProgressiveText(exactText, options.onPartialResponse, assertCurrent);
        setChatHistory((previous) => [
          ...previous,
          { role: 'user', parts: [{ text: userMessage }] },
          { role: 'model', parts: [{ text: exactText }] },
        ]);
        setLoading(false);
        return exactText;
      }

      const cacheKey = (options.scopeInstruction || options.photoAttachment) ? null : analysis.promptPackage.cacheKey;
      const cachedText = previewCache && previewCache.key === cacheKey ? previewCache.text
        : await getCachedResponse(cacheKey ? session.storageKey('cache', cacheKey) : null);
      assertCurrent();
      if (!explicitAction && cachedText) {
        await emitProgressiveText(cachedText, options.onPartialResponse, assertCurrent);
        setChatHistory((previous) => [
          ...previous,
          { role: 'user', parts: [{ text: userMessage }] },
          { role: 'model', parts: [{ text: cachedText }] },
        ]);
        setLoading(false);
        return cachedText;
      }

      const functions = getFunctions(app);
      if (options.companyId && options.projectionSnapshot) {
        assertCurrent();
        try {
          const snapshotRequest = buildOrsonPredictionSnapshotRequest(
            options.companyId,
            options.projectionSnapshot.pond,
            options.projectionSnapshot.projection,
          );
          const recordPrediction = httpsCallable(functions, 'recordOrsonPrediction');
          recordPrediction(snapshotRequest).catch((predictionError) => {
            console.warn('Orson prediction snapshot could not be recorded.', predictionError);
          });
        } catch (predictionError) {
          console.warn('Orson prediction snapshot could not be recorded.', predictionError);
        }
      }
      assertCurrent();
      const generateOrsonResponse = httpsCallable<
        { agentOperationIds?: string[]; agentVersion?: number; companyId?: string; systemInstruction?: string; prompt: string; userMessage: string; questionRoute: string; mode: 'standard' | 'pond_diagnostic' | 'mortality_diagnostic'; aiFunction: OrsonAiFunction; timelineHint?: ReturnType<typeof buildOrsonTimelineHint>; photoAttachment?: { uploadId: string; category: string } },
        OrsonResponse,
        OrsonTextStreamChunk
      >(functions, 'generateOrsonResponse', { timeout: ORSON_MODEL_TIMEOUT_MS });
      const generateOrsonResponseSingapore = httpsCallable<
        { agentOperationIds?: string[]; agentVersion?: number; companyId?: string; systemInstruction?: string; prompt: string; userMessage: string; questionRoute: string; mode: 'standard' | 'pond_diagnostic' | 'mortality_diagnostic'; aiFunction: OrsonAiFunction; timelineHint?: ReturnType<typeof buildOrsonTimelineHint>; photoAttachment?: { uploadId: string; category: string } },
        OrsonResponse,
        OrsonTextStreamChunk
      >(getFunctions(app, SINGAPORE_REGION), 'generateOrsonResponseSingapore', { timeout: ORSON_MODEL_TIMEOUT_MS });

      const timelineHint = (options.aiFunction ?? 'chat') === 'chat' && !farmAction
        ? buildOrsonTimelineHint(userMessage, analysis.promptPackage.questionFocus)
        : undefined;
      const requestPayload = {
        ...(timelineHint ? { timelineHint } : {}),
        ...(options.photoAttachment ? { photoAttachment: { uploadId: options.photoAttachment.uploadId, category: options.photoAttachment.category } } : {}),
          companyId: options.companyId,
        agentVersion: options.onOperation ? 1 : undefined,
        agentOperationIds: options.onOperation ? options.agentOperationIds?.slice(-10) : undefined,
        // Supported Standard backends construct their own system instruction.
        ...(analysis.promptPackage.questionFocus.analysisMode !== 'standard'
          ? { systemInstruction: analysis.promptPackage.systemInstruction } : {}),
        prompt: buildOrsonRequestPrompt(analysis.promptPackage.context, analysis.promptPackage.userMessage, options.scopeInstruction),
        userMessage: explicitAction && options.scopeInstruction
          ? `${analysis.promptPackage.userMessage}\n\n${options.scopeInstruction}`
          : analysis.promptPackage.userMessage,
          questionRoute: analysis.promptPackage.questionFocus.route,
          mode: analysis.promptPackage.questionFocus.analysisMode,
          aiFunction: options.aiFunction ?? 'chat',
      };
      const callableSupportsStreaming = typeof (generateOrsonResponseSingapore as unknown as { stream?: unknown }).stream === 'function';
      const fallbackSupportsStreaming = typeof (generateOrsonResponse as unknown as { stream?: unknown }).stream === 'function';
      let resultData: OrsonResponse;
      let firstChunkMs: number | null = null;
      if (callableSupportsStreaming) {
        let receivedStreamEvent = false;
        const streamOptions = {
          request: requestPayload,
          timeoutMs: ORSON_CLIENT_TIMEOUT_MS,
          signal: session.signal,
          onActivity: (activity: OrsonActivity) => { receivedStreamEvent = true; assertCurrent(); options.onActivity?.(activity); },
          onOperation: (operation: OrsonOperation) => { receivedStreamEvent = true; assertCurrent(); options.onOperation?.(operation); },
          onPartialResponse: (partialText: string) => {
            receivedStreamEvent = true;
            assertCurrent();
            const text = cleanOrsonResponse(partialText);
            if (firstChunkMs === null && text.trim()) firstChunkMs = Date.now() - requestStartedAt;
            options.onPartialResponse?.(text);
          },
        };
        try {
          resultData = await consumeOrsonCallableStream({
            callable: generateOrsonResponseSingapore,
            ...streamOptions,
          });
        } catch (streamError) {
          if (
            receivedStreamEvent ||
            streamError instanceof OrsonIncompleteResponseError ||
            streamError instanceof OrsonSessionChangedError ||
            !isOrsonRegionalFallbackError(streamError)
          ) {
            throw streamError;
          }
          assertCurrent();
          if (fallbackSupportsStreaming) {
            resultData = await consumeOrsonCallableStream({
              callable: generateOrsonResponse,
              ...streamOptions,
            });
          } else {
            const fallbackResult = await withOrsonTimeout(
              generateOrsonResponse(requestPayload),
              ORSON_CLIENT_TIMEOUT_MS,
              'Orson is taking too long to respond. Please try again.',
            );
            resultData = fallbackResult.data;
            const fallbackText = cleanOrsonResponse(requireCompleteOrsonResponse(resultData));
            if (fallbackText.trim()) firstChunkMs = Date.now() - requestStartedAt;
            await emitProgressiveText(fallbackText, options.onPartialResponse, assertCurrent);
          }
        }
      } else {
        let result;
        try {
          result = await withOrsonTimeout(
            generateOrsonResponseSingapore(requestPayload),
            ORSON_CLIENT_TIMEOUT_MS,
            'Orson is taking too long to respond. Please try again.',
          );
        } catch (regionalError) {
          if (!isOrsonRegionalFallbackError(regionalError, { streaming: false })) throw regionalError;
          assertCurrent();
          result = await withOrsonTimeout(
            generateOrsonResponse(requestPayload),
            ORSON_CLIENT_TIMEOUT_MS,
            'Orson is taking too long to respond. Please try again.',
          );
        }
        resultData = result.data;
        const fallbackText = cleanOrsonResponse(requireCompleteOrsonResponse(resultData));
        if (fallbackText.trim()) firstChunkMs = Date.now() - requestStartedAt;
        await emitProgressiveText(fallbackText, options.onPartialResponse, assertCurrent);
      }
      assertCurrent();
      resultData.operations?.forEach(operation => options.onOperation?.(operation));
      if (options.photoAttachment) options.onPhotoInspected?.(resultData.photoInspected === true);
      options.onSuggestedPrompt?.(typeof resultData.suggestedPrompt === 'string' ? resultData.suggestedPrompt.trim() : '');
      const text = cleanOrsonResponse(requireCompleteOrsonResponse(resultData));
      if (resultData.safeToCache === true && cacheKey) void saveCachedResponse(session.storageKey('cache', cacheKey), text);
      console.info('orson_client_latency', {
        route: analysis.promptPackage.questionFocus.route,
        promptChars: requestPayload.prompt.length,
        calibrationMs,
        analysisMs,
        firstChunkMs,
        totalMs: Date.now() - requestStartedAt,
      });

      setChatHistory(prev => [
        ...prev,
        { role: 'user', parts: [{ text: userMessage }] },
        { role: 'model', parts: [{ text: text }] }
      ]);

      setLoading(false);
      return text;

    } catch (err: any) {
      assertCurrent();
      if (err instanceof OrsonIncompleteResponseError) {
        setLoading(false);
        throw err;
      }
      console.warn("Orson request failed:", err);
      setLoading(false);

      // Handle Rate Limiting (Free Tier 429)
      if (err.message?.includes("429")) {
        setError("Daily limit reached.");
        return "I've shared all my wisdom for today! My daily quota is full, but I'll be refreshed at 3:00 AM farm time.";
      }

      const remoteLimit = getRemoteOrsonLimit(err);
      if (remoteLimit) {
        if (remoteLimit.quota === 'monthly') {
          setError("Monthly limit reached.");
          return `This company's monthly Orson limit is full (${remoteLimit.used}/${remoteLimit.limit}). Upgrade the plan or try again next month.`;
        }
        if (remoteLimit.quota === 'weekly-projection') {
          setError("Weekly limit reached.");
          return `This company's weekly projection limit is full (${remoteLimit.used}/${remoteLimit.limit}). Please try again next week.`;
        }
        const label = remoteLimit.quota === 'total'
          ? 'request'
          : remoteLimit.aiFunction === 'projection' ? 'projection analysis' : 'chat';
        setError("Daily limit reached.");
        return `Today's Orson ${label} limit is full (${remoteLimit.used}/${remoteLimit.limit}). Please try again after 3:00 AM farm time.`;
      }

      // Keep support for the legacy local error shape during rollout.
      if (isOrsonDailyLimitError(err)) {
        const label = err.aiFunction === 'projection' ? 'projection analysis' : 'chat';
        setError("Daily limit reached.");
        return `Today's Orson ${label} limit is full (${err.used}/${err.limit}). Please try again after 3:00 AM farm time.`;
      }

      let localFallback: string;
      if (explicitAction) {
        localFallback = 'Orson could not prepare your entry. No save was confirmed. Please retry, or enter the values in the pond or Lab Reports form.';
      } else {
        const recognizedError = friendlyOrsonRequestError(err, '', userMessage);
        localFallback = recognizedError || buildLocalOrsonFallback(analysis);
      }
      setError(localFallback);
      return localFallback;
    }
  };

  const stopGeneration = () => {
    requestSessionRef.current?.cancel();
    setLoading(false);
  };

  const clearChat = () => {
    requestSessionRef.current?.cancel();
    setLoading(false);
    setError(null);
    setChatHistory([]);
    chatSessionRef.current = null;
  };

  return { sendMessage, stopGeneration, clearChat, chatHistory, loading, error };
};
