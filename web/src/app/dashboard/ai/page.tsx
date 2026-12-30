"use client";
import { confirmAppAction } from '@/lib/appDialogs';

import { memo, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  ArrowUp,
  Camera,
  Check,
  ChevronDown,
  ClipboardCheck,
  Cloud,
  Copy,
  Droplets,
  Ellipsis,
  MessageSquare,
  MessageSquarePlus,
  Package,
  PanelLeft,
  Search,
  Square,
  Trash2,
  AlertCircle,
  X,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { app, auth, db } from '@/lib/firebase';
import { callRegionalCallable } from '@/lib/regionalCallable';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { MorningRoundItem } from '../../../../../orson/morningRounds';
import type { MorningEntryTarget } from '@/components/orson/MorningWaterCard';
import type { OrsonCommand } from '../../../../../shared/orsonAgentContract';
import { getFarmDateKey } from '../../../../../shared/farmDate';

const AgentCards = dynamic(() => import('@/components/orson/AgentCards'), { ssr: false });
const AgentInputTools = dynamic(() => import('@/components/orson/AgentInputTools'), { ssr: false });
const OrsonInlineCharts = dynamic(() => import('@/components/orson/OrsonInlineCharts'), { ssr: false });
const MorningRoundsPanel = dynamic(() => import('@/components/orson/MorningRoundsPanel'), { ssr: false });
const MorningWaterCard = dynamic(() => import('@/components/orson/MorningWaterCard'), { ssr: false });
import {
  getPhotoCategoryMeta,
  isAllowedTriageImage,
  ORSON_PHOTO_CATEGORIES,
  type OrsonPhotoAttachment,
  type OrsonPhotoCategory,
} from '../../../../../orson/photoTriage';
import { useAgentOperations } from '../../../../../orson/useAgentOperations';
import { linkOperationToReply, unlinkedDraftOperationIds, upsertReplyWithOperations } from '../../../../../orson/conversationOperations';
import { useOrsonWait } from '../../../../../orson/useOrsonWait';
import { trendDescription, trendSymbols } from '../../../../../orson/trend';
import { orsonIdentityKey, OrsonSessionChangedError } from '../../../../../orson/session';
import { cleanOrsonResponse, isInitialOrsonMetricDefinition } from '../../../../../orson/promptBuilder';
import { parseOrsonMessageBlocks } from '../../../../../orson/messageBlocks';
import { OrsonIncompleteResponseError } from '../../../../../orson/responseCompletion';
import type { OrsonResponsePreview } from '../../../../../orson/responsePreview';
import { agentActivityLabel } from '../../../../../shared/orsonAgentPresentation';
import {
  buildOrsonShareText,
  createOrsonThreadId,
  deriveOrsonThreadTitle,
  mergeOrsonThreads,
  resolveAiSuggestedPrompt,
  sanitizeThreadMessages,
  type OrsonThreadRecord,
} from '../../../../../orson/phase1Helpers';
import {
  parseStoredThreads,
  removeThreadFromList,
  saveLocalThreads,
  threadsLocalStorageKey,
  upsertThreadInList,
  type OrsonThreadSyncState,
} from '../../../../../orson/threadStore';
import {
  deleteRemoteOrsonThread,
  saveRemoteOrsonThread,
  subscribeUserOrsonThreads,
} from '../../../../../orson/firestoreThreadSync';
import { useGemini } from '@/hooks/useGemini';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDashboardCopy } from '@/hooks/useDashboardCopy';
import { useAuth } from '@/contexts/AuthContext';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';
import { useCompanyCycles } from '@/hooks/useDashboardData';
import { isEnterpriseCycleOpen, type EnterpriseCycleRecord } from '../../../../../shared/enterpriseCycles';

interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  message: string;
  timestamp: Date;
  retryPrompt?: string;
  operationIds?: string[];
  pondId?: string;
  pondName?: string;
  cycleId?: string;
  cycleName?: string;
  savedRecords?: string;
  photoLabel?: string;
  photoNotice?: string;
  suggestedPrompt?: string;
}

const OrsonAnswerContent = memo(function OrsonAnswerContent({ message, tableLabel, complete, language }: {
  message: string; tableLabel: string; complete: boolean; language: string;
}) {
  const blocks = parseOrsonMessageBlocks(cleanOrsonResponse(message), { showTrends: complete });
  return <div className="orson-answer">{blocks.map((block, index) => {
    if (block.type === 'sources') return <details key={index} className="orson-sources" style={{ marginTop: 8 }}>
      <summary style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: '#dce7f3', color: '#0d2137', listStyle: 'none' }}>
        {language === 'id' ? `Sumber · ${block.items.length}` : `${block.items.length === 1 ? 'Source' : 'Sources'} · ${block.items.length}`}
      </summary>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {block.items.map((source) => (
          <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: '#eef1f3', color: '#0d2137', textDecoration: 'none' }}>
            <span>{source.title}</span>
          </a>
        ))}
      </div>
    </details>;
    if (block.type === 'trends') return <div key={index} className="orson-trends">
      {block.items.map((item, line) => (
        <div key={line} className="orson-trend" role="img" aria-label={trendDescription(item, language)}>
          <div className="orson-trend-heading">
            <span>{item.label}</span>
            <span className="orson-change">{trendSymbols[item.direction]}{item.change && ' ' + item.change}</span>
          </div>
          <strong>{item.before} → {item.after}{item.unit && <small> {item.unit}</small>}</strong>
        </div>
      ))}
    </div>;
    if (block.type === 'list') {
      const List = block.ordered ? 'ol' : 'ul';
      return <List key={index} start={block.ordered ? block.start : undefined}>{block.items.map((item, line) => <li key={line}>{item}</li>)}</List>;
    }
    if (block.type === 'heading') return <h3 key={index}>{block.text}</h3>;
    if (block.type === 'quote') return <blockquote key={index}>{block.text}</blockquote>;
    if (block.type !== 'table') return <p key={index}>{block.text.trim()}</p>;
    return <div key={index} role="region" aria-label={tableLabel} tabIndex={0} className="orson-table-region">
      <table>
        <thead><tr>{block.headers.map((cell,column)=><th scope="col" key={column}>{cell}</th>)}</tr></thead>
        <tbody>{block.rows.map((row,line)=><tr key={line}>{row.map((cell,column)=><td key={column}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>;
  })}</div>;
});

type PondContext = {
  id: string;
  pondName?: string;
  supplier?: string;
  plSupplier?: string;
  cycleStatus?: 'active' | 'ended';
  cycleId?: string | null;
  [key: string]: unknown;
};

const starterQuestions = [
  { icon: Activity, label: 'Farm check', question: 'What should I check on the farm today based on the latest saved pond records?' },
  { icon: Package, label: 'Feed trends', question: 'Compare recorded feed totals over the last 7 days and flag any gaps.' },
  { icon: Droplets, label: 'Water readings', question: 'Show the latest saved water readings with their dates.' },
] as const;

