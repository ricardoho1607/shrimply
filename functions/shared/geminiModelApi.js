'use strict';

const GEMINI_API_BASE_URL = process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_ORSON_MODEL = process.env.GEMINI_ORSON_MODEL || 'gemini-3.5-flash-lite';

const composeSignalWithTimeout = (adapterSignal, timeoutMs) => {
  const timeoutSignal = Number.isFinite(timeoutMs) && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : null;
  if (!adapterSignal) return timeoutSignal || AbortSignal.timeout(45000);
  if (!timeoutSignal) return adapterSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([adapterSignal, timeoutSignal]);
  }
  const controller = new AbortController();
  const onAbort = () => {
    controller.abort(adapterSignal.reason || timeoutSignal.reason);
  };
  if (adapterSignal.aborted) {
    controller.abort(adapterSignal.reason);
    return controller.signal;
  }
  if (timeoutSignal.aborted) {
    controller.abort(timeoutSignal.reason);
    return controller.signal;
  }
  adapterSignal.addEventListener('abort', onAbort, { once: true });
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  return controller.signal;
};

const checkAbort = (signal) => {
  if (signal?.aborted) {
    if (typeof signal.throwIfAborted === 'function') {
      signal.throwIfAborted();
    }
    const error = new Error('The operation was aborted.');
    error.name = 'AbortError';
    throw error;
  }
};

const readErrorMessage = async (response, apiKey) => {
  try {
    const body = await response.json();
    const message = body?.error?.message;
    return typeof message === 'string' && message.trim()
      ? message.split(apiKey).join('[redacted]').trim().slice(0, 300)
      : 'request failed';
  } catch (_error) {
    return 'request failed';
  }
};

const mapThinkingLevel = (reasoningEffort) => {
  if (reasoningEffort === 'minimal' || reasoningEffort === 'low' || reasoningEffort === 'medium' || reasoningEffort === 'high') {
    return reasoningEffort;
  }
  return 'low';
};

const mapFinishReason = (reason) => {
  if (!reason || reason === 'STOP') return 'STOP';
  if (reason === 'MAX_TOKENS') return 'MAX_TOKENS';
  return String(reason).toUpperCase();
};