const toChatMessages = (records: Array<Record<string, unknown>>): ChatMessage[] =>
  records
    .filter((message): message is Record<string, unknown> & { id: string; type: 'user' | 'ai'; message: string; timestamp: string } => {
      return Boolean(
        message && message.id !== 'welcome' &&
        (message.type === 'user' || message.type === 'ai') &&
        typeof message.message === 'string' &&
        typeof message.id === 'string',
      );
    })
    .map((message) => ({
      id: message.id,
      type: message.type,
      message: message.message,
      retryPrompt: typeof message.retryPrompt === 'string' ? message.retryPrompt : undefined,
      pondId: typeof message.pondId === 'string' ? message.pondId : undefined,
      pondName: typeof message.pondName === 'string' ? message.pondName : undefined,
      cycleId: typeof message.cycleId === 'string' ? message.cycleId : undefined,
      cycleName: typeof message.cycleName === 'string' ? message.cycleName : undefined,
      savedRecords: typeof message.savedRecords === 'string' ? message.savedRecords : undefined,
      suggestedPrompt: typeof message.suggestedPrompt === 'string' && message.suggestedPrompt.trim() ? message.suggestedPrompt.trim() : undefined,
      operationIds: Array.isArray(message.operationIds)
        ? message.operationIds.filter((id): id is string => typeof id === 'string').slice(-10)
        : undefined,
      timestamp: new Date(String(message.timestamp)),
    }));

const parseStoredMessages = (value: string | null): ChatMessage[] | null => {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    return toChatMessages(parsed);
  } catch {
    return null;
  }
};

const getPersistentWebStorage = (): Storage | null => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Ignore restricted storage access.
  }
  try {
    if (typeof sessionStorage !== 'undefined') return sessionStorage;
  } catch {
    // Ignore restricted storage access.
  }
  return null;
};

export default function OrsonAIPage() {
  const { user, company, loading, companyLoading } = useAuth();
  const identity = !loading && !companyLoading && user?.companyId === company?.id
    ? orsonIdentityKey(user?.uid, company?.id) : null;
  if (!identity) return null;
  return <OrsonChat key={identity} identity={identity} companyId={company!.id} uid={user!.uid} />;
}

function OrsonChat({ identity, companyId, uid }: { identity: string; companyId: string; uid: string }) {
  const copy = useDashboardCopy();
  const { currentLanguage } = useLanguage();
  const { company } = useAuth();
  const hasPermission = useFarmPermissions();
  const canUseOrson = hasPermission('useOrson');
  const [ponds, setPonds] = useState<PondContext[]>([]);
  const [pondsReady, setPondsReady] = useState(false);
  const [pondLoadError, setPondLoadError] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedPondId, setSelectedPondId] = useState('');
  const [threadsOpen, setThreadsOpen] = useState(false);
  const [roundsOpen, setRoundsOpen] = useState(false);
  const [checkedRoundPonds, setCheckedRoundPonds] = useState<string[]>([]);
  const [morningEntryTarget, setMorningEntryTarget] = useState<MorningEntryTarget | null>(null);
  const [morningEntryError, setMorningEntryError] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<{ file: File; previewUrl: string; category: OrsonPhotoCategory } | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [syncState, setSyncState] = useState<OrsonThreadSyncState>('local');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const { data: cycles, loading: cyclesLoading, error: cyclesError } = useCompanyCycles<EnterpriseCycleRecord>('asc', canUseOrson);
  const availableCycles = cycles.filter(isEnterpriseCycleOpen);
  const openCycles = availableCycles.map(cycle => ({
    ...cycle,
    ponds: ponds.filter(pond => pond.cycleId === cycle.id || (!pond.cycleId && availableCycles.length === 1)),
  }));

  const storageKey = `orson_messages_v3:${identity}:`;
  const generation = useRef(0);

  const initialThreadState = useMemo(() => {
    const store = getPersistentWebStorage();
    const storedThreads = store
      ? parseStoredThreads(store.getItem(threadsLocalStorageKey(identity)), companyId)
      : [];
    const legacySession = typeof sessionStorage !== 'undefined'
      ? parseStoredMessages(sessionStorage.getItem(storageKey))
      : null;

    if (storedThreads.length) {
      const latest = storedThreads[0];
      return {
        threads: storedThreads,
        activeThreadId: latest.id,
        messages: toChatMessages(latest.messages as unknown as Array<Record<string, unknown>>),
      };
    }
    if (legacySession?.length) {
      const migratedId = createOrsonThreadId();
      const now = Date.now();
      const migrated: OrsonThreadRecord = {
        id: migratedId,
        companyId,
        title: deriveOrsonThreadTitle(legacySession, 'Chat'),
        createdAt: now,
        updatedAt: now,
        messages: sanitizeThreadMessages(legacySession),
      };
      return {
        threads: [migrated],
        activeThreadId: migratedId,
        messages: legacySession,
      };
    }
    return {
      threads: [] as OrsonThreadRecord[],
      activeThreadId: createOrsonThreadId(),
      messages: [] as ChatMessage[],
    };
  }, [companyId, identity, storageKey]);

  const [threads, setThreads] = useState<OrsonThreadRecord[]>(initialThreadState.threads);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialThreadState.activeThreadId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialThreadState.messages);
  const [inputText, setInputText] = useState('');
  const [streamingReply, setStreamingReply] = useState<{ id: string; retryPrompt: string } | null>(null);
  const streamingReplyId = streamingReply?.id;
  const [preview, setPreview] = useState<OrsonResponsePreview | null>(null);

  const { sendMessage, stopGeneration, loading, clearChat, error } = useGemini();
  const waitingLabel = useOrsonWait(loading && !streamingReplyId, currentLanguage);
  const agentTransport = useCallback(async (name: string, data: Record<string, unknown>) => {
    if (auth.currentUser?.uid !== uid || !navigator.onLine) throw new Error('Reconnect and sign in to use farm actions.');
    if (name === 'executeOrsonAction' || name === 'confirmOrsonOperation') {
      return (await callRegionalCallable(app, name, data, { timeout: 150000, failoverMode: 'not-found-only' })).data;
    }
    return (await httpsCallable(getFunctions(app), name, { timeout: 150000 })(data)).data;
  }, [uid]);
  const agent = useAgentOperations(companyId, uid, agentTransport, typeof window === 'undefined' ? undefined : window.localStorage, loading);

  const transcriptRef = useRef<HTMLDivElement>(null);
  const followTranscript = useRef(true);
  const transcriptTarget = useRef(0);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const contextMenuRef = useRef<HTMLDetailsElement>(null);
  const activeThreadIdRef = useRef(activeThreadId);
  const threadsRef = useRef(threads);
  const deepLinkAppliedRef = useRef(false);
  activeThreadIdRef.current = activeThreadId;
  threadsRef.current = threads;

  const contextDisabled = loading || agent.busy || !pondsReady;
  const initialUnscopedTurn = !messages.length && !selectedCycleId && !selectedPondId && !agent.operations.length;
  const canSendBeforePonds = (question: string) =>
    initialUnscopedTurn && !pondLoadError && isInitialOrsonMetricDefinition(question, ponds);
  const isCycleAvailable = (id: string) => openCycles.some(cycle => cycle.id === id && cycle.ponds.length > 0);
  const isPondAvailable = (id: string) => ponds.some(pond => pond.id === id);

  // Read deep-link query params (?pondId=...&cycleId=...&prompt=...) once on entry.
  useEffect(() => {
    if (deepLinkAppliedRef.current || typeof window === 'undefined' || !window.location?.search) return;
    const params = new URLSearchParams(window.location.search);
    const linkedPondId = params.get('pondId') || '';
    const linkedCycleId = params.get('cycleId') || '';
    const linkedPrompt = params.get('prompt') || '';
    if (!linkedPondId && !linkedCycleId && !linkedPrompt) return;
    deepLinkAppliedRef.current = true;
    if (messagesRef.current.length) {
      setActiveThreadId(createOrsonThreadId());
      setMessages([]);
    }
    if (linkedPondId) {
      setSelectedPondId(linkedPondId);
      setSelectedCycleId('');
    } else if (linkedCycleId) {
      setSelectedCycleId(linkedCycleId);
      setSelectedPondId('');
    }
    if (linkedPrompt) {
      setInputText(linkedPrompt);
      composerRef.current?.focus();
    }
    try {
      window.history?.replaceState?.({}, '', '/dashboard/ai');
    } catch {
      // Ignore history errors in restricted environments.
    }
  }, []);

  // Subscribe to synced Firestore threads when available.
  useEffect(() => {
    if (!canUseOrson) return;
    return subscribeUserOrsonThreads({
      db,
      uid,
      companyId,
      onSyncState: setSyncState,
      onThreads: (remoteThreads) => {
        if (auth.currentUser?.uid !== uid) return;
        setThreads((prev) => {
          const merged = mergeOrsonThreads(prev, remoteThreads);
          saveLocalThreads(getPersistentWebStorage(), identity, merged);
          return merged;
        });
      },
    });
  }, [canUseOrson, companyId, identity, uid]);

  const todayDateKey = useMemo(() => getFarmDateKey(new Date(), company?.timeZone), [company?.timeZone]);

  useEffect(() => {
    const store = getPersistentWebStorage();
    if (!store) return;
    try {
      const raw = store.getItem(`orson_rounds_checked_v1:${identity}:${todayDateKey}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setCheckedRoundPonds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      setCheckedRoundPonds([]);
    }
  }, [identity, todayDateKey]);

  const toggleRoundChecked = (pondId: string, dateKey = todayDateKey) => {
    setCheckedRoundPonds((prev) => {
      const next = prev.includes(pondId) ? prev.filter((id) => id !== pondId) : [...prev, pondId];
      try {
        getPersistentWebStorage()?.setItem(`orson_rounds_checked_v1:${identity}:${dateKey}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const markRoundChecked = (pondId: string, dateKey = todayDateKey) => {
    setCheckedRoundPonds((prev) => {
      if (prev.includes(pondId)) return prev;
      const next = [...prev, pondId];
      try {
        getPersistentWebStorage()?.setItem(`orson_rounds_checked_v1:${identity}:${dateKey}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleChooseTriagePhoto = (file: File) => {
    if (!isAllowedTriageImage(file.type, file.size)) {
      setPhotoError(copy('Use a JPEG, PNG, or WebP photo up to 10 MB.'));
      return;
    }
    setPhotoError('');
    if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
    setPendingPhoto({
      file,
      previewUrl: typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
      category: 'shrimp',
    });
  };

  const clearPendingPhoto = () => {
    if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
    setPendingPhoto(null);
    setPhotoError('');
  };

  useEffect(() => () => {
    if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
  }, [pendingPhoto]);

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      const menu = contextMenuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  useEffect(() => {
    if (contextDisabled && contextMenuRef.current) contextMenuRef.current.open = false;
  }, [contextDisabled]);

  useEffect(() => {
    sessionStorage.removeItem('orson_messages');
    let active = true;
    const unsubscribe = onSnapshot(collection(db, 'companies', companyId, 'ponds'), (snapshot) => {
      if (!active || auth.currentUser?.uid !== uid) return;
      setPonds(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as PondContext))
        .filter(pond => pond.cycleStatus !== 'ended'));
      setPondsReady(true);
    }, () => {
      if (!active || auth.currentUser?.uid !== uid) return;
      setPondsReady(false);
      setPondLoadError(true);
    });
    return () => { active = false; generation.current += 1; unsubscribe(); };
  }, [companyId, uid]);

  const messagesRef = useRef(messages);
  const streamingReplyRef = useRef(streamingReply);
  const lastPersistAtRef = useRef(0);
  const persistTimerRef = useRef<number | null>(null);
  messagesRef.current = messages;
  streamingReplyRef.current = streamingReply;

  const persistTranscriptNow = useCallback((
    nextMessages: ChatMessage[] = messagesRef.current,
    nextStreamingReply: { id: string; retryPrompt: string } | null = streamingReplyRef.current,
    options: { syncRemote?: boolean } = {},
  ) => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (auth.currentUser?.uid !== uid || !nextMessages.length) return;
    // Keep the live bubble free of retry controls. Only a reload mid-stream
    // should mark the persisted partial as interrupted, just like mobile.
    const saved = nextStreamingReply ? nextMessages.map(message =>
      message.id === nextStreamingReply.id ? { ...message, retryPrompt: nextStreamingReply.retryPrompt } : message
    ) : nextMessages;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors.
    }
    const threadId = activeThreadIdRef.current;
    const existing = threadsRef.current.find(item => item.id === threadId);
    const lastScoped = [...saved].reverse().find(item => item.pondId || item.cycleId);
    const now = Date.now();
    const record: OrsonThreadRecord = {
      id: threadId,
      companyId,
      title: deriveOrsonThreadTitle(saved, existing?.title || copy('New chat')),
      ...(lastScoped?.pondId ? { pondId: lastScoped.pondId, pondName: lastScoped.pondName } : {}),
      ...(lastScoped?.cycleId ? { cycleId: lastScoped.cycleId, cycleName: lastScoped.cycleName } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      messages: sanitizeThreadMessages(saved),
    };
    const nextThreads = upsertThreadInList(threadsRef.current, record);
    threadsRef.current = nextThreads;
    setThreads(nextThreads);
    saveLocalThreads(getPersistentWebStorage(), identity, nextThreads);
    if (options.syncRemote !== false && !nextStreamingReply) {
      void saveRemoteOrsonThread(db, uid, record);
    }
    lastPersistAtRef.current = now;
  }, [companyId, copy, identity, storageKey, uid]);

  useEffect(() => {
    if (auth.currentUser?.uid !== uid || !messages.length) return;
    const elapsed = Date.now() - lastPersistAtRef.current;
    if (!streamingReply || elapsed >= 250) {
      persistTranscriptNow(messages, streamingReply, { syncRemote: !streamingReply });
      return;
    }
    if (persistTimerRef.current === null) {
      persistTimerRef.current = window.setTimeout(() => {
        persistTimerRef.current = null;
        persistTranscriptNow(messagesRef.current, streamingReplyRef.current, { syncRemote: false });
      }, 250 - elapsed);
    }
  }, [messages, persistTranscriptNow, streamingReply, uid]);

  useEffect(() => {
    const flush = () => persistTranscriptNow(messagesRef.current, streamingReplyRef.current, { syncRemote: false });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', flush);
    }
    return () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('pagehide', flush);
      }
      flush();
    };
  }, [persistTranscriptNow]);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript || !followTranscript.current) return;
    const lastMessage = transcript.querySelectorAll('[data-orson-message]');
    const latest = lastMessage[lastMessage.length - 1];
    const bottom = transcript.scrollHeight - transcript.clientHeight;
    const replyStart = latest?.classList.contains('is-ai')
      ? latest.getBoundingClientRect().top - transcript.getBoundingClientRect().top + transcript.scrollTop - 12
      : bottom;
    transcriptTarget.current = Math.max(0, Math.min(bottom, replyStart));
    if (Math.abs(transcript.scrollTop - transcriptTarget.current) >= 1) {
      transcript.scrollTop = transcriptTarget.current;
    }
  }, [messages, loading, preview]);

  const handleStop = () => {
    generation.current += 1;
    stopGeneration?.();
    setPreview(null);
    setStreamingReply(null);
    agent.clearActivity();
  };

  const handleSend = async (textToSubmit?: string, retryId?: string) => {
    const attachedPhoto = !retryId && !textToSubmit ? pendingPhoto : null;
    const fallbackPhotoPrompt = attachedPhoto
      ? (currentLanguage === 'id'
          ? getPhotoCategoryMeta(attachedPhoto.category).defaultPromptId
          : getPhotoCategoryMeta(attachedPhoto.category).defaultPromptEn)
      : '';
    const text = (textToSubmit ?? inputText).trim() || fallbackPhotoPrompt;
    if (!canUseOrson || !text || loading || agent.busy || auth.currentUser?.uid !== uid) return;
    if (!pondsReady && (retryId || !canSendBeforePonds(text))) return;
    const retryMessage = retryId ? messages.find(message => message.id === retryId) : undefined;
    const cycleId = retryMessage ? retryMessage.cycleId : selectedCycleId || undefined;
    const pondId = retryMessage ? retryMessage.pondId : selectedPondId || undefined;
    const cycle = cycleId ? openCycles.find(item => item.id === cycleId) : undefined;
    if (cycleId && !cycle?.ponds.length) return;
    const scopedPond = pondId ? ponds.find(pond => pond.id === pondId) : undefined;
    if (pondId && !scopedPond) return;
    const scopedPonds = scopedPond ? [scopedPond] : (cycle?.ponds ?? ponds);
    const cycleName = cycle ? cycle.cycleName || copy('Cycle') : undefined;
    const scope = { cycleId, cycleName, pondId, pondName: scopedPond?.pondName };
    const scopeInstruction = scopedPond?.pondName
      ? copy('Use the selected pond for this question: {pond}.', { pond: scopedPond.pondName })
      : cycleName
        ? copy('Use the selected cycle {cycle} for this question. Its ponds are: {ponds}.', {
          cycle: cycleName,
          ponds: scopedPonds.map(pond => pond.pondName || copy('Unnamed pond')).join(', '),
        })
        : '';
    const question = text.trim();
    const currentGeneration = ++generation.current;
    const isCurrent = () => generation.current === currentGeneration && auth.currentUser?.uid === uid;

    let photoAttachment: OrsonPhotoAttachment | undefined;
    let photoFileRef: import('firebase/storage').StorageReference | null = null;
    let deleteUploadedPhoto: typeof import('firebase/storage').deleteObject | null = null;
    let photoInspectedByServer = false;
    const photoMeta = attachedPhoto ? getPhotoCategoryMeta(attachedPhoto.category) : null;
    const photoLabel = attachedPhoto && photoMeta
      ? `${currentLanguage === 'id' ? photoMeta.labelId : photoMeta.labelEn}: ${attachedPhoto.file.name}`
      : undefined;

    if (attachedPhoto) {
      try {
        const [{ storage }, { ref, uploadBytes, deleteObject }] = await Promise.all([
          import('@/lib/firebaseStorage'),
          import('firebase/storage'),
        ]);
        deleteUploadedPhoto = deleteObject;
        const uploadId = crypto.randomUUID();
        photoFileRef = ref(storage, `companies/${companyId}/orsonTemp/${uid}/${uploadId}`);
        await uploadBytes(photoFileRef, attachedPhoto.file, { contentType: attachedPhoto.file.type });
        photoAttachment = {
          uploadId,
          category: attachedPhoto.category,
          fileName: attachedPhoto.file.name,
          mimeType: attachedPhoto.file.type,
        };
        clearPendingPhoto();
      } catch {
        setPhotoError(copy('Could not upload photo. Check your connection and try again.'));
        return;
      }
    }

    const replyTimestamp = new Date();
    const userMessage: ChatMessage = {
      id: `user-${replyTimestamp.getTime()}-${currentGeneration}`,
      type: 'user',
      message: question,
      timestamp: new Date(),
      ...scope,
      ...(photoLabel ? { photoLabel } : {}),
    };

    followTranscript.current = true;
    const replyId = retryId || `orson-${replyTimestamp.getTime()}-${currentGeneration}`;
    const pendingReply = { id: replyId, retryPrompt: question };
    if (!retryId) {
      const nextMessages = [...messages, userMessage];
      setMessages(nextMessages);
      persistTranscriptNow(nextMessages, pendingReply, { syncRemote: false });
      setInputText('');
    }
    setPreview(null);
    let previewOpen = true;
    let savedRecords: string | undefined;
    let photoNotice: string | undefined;
    let turnSuggestedPrompt = '';
    const upsertReply = (message: string, retryPrompt?: string) => {
      if (!isCurrent()) return;
      setMessages((previous) => upsertReplyWithOperations(previous, {
        id: replyId, type: 'ai', message, timestamp: replyTimestamp, ...scope, savedRecords,
        ...(photoNotice ? { photoNotice } : {}),
        ...(turnSuggestedPrompt && !retryPrompt ? { suggestedPrompt: turnSuggestedPrompt } : {}),
        ...(retryPrompt ? { retryPrompt } : {}),
      }));
    };

    try {
      const aiResponse = await sendMessage(question, scopedPonds, {
        companyId,
        scopeInstruction,
        photoAttachment,
        onPhotoInspected: (inspected) => { photoInspectedByServer = inspected; },
        onSuggestedPrompt: (prompt) => { turnSuggestedPrompt = prompt; },
        initialGeneralTurn: !retryId && initialUnscopedTurn && !photoAttachment,
        onPreview: value => {
          if (isCurrent() && previewOpen) {
            savedRecords = value.recordsText;
            setPreview(value);
          }
        },
        onActivity: event => { if (isCurrent()) agent.onActivity(event); },
        onOperation: operation => {
          if (!isCurrent()) return;
          agent.receive(operation);
          setMessages(previous => linkOperationToReply(previous, {
            id: replyId, type: 'ai', message: '', timestamp: replyTimestamp, ...scope,
          }, operation.id));
        },
        agentOperationIds: agent.operations.map(op => op.id),
        timeZone: company?.timeZone,
        conversationHistory: messages
          .filter((message) => message.cycleId === cycleId && message.pondId === pondId && !message.retryPrompt && message.id !== retryId)
          .slice(-20)
          .map((message) => ({ role: message.type === 'ai' ? 'model' : 'user', text: message.message })),
        onPartialResponse: (partialResponse) => {
          if (!isCurrent() || !partialResponse.trim()) return;
          previewOpen = false;
          setPreview(null);
          setStreamingReply(pendingReply);
          upsertReply(partialResponse);
        },
      });
      photoNotice = photoAttachment && !photoInspectedByServer
        ? (currentLanguage === 'id'
            ? 'Catatan: Analisis foto langsung aktif setelah fungsi backend Orson terbaru di-deploy.'
            : 'Note: Live photo inspection activates once the updated Orson backend function is deployed.')
        : undefined;
      upsertReply(aiResponse);
    } catch (err) {
      if (!isCurrent() || err instanceof OrsonSessionChangedError) return;
      if (err instanceof OrsonIncompleteResponseError) upsertReply(err.partialText || copy('No answer received.'), text.trim());
      else upsertReply(copy('No answer received.'), text.trim());
    } finally {
      previewOpen = false;
      if (photoFileRef && deleteUploadedPhoto) {
        void deleteUploadedPhoto(photoFileRef).catch(() => {});
      }
      if (isCurrent()) { setPreview(null); setStreamingReply(null); agent.clearActivity(); }
    }
  };

  const handleNewChat = () => {
    generation.current += 1;
    setPreview(null);
    setStreamingReply(null);
    clearChat();
    agent.clearActivity();
    setActiveThreadId(createOrsonThreadId());
    setMessages([]);
    setThreadsOpen(false);
    composerRef.current?.focus();
  };

  const handleSelectThread = (thread: OrsonThreadRecord) => {
    generation.current += 1;
    setPreview(null);
    setStreamingReply(null);
    clearChat();
    agent.clearActivity();
    setActiveThreadId(thread.id);
    const restored = toChatMessages(thread.messages as unknown as Array<Record<string, unknown>>);
    setMessages(restored);
    setSelectedPondId(thread.pondId || '');
    setSelectedCycleId(thread.pondId ? '' : (thread.cycleId || ''));
    setThreadsOpen(false);
  };

  const handleDeleteThread = async (threadId: string) => {
    const nextThreads = removeThreadFromList(threadsRef.current, threadId);
    threadsRef.current = nextThreads;
    setThreads(nextThreads);
    saveLocalThreads(getPersistentWebStorage(), identity, nextThreads);
    void deleteRemoteOrsonThread(db, uid, threadId);
    if (threadId === activeThreadIdRef.current) {
      generation.current += 1;
      setPreview(null);
      setStreamingReply(null);
      clearChat();
      sessionStorage.removeItem(storageKey);
      if (nextThreads.length) {
        const next = nextThreads[0];
        setActiveThreadId(next.id);
        setMessages(toChatMessages(next.messages as unknown as Array<Record<string, unknown>>));
      } else {
        setActiveThreadId(createOrsonThreadId());
        setMessages([]);
      }
    }
  };

  const handleClearChat = async () => {
    if (menuRef.current) menuRef.current.open = false;
    if ((await confirmAppAction(copy('Clear conversation history?')))) {
      generation.current += 1;
      setPreview(null);
      setStreamingReply(null);
      clearChat();
      sessionStorage.removeItem(storageKey);
      const removedId = activeThreadIdRef.current;
      const nextThreads = removeThreadFromList(threadsRef.current, removedId);
      threadsRef.current = nextThreads;
      setThreads(nextThreads);
      saveLocalThreads(getPersistentWebStorage(), identity, nextThreads);
      void deleteRemoteOrsonThread(db, uid, removedId);
      setActiveThreadId(createOrsonThreadId());
      setMessages([]);
    }
  };

  const handleCopyReply = async (msg: ChatMessage) => {
    const text = buildOrsonShareText(msg.message, {
      pondName: msg.pondName,
      cycleName: msg.cycleName,
      language: currentLanguage,
      timestamp: msg.timestamp,
    });
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedMessageId(msg.id);
      window.setTimeout(() => setCopiedMessageId(current => current === msg.id ? null : current), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  const draftIds = unlinkedDraftOperationIds(messages, agent.operations);
  const selectedPond = selectedPondId ? ponds.find(pond => pond.id === selectedPondId) : undefined;
  const scopeUnavailable = Boolean(
    (selectedCycleId && !isCycleAvailable(selectedCycleId)) ||
    (selectedPondId && !isPondAvailable(selectedPondId)),
  );
  const cycleOptions = openCycles.map(cycle => ({
    id: cycle.id,
    label: cycle.cycleName || copy('Cycle'),
    disabled: !cycle.ponds.length,
  }));
  const pondOptions = [...ponds]
    .sort((a, b) => (a.pondName || '').localeCompare(b.pondName || '', undefined, { numeric: true, sensitivity: 'base' }))
    .map(pond => ({
      id: pond.id,
      label: pond.pondName || copy('Unnamed pond'),
    }));
  const contextLabel = selectedPond
    ? (selectedPond.pondName || copy('Unnamed pond'))
    : selectedPondId
      ? copy('Selected pond unavailable')
      : selectedCycleId
        ? (cycleOptions.find(option => option.id === selectedCycleId)?.label ?? copy('Selected cycle unavailable'))
        : copy('All');

  const liveStatusLabel = waitingLabel
    ? (agent.activity ? `${agentActivityLabel(agent.activity.step, currentLanguage)}…` : waitingLabel)
    : null;

  const handleSubmitMorningWater = async (command: OrsonCommand) => {
    if (!morningEntryTarget) return;
    setMorningEntryError('');
    const prepared = await agent.prepare([command]);
    if (!prepared) {
      setMorningEntryError(
        agent.error || (currentLanguage === 'id' ? 'Gagal menyiapkan catatan air pagi.' : 'Could not prepare morning water reading.'),
      );
      return;
    }
    const { shouldAutoConfirmMorningWater, formatMorningWaterSavedSummary } = await import('../../../../../orson/morningRounds');
    if (shouldAutoConfirmMorningWater(prepared)) {
      const rowId = prepared.rows[0].command.id;
      const confirmed = await agent.confirm(prepared, [rowId]);
      if (confirmed?.state === 'completed') {
        const summaryText = formatMorningWaterSavedSummary(
          morningEntryTarget.pondName,
          morningEntryTarget.dateKey,
          command.values,
          currentLanguage,
        );
        markRoundChecked(morningEntryTarget.pondId, morningEntryTarget.dateKey);
        agent.dismiss(confirmed.id);
        setMorningEntryTarget(null);
        followTranscript.current = true;
        setMessages((prev) => [
          ...prev,
          {
            id: `morning_saved_${Date.now()}`,
            type: 'ai',
            message: summaryText,
            timestamp: new Date(),
            language: currentLanguage,
            pondId: morningEntryTarget.pondId,
            pondName: morningEntryTarget.pondName,
          },
        ]);
        return;
      }
    }
    setMorningEntryTarget(null);
    followTranscript.current = true;
    setMessages((prev) => [
      ...prev,
      {
        id: `morning_draft_${Date.now()}`,
        type: 'ai',
        message: currentLanguage === 'id'
          ? 'Draf kualitas air pagi disiapkan. Tinjau perbedaan nilai pada kartu lalu simpan.'
          : 'Morning water draft prepared. Review the changes on the card and save.',
        timestamp: new Date(),
        language: currentLanguage,
        pondId: morningEntryTarget.pondId,
        pondName: morningEntryTarget.pondName,
        operationIds: [prepared.id],
      },
    ]);
  };

  const suggestedPrompt = useMemo(() => {
    if (loading || agent.busy || pendingPhoto) return '';
    return resolveAiSuggestedPrompt(messages, streamingReplyId);
  }, [loading, agent.busy, pendingPhoto, messages, streamingReplyId]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(thread =>
      thread.title.toLowerCase().includes(q) ||
      (thread.pondName || '').toLowerCase().includes(q) ||
      (thread.cycleName || '').toLowerCase().includes(q),
    );
  }, [threadSearch, threads]);

  if (!canUseOrson) return <div style={{ textAlign: 'center', padding: '100px' }}>{copy('You do not have permission to use Orson AI.')}</div>;

  return (
    <div className="dashboard-page authenticated-compact-page orson-page">
      <div className="orson-shell">
        <header className="orson-toolbar">
          <div className="orson-toolbar-left">
            <button
              type="button"
              className={`orson-toolbar-btn${threadsOpen ? ' is-active' : ''}`}
              onClick={() => setThreadsOpen(open => !open)}
              aria-expanded={threadsOpen}
              aria-label={copy('Chat history')}
              title={copy('Chat history')}
            >
              <PanelLeft size={16} aria-hidden="true" />
              <span>{copy('Chats')}</span>
              {threads.length > 0 && <span className="orson-thread-count">{threads.length}</span>}
            </button>
            <button
              type="button"
              className="orson-toolbar-btn"
              onClick={handleNewChat}
              disabled={!messages.length && !loading}
              aria-label={copy('New chat')}
              title={copy('New chat')}
            >
              <MessageSquarePlus size={16} aria-hidden="true" />
              <span>{copy('New chat')}</span>
            </button>
            <button
              type="button"
              className={`orson-toolbar-btn${roundsOpen ? ' is-active' : ''}`}
              onClick={() => setRoundsOpen(open => !open)}
              aria-pressed={roundsOpen}
              aria-label={copy('Morning rounds')}
              title={copy('Morning rounds')}
            >
              <ClipboardCheck size={16} aria-hidden="true" />
              <span>{copy('Morning rounds')}</span>
            </button>
            <span className="orson-sync-pill" title={syncState === 'synced' ? copy('Synced across devices') : copy('Saved on this device')}>
              <Cloud size={13} aria-hidden="true" />
              {syncState === 'synced' ? copy('Synced') : copy('On device')}
            </span>
          </div>
          <details ref={menuRef} className="orson-menu" onKeyDown={(event) => {
            if (event.key === 'Escape' && menuRef.current?.open) {
              event.stopPropagation();
              menuRef.current.open = false;
              menuRef.current.querySelector('summary')?.focus();
            }
          }} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}>
            <summary aria-label={copy('Chat options')} title={copy('Chat options')}>
              <Ellipsis size={20} aria-hidden="true" />
            </summary>
            <div className="orson-menu-panel">
              <button type="button" onClick={handleClearChat} disabled={!messages.length && !loading}>
                <Trash2 size={16} aria-hidden="true" /> {copy('Reset chat')}
              </button>
            </div>
          </details>
        </header>

        <div className={`orson-workspace${threadsOpen ? ' has-drawer' : ''}`}>
          {threadsOpen && (
            <aside className="orson-thread-drawer" aria-label={copy('Chat history')}>
              <div className="orson-thread-drawer-head">
                <strong>{copy('Recent chats')}</strong>
                <button
                  type="button"
                  className="orson-icon-close"
                  onClick={() => setThreadsOpen(false)}
                  aria-label={copy('Close chat history')}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="orson-thread-search">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  value={threadSearch}
                  onChange={e => setThreadSearch(e.target.value)}
                  placeholder={copy('Search chats or ponds...')}
                  aria-label={copy('Search chats or ponds')}
                />
              </div>
              <div className="orson-thread-list">
                {filteredThreads.length === 0 ? (
                  <p className="orson-thread-empty">{copy('No saved chats yet.')}</p>
                ) : filteredThreads.map(thread => {
                  const isActive = thread.id === activeThreadId;
                  return (
                    <div key={thread.id} className={`orson-thread-item${isActive ? ' is-active' : ''}`}>
                      <button
                        type="button"
                        className="orson-thread-select"
                        onClick={() => handleSelectThread(thread)}
                      >
                        <span className="orson-thread-title">
                          <MessageSquare size={14} aria-hidden="true" />
                          <span>{thread.title}</span>
                        </span>
                        <span className="orson-thread-meta">
                          {thread.pondName || thread.cycleName || copy('All ponds')} · {new Date(thread.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="orson-thread-delete"
                        aria-label={copy('Delete chat')}
                        title={copy('Delete chat')}
                        onClick={() => void handleDeleteThread(thread.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}

          <section className="orson-chat-card" aria-label={copy('Aquaculture assistant')}>
            {roundsOpen && (
              <MorningRoundsPanel
                ponds={ponds}
                timeZone={company?.timeZone}
                checkedIds={new Set(checkedRoundPonds)}
                language={currentLanguage}
                onToggleChecked={toggleRoundChecked}
                onInspectPond={(item: MorningRoundItem) => {
                  setSelectedPondId(item.pondId);
                  setSelectedCycleId('');
                  setRoundsOpen(false);
                  void handleSend(item.inspectPrompt);
                }}
                onLogMorning={(item: MorningRoundItem, dateKey: string) => {
                  setSelectedPondId(item.pondId);
                  setSelectedCycleId('');
                  setRoundsOpen(false);
                  setMorningEntryError('');
                  setMorningEntryTarget({
                    pondId: item.pondId,
                    pondName: item.pondName,
                    dateKey,
                  });
                  followTranscript.current = true;
                }}
                onClose={() => setRoundsOpen(false)}
              />
            )}
            <div className="orson-messages" ref={transcriptRef} onScroll={(event) => {
              const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
              followTranscript.current = Math.abs(scrollTop - transcriptTarget.current) < 2 || scrollHeight - scrollTop - clientHeight < 64;
            }}>
              {!messages.length && !draftIds.length && !morningEntryTarget && !loading && (
                <div className="orson-empty">
                  <h2>{copy('What would you like to check?')}</h2>
                  <p>{copy('Ask about your pond records, dictate field notes by voice, or add a file to review with Orson.')}</p>
                  <div className="orson-starters" aria-label={copy('Suggested queries')}>
                    {starterQuestions.map(({ icon: Icon, label, question }) => (
                      <button type="button" key={label} onClick={() => {
                        setInputText(copy(question));
                        composerRef.current?.focus();
                      }}>
                        <Icon size={17} aria-hidden="true" />
                        {copy(label)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg, msgIndex) => {
                const isCompleteAi = msg.type === 'ai' && streamingReplyId !== msg.id && !msg.retryPrompt && Boolean(msg.message.trim());
                const prevUserPrompt = msgIndex > 0 && messages[msgIndex - 1]?.type === 'user' ? messages[msgIndex - 1].message : undefined;
                return (
                  <div key={msg.id} data-orson-message className={`orson-message-row ${msg.type === 'user' ? 'is-user' : 'is-ai'} ${msg.operationIds?.length ? 'has-operation' : ''}`}>
                    <div className="orson-message-stack">
                      {msg.type === 'ai' && <strong className="orson-author">Orson</strong>}
                      {msg.type === 'user' && msg.photoLabel && (
                        <span className="orson-photo-badge">
                          <Camera size={12} aria-hidden="true" /> {msg.photoLabel}
                        </span>
                      )}
                      {(msg.message || msg.retryPrompt) && <div className={msg.type === 'user' ? 'orson-bubble' : 'orson-reply'}>
                        {msg.type === 'ai' ? <OrsonAnswerContent message={msg.message} tableLabel={copy('Pond readings table')}
                          complete={streamingReplyId !== msg.id && !msg.retryPrompt} language={currentLanguage} /> : msg.message}
                        {msg.retryPrompt && <div role="status">{copy('Response interrupted.')} <button type="button" disabled={loading || agent.busy || !pondsReady || Boolean(msg.cycleId && !isCycleAvailable(msg.cycleId)) || Boolean(msg.pondId && !isPondAvailable(msg.pondId))} onClick={() => handleSend(msg.retryPrompt, msg.id)}>{copy('Retry')}</button></div>}
                      </div>}
                      {msg.type === 'ai' && msg.photoNotice && (
                        <p className="orson-photo-notice">{msg.photoNotice}</p>
                      )}
                      {isCompleteAi && ponds.length > 0 && (
                        <OrsonInlineCharts
                          ponds={ponds}
                          pondId={msg.pondId || selectedPondId || undefined}
                          messageText={msg.message}
                          promptText={prevUserPrompt}
                          hasOperations={Boolean(msg.operationIds?.length)}
                          timeZone={company?.timeZone}
                          language={currentLanguage}
                        />
                      )}
                      {msg.type === 'ai' && !!msg.operationIds?.length && <AgentCards agent={agent} operationIds={msg.operationIds} showStatus={false} />}
                      {msg.savedRecords && streamingReplyId !== msg.id && (
                        <details className="orson-record-preview">
                          <summary>{copy('Saved readings')}</summary>
                          <p>{msg.savedRecords}</p>
                        </details>
                      )}
                      {msg.type === 'ai' && msg.cycleId && (
                        <span className="orson-context-link">{msg.cycleName || copy('Cycle')}</span>
                      )}
                      {msg.type === 'ai' && msg.pondId && (
                        <Link className="orson-context-link" href={`/dashboard/ponds/detail?id=${encodeURIComponent(msg.pondId)}`}>
                          {copy('Pond context')} · {msg.pondName || copy('Unnamed pond')} <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      )}
                      <div className="orson-message-footer">
                        <span className="orson-time">
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isCompleteAi && (
                          <div className="orson-message-actions">
                            <button
                              type="button"
                              className="orson-msg-action"
                              onClick={() => void handleCopyReply(msg)}
                              aria-label={copiedMessageId === msg.id ? copy('Copied') : copy('Copy answer')}
                            >
                              {copiedMessageId === msg.id ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                              <span>{copiedMessageId === msg.id ? copy('Copied') : copy('Copy')}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {liveStatusLabel && (
                <div className="orson-message-row is-ai">
                  <div className="orson-message-stack">
                    <div className="orson-wait" role="status" aria-live="polite" aria-atomic="true">{liveStatusLabel}</div>
                    {preview && <div className="orson-reply"><strong>{preview.title}</strong>{'\n'}{preview.recordsText ?? preview.text}</div>}
                  </div>
                </div>
              )}

              <AgentCards agent={agent} operationIds={draftIds} />

              {morningEntryTarget && (
                <MorningWaterCard
                  key={`${morningEntryTarget.pondId}:${morningEntryTarget.dateKey}`}
                  target={morningEntryTarget}
                  language={currentLanguage}
                  busy={agent.busy}
                  error={morningEntryError}
                  onSubmit={handleSubmitMorningWater}
                  onCancel={() => {
                    setMorningEntryError('');
                    setMorningEntryTarget(null);
                  }}
                />
              )}

              {error && (
                <div className="orson-error">
                  <AlertCircle size={17} /> {error}
                </div>
              )}
            </div>

            <div className="orson-composer">
              <input
                ref={photoInputRef}
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleChooseTriagePhoto(e.target.files[0]);
                  e.target.value = '';
                }}
              />
              {pendingPhoto && (
                <div className="orson-photo-strip">
                  {pendingPhoto.previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pendingPhoto.previewUrl} alt={pendingPhoto.file.name} className="orson-photo-thumb" />
                  )}
                  <div className="orson-photo-strip-body">
                    <div className="orson-photo-strip-title">
                      <strong>{copy('Photo triage')}</strong>
                      <span>{pendingPhoto.file.name}</span>
                    </div>
                    <div className="orson-photo-cats">
                      {ORSON_PHOTO_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={pendingPhoto.category === cat.id ? 'is-active' : ''}
                          onClick={() => setPendingPhoto((prev) => prev ? { ...prev, category: cat.id } : null)}
                        >
                          {currentLanguage === 'id' ? cat.labelId : cat.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button type="button" className="orson-icon-close" onClick={clearPendingPhoto} aria-label={copy('Remove photo')}>
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
              {photoError && <div className="orson-photo-error" role="alert">{photoError}</div>}
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="orson-form">
                <div className="orson-input-wrap">
                  {!inputText && !pendingPhoto && suggestedPrompt && (
                    <div className="orson-ghost-prompt" aria-hidden="true">
                      <span>{suggestedPrompt}</span>
                      <kbd className="orson-ghost-key">Tab</kbd>
                    </div>
                  )}
                  <textarea
                    ref={composerRef}
                    aria-label={copy('Type a question for Orson...')}
                    placeholder={pendingPhoto ? copy('Ask Orson what to check in this photo (or press Send)...') : (suggestedPrompt ? '' : copy('Type a question for Orson...'))}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab' && !e.shiftKey && !inputText.trim() && suggestedPrompt && !pendingPhoto) {
                        e.preventDefault();
                        setInputText(suggestedPrompt);
                        return;
                      }
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    className="orson-input"
                  />
                </div>
                <AgentInputTools language={currentLanguage} companyId={companyId} uid={uid} agent={agent} disabled={loading || agent.busy} onTranscript={text => setInputText(previous => `${previous}${previous ? " " : ""}${text}`)} />
                <button
                  type="button"
                  disabled={loading || agent.busy}
                  onClick={() => photoInputRef.current?.click()}
                  className={`orson-add-files${pendingPhoto ? ' is-active-photo' : ''}`}
                  aria-label={copy('Inspect field photo')}
                  title={copy('Inspect shrimp, feed tray, or water photo')}
                >
                  <Camera size={18} strokeWidth={2.1} aria-hidden="true" />
                </button>
                <div className="orson-scope">
                  <span className="orson-scope-label" aria-hidden="true">{copy('Context')}</span>
                  <details ref={contextMenuRef} className="orson-context-picker" onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                  }} onKeyDown={event => {
                    if (event.key !== 'Escape' || !event.currentTarget.open) return;
                    event.stopPropagation();
                    event.currentTarget.open = false;
                    event.currentTarget.querySelector('summary')?.focus();
                  }}>
                    <summary
                      aria-label={`${copy('Context')} · ${contextLabel}`}
                      aria-disabled={contextDisabled}
                      onClick={event => { if (contextDisabled) event.preventDefault(); }}
                    >
                      <span>{contextLabel}</span>
                      <ChevronDown size={14} aria-hidden="true" />
                    </summary>
                    <div className="orson-context-options" role="group" aria-label={copy('Context')}>
                      <button
                        type="button"
                        aria-label={copy('All')}
                        aria-pressed={!selectedCycleId && !selectedPondId}
                        disabled={contextDisabled}
                        onClick={() => {
                          setSelectedCycleId('');
                          setSelectedPondId('');
                          const menu = contextMenuRef.current;
                          if (menu) {
                            menu.open = false;
                            menu.querySelector('summary')?.focus();
                          }
                        }}
                      >
                        <span>{copy('All')}</span>
                        {!selectedCycleId && !selectedPondId && <Check size={15} aria-hidden="true" />}
                      </button>
                      {cycleOptions.length > 0 && (
                        <>
                          <div className="orson-context-group-label">{copy('Cycles')}</div>
                          {cycleOptions.map(option => (
                            <button
                              type="button"
                              key={`cycle:${option.id}`}
                              aria-label={option.label}
                              aria-pressed={!selectedPondId && option.id === selectedCycleId}
                              disabled={option.disabled || contextDisabled}
                              onClick={() => {
                                setSelectedCycleId(option.id);
                                setSelectedPondId('');
                                const menu = contextMenuRef.current;
                                if (menu) {
                                  menu.open = false;
                                  menu.querySelector('summary')?.focus();
                                }
                              }}
                            >
                              <span>{option.label}</span>
                              {!selectedPondId && option.id === selectedCycleId && <Check size={15} aria-hidden="true" />}
                            </button>
                          ))}
                        </>
                      )}
                      {pondOptions.length > 0 && (
                        <>
                          <div className="orson-context-group-label">{copy('Ponds')}</div>
                          {pondOptions.map(option => (
                            <button
                              type="button"
                              key={`pond:${option.id}`}
                              aria-label={option.label}
                              aria-pressed={option.id === selectedPondId}
                              disabled={contextDisabled}
                              onClick={() => {
                                setSelectedPondId(option.id);
                                setSelectedCycleId('');
                                const menu = contextMenuRef.current;
                                if (menu) {
                                  menu.open = false;
                                  menu.querySelector('summary')?.focus();
                                }
                              }}
                            >
                              <span>{option.label}</span>
                              {option.id === selectedPondId && <Check size={15} aria-hidden="true" />}
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </details>
                </div>
                <span className="orson-input-status" role="status">
                    {pondLoadError && !pondsReady ? copy('Pond records could not be loaded.')
                      : !pondsReady ? copy('Loading pond records…')
                      : cyclesLoading ? copy('Loading cycles…')
                      : cyclesError ? copy('Cycles could not be loaded.')
                      : scopeUnavailable ? copy('Choose another pond, cycle, or all ponds.')
                      : !ponds.length ? copy('No active pond records connected.') : ''}
                </span>
                {loading ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="orson-send is-stop"
                    aria-label={copy('Stop response')}
                    title={copy('Stop response')}
                  >
                    <Square size={15} fill="currentColor" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={(!inputText.trim() && !pendingPhoto) || loading || agent.busy || (!pondsReady && !canSendBeforePonds(inputText)) || scopeUnavailable}
                    className="orson-send"
                    aria-label={copy('Send message')}
                  >
                    <ArrowUp size={21} strokeWidth={2.4} />
                  </button>
                )}
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