const extractSourcesFromCandidate = (candidate) => {
  const chunks = Array.isArray(candidate?.groundingMetadata?.groundingChunks)
    ? candidate.groundingMetadata.groundingChunks
    : [];
  const sources = chunks
    .map((chunk) => chunk?.web)
    .filter((web) => web && typeof web.uri === 'string' && /^https?:\/\//i.test(web.uri))
    .map((web) => ({
      title: typeof web.title === 'string' && web.title.trim() ? web.title.trim() : 'Official source',
      uri: web.uri,
    }));
  return sources
    .filter((source, index) => sources.findIndex((item) => item.uri === source.uri) === index)
    .slice(0, 5);
};

const buildGeminiTools = (tools, useWebLookup) => {
  const result = [];
  if (Array.isArray(tools) && tools.length) {
    result.push({
      functionDeclarations: tools.map((tool) => ({
        name: tool.name,
        description: tool.description || '',
        ...(tool.parameters ? { parametersJsonSchema: tool.parameters } : {}),
      })),
    });
  }
  if (useWebLookup) {
    result.push({ googleSearch: {} });
  }
  return result;
};

const readGeminiEventStream = async (response, onTextDelta) => {
  if (!response.body) throw new Error('Gemini API returned an empty stream.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let streamedText = '';
  let finishReason = 'STOP';
  let inputTokens = 0;
  let outputTokens = 0;
  let totalBytes = 0;
  let finishedReading = false;
  const modelParts = [];
  const calls = [];
  const sourceMap = new Map();

  const processBlock = async (block) => {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n');
    if (!data || data === '[DONE]') return;
    let chunk;
    try {
      chunk = JSON.parse(data);
    } catch (_error) {
      throw new Error('Gemini API returned an invalid stream event.');
    }
    if (chunk?.error?.message) {
      throw new Error(`Gemini API stream failed: ${String(chunk.error.message).slice(0, 300)}`);
    }
    if (chunk?.usageMetadata) {
      if (Number.isFinite(chunk.usageMetadata.promptTokenCount)) {
        inputTokens = chunk.usageMetadata.promptTokenCount;
      }
      const candidates = Number.isFinite(chunk.usageMetadata.candidatesTokenCount) ? chunk.usageMetadata.candidatesTokenCount : 0;
      const thoughts = Number.isFinite(chunk.usageMetadata.thoughtsTokenCount) ? chunk.usageMetadata.thoughtsTokenCount : 0;
      if (candidates || thoughts) outputTokens = candidates + thoughts;
    }
    const candidate = Array.isArray(chunk?.candidates) ? chunk.candidates[0] : null;
    if (!candidate) return;
    if (candidate.finishReason) {
      finishReason = mapFinishReason(candidate.finishReason);
    }
    for (const source of extractSourcesFromCandidate(candidate)) {
      if (!sourceMap.has(source.uri) && sourceMap.size < 5) {
        sourceMap.set(source.uri, source);
      }
    }
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    for (const part of parts) {
      if (!part || typeof part !== 'object') continue;
      modelParts.push(part);
      if (part.functionCall && typeof part.functionCall.name === 'string') {
        calls.push(part.functionCall);
      } else if (typeof part.text === 'string' && !part.thought) {
        streamedText += part.text;
        await onTextDelta(part.text);
      }
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      finishedReading = done;
      if (value) totalBytes += value.byteLength;
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      for (const block of blocks) await processBlock(block);
      if (done) break;
    }
    if (buffer.trim()) await processBlock(buffer);
  } finally {
    if (!finishedReading) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }

  return {
    text: streamedText,
    finishReason,
    inputTokens,
    outputTokens,
    sources: [...sourceMap.values()],
    calls,
    modelParts,
    bytes: totalBytes,
  };
};

const generateGeminiModelResponse = async ({
  apiKey,
  model = GEMINI_ORSON_MODEL,
  systemInstruction,
  prompt,
  inlineData = [],
  maxOutputTokens,
  reasoningEffort = 'low',
  useWebLookup = false,
  onTextDelta,
  tools = [],
  executeTool,
  completeToolResult,
  responseFormat,
  timeoutMs = 45000,
  signal: adapterSignal,
  fetchImpl = fetch,
  spans: customSpans,
  onSpan,
}) => {
  const effectiveSignal = composeSignalWithTimeout(adapterSignal, timeoutMs);
  checkAbort(effectiveSignal);

  const streaming = typeof onTextDelta === 'function';
  const contents = [{ role: 'user', parts: [{ text: String(prompt || '') }, ...inlineData.map(data => ({ inlineData: data }))] }];
  const evidence = [];
  const sourceMap = new Map();
  let inputTokens = 0;
  let outputTokens = 0;
  let toolCallsCount = 0;
  const spans = Array.isArray(customSpans) ? customSpans : [];
  const recordSpan = (name, details) => {
    const span = { name, timestamp: Date.now(), ...details };
    spans.push(span);
    if (typeof onSpan === 'function') {
      try {
        const res = onSpan(span);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_err) {
        // Telemetry callbacks cannot affect response
      }
    }
    return span;
  };

  for (let round = 0; round < 6; round++) {
    checkAbort(effectiveSignal);
    const requestStart = Date.now();
    const geminiTools = round < 5 ? buildGeminiTools(tools, useWebLookup) : [];
    const generationConfig = {
      ...(Number.isFinite(maxOutputTokens) ? { maxOutputTokens } : {}),
      thinkingConfig: { thinkingLevel: mapThinkingLevel(reasoningEffort) },
      ...(responseFormat?.type === 'json_schema' && responseFormat?.schema ? {
        responseMimeType: 'application/json',
        responseJsonSchema: responseFormat.schema,
      } : responseFormat?.type === 'json_object' ? {
        responseMimeType: 'application/json',
      } : {}),
    };
    const bodyPayload = {
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      contents,
      generationConfig,
      ...(geminiTools.length ? { tools: geminiTools } : {}),
      ...(geminiTools.length > 1 ? { toolConfig: { includeServerSideToolInvocations: true } } : {}),
    };
    const action = streaming ? 'streamGenerateContent?alt=sse' : 'generateContent';
    const url = `${GEMINI_API_BASE_URL}/models/${encodeURIComponent(model)}:${action}`;

    let response;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        signal: effectiveSignal,
        redirect: 'error',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
      });
    } catch (fetchError) {
      if (effectiveSignal.aborted || fetchError?.name === 'AbortError' || /aborted/i.test(fetchError?.message)) {
        recordSpan(`round_${round}_cancelled`, { round, durationMs: Date.now() - requestStart, status: 'cancelled' });
      } else {
        recordSpan(`round_${round}_error`, { round, durationMs: Date.now() - requestStart, status: 'error' });
      }
      throw fetchError;
    }

    const headersDurationMs = Date.now() - requestStart;
    if (!response.ok) {
      const failedDurationMs = Date.now() - requestStart;
      recordSpan(`round_${round}_failed`, { round, status: response.status, durationMs: failedDurationMs });
      const message = await readErrorMessage(response, apiKey);
      const error = new Error(`Gemini API request failed (${response.status}): ${message}`);
      error.webLookupUnsupported = useWebLookup && [400, 422].includes(response.status) && /google_search|googleSearch|search|tool/i.test(message);
      throw error;
    }

    let calls = [];
    let modelParts = [];
    let text = '';
    let finishReason = 'STOP';
    let sources = [];

    try {
      if (streaming) {
        let firstTextMs = null;
        const wrappedOnTextDelta = async (delta) => {
          effectiveSignal.throwIfAborted();
          if (delta && delta.trim() && firstTextMs === null) {
            firstTextMs = Date.now() - requestStart;
          }
          await onTextDelta(delta);
          effectiveSignal.throwIfAborted();
        };
        const streamResult = await readGeminiEventStream(response, wrappedOnTextDelta);
        const roundDurationMs = Date.now() - requestStart;
        inputTokens += streamResult.inputTokens || 0;
        outputTokens += streamResult.outputTokens || 0;
        calls = streamResult.calls || [];
        modelParts = streamResult.modelParts || [];
        text = streamResult.text;
        finishReason = streamResult.finishReason;
        sources = streamResult.sources || [];
        recordSpan(`round_${round}_model_request`, {
          round,
          status: response.status,
          headersDurationMs,
          durationMs: roundDurationMs,
          firstTextMs,
          inputTokens: streamResult.inputTokens || 0,
          outputTokens: streamResult.outputTokens || 0,
          toolCalls: calls.length,
          bytes: streamResult.bytes || 0,
          finishReason,
        });
      } else {
        const rawText = await response.text();
        const roundDurationMs = Date.now() - requestStart;
        const bytes = Buffer.byteLength(rawText, 'utf8');
        let body;
        try {
          body = JSON.parse(rawText);
        } catch (_e) {
          throw new Error('Gemini API returned invalid JSON.');
        }
        const bodyInputTokens = body?.usageMetadata?.promptTokenCount || 0;
        const bodyOutputTokens = (body?.usageMetadata?.candidatesTokenCount || 0) + (body?.usageMetadata?.thoughtsTokenCount || 0);
        inputTokens += bodyInputTokens;
        outputTokens += bodyOutputTokens;
        const candidate = Array.isArray(body?.candidates) ? body.candidates[0] : null;
        modelParts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
        calls = modelParts.filter((part) => part?.functionCall?.name).map((part) => part.functionCall);
        text = modelParts
          .filter((part) => typeof part?.text === 'string' && !part.thought)
          .map((part) => part.text)
          .join('');
        finishReason = mapFinishReason(candidate?.finishReason);
        sources = extractSourcesFromCandidate(candidate);
        recordSpan(`round_${round}_model_request`, {
          round,
          status: response.status,
          headersDurationMs,
          durationMs: roundDurationMs,
          firstTextMs: text && text.trim() ? roundDurationMs : null,
          inputTokens: bodyInputTokens,
          outputTokens: bodyOutputTokens,
          toolCalls: calls.length,
          bytes,
          finishReason,
        });
      }
    } catch (bodyError) {
      if (effectiveSignal.aborted || bodyError?.name === 'AbortError' || /aborted/i.test(bodyError?.message)) {
        recordSpan(`round_${round}_cancelled`, { round, durationMs: Date.now() - requestStart, status: 'cancelled' });
      } else {
        recordSpan(`round_${round}_error`, { round, durationMs: Date.now() - requestStart, status: 'error' });
      }
      throw bodyError;
    }

    checkAbort(effectiveSignal);
    for (const source of sources) {
      if (!sourceMap.has(source.uri) && sourceMap.size < 5) sourceMap.set(source.uri, source);
    }

    if (calls.length) {
      checkAbort(effectiveSignal);
      if (!executeTool || !tools.length) throw new Error('Unexpected model tool request.');
      if (round === 5) throw new Error('Orson data lookup needs a more focused question.');
      toolCallsCount += calls.length;
      const responseParts = await Promise.all(calls.map(async (call) => {
        checkAbort(effectiveSignal);
        const toolStart = Date.now();
        const isAllowedTool = tools.some((tool) => tool.name === call.name);
        const safeToolName = isAllowedTool ? call.name : 'unknown';
        const argsObj = call.args && typeof call.args === 'object' ? call.args : {};
        let result;
        try {
          if (!isAllowedTool) throw new Error('Unknown data tool');
          result = await executeTool(call.name, argsObj);
        } catch (error) {
          if (effectiveSignal.aborted || error?.name === 'AbortError' || /aborted/i.test(error?.message)) {
            throw error;
          }
          result = { error: 'This record lookup is unavailable or not permitted. Do not invent its contents.' };
          if (call.name === 'prepare_farm_actions' && ['invalid-argument', 'failed-precondition', 'permission-denied'].includes(error?.code)) {
            result.status = 'needs_clarification';
            result.message = error.message;
          }
        }
        checkAbort(effectiveSignal);
        const toolDurationMs = Date.now() - toolStart;
        const output = JSON.stringify(result);
        const resultBytes = Buffer.byteLength(output, 'utf8');
        recordSpan(`tool_${safeToolName}`, {
          round,
          tool: safeToolName,
          durationMs: toolDurationMs,
          bytes: resultBytes,
        });
        evidence.push({ tool: call.name, arguments: JSON.stringify(argsObj), result });
        return {
          functionResponse: {
            ...(call.id ? { id: call.id } : {}),
            name: call.name,
            response: result && typeof result === 'object' && !Array.isArray(result) ? result : { result },
          },
        };
      }));
      checkAbort(effectiveSignal);
      const completedText = completeToolResult?.(evidence.slice(-calls.length));
      if (completedText) {
        checkAbort(effectiveSignal);
        if (streaming) await onTextDelta(completedText);
        checkAbort(effectiveSignal);
        return {
          text: completedText,
          finishReason: 'STOP',
          inputTokens,
          outputTokens,
          toolEvidence: JSON.stringify(evidence),
          sources: [],
          rounds: round + 1,
          modelRounds: round + 1,
          toolCallsCount,
          spans,
        };
      }
      checkAbort(effectiveSignal);
      contents.push({ role: 'model', parts: modelParts });
      contents.push({ role: 'user', parts: responseParts });
      continue;
    }

    checkAbort(effectiveSignal);
    return {
      text,
      finishReason,
      inputTokens,
      outputTokens,
      toolEvidence: evidence.length ? JSON.stringify(evidence) : undefined,
      sources: [...sourceMap.values()],
      rounds: round + 1,
      modelRounds: round + 1,
      toolCallsCount,
      spans,
    };
  }
};

module.exports = {
  GEMINI_API_BASE_URL,
  GEMINI_ORSON_MODEL,
  generateGeminiModelResponse,
};
