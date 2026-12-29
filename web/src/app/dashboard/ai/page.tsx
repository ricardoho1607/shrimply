"use client";
import { confirmAppAction } from '@/lib/appDialogs';


import { memo, useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  ArrowUp,
  Check,
  ChevronDown,
  Droplets,
  Ellipsis,
  Package,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { app, auth, db } from '@/lib/firebase';
import { callRegionalCallable } from '@/lib/regionalCallable';
import { getFunctions, httpsCallable } from 'firebase/functions';
import AgentCards from '@/components/orson/AgentCards';
import AgentInputTools from '@/components/orson/AgentInputTools';
import { useAgentOperations } from '../../../../../orson/useAgentOperations';
import { linkOperationToReply, unlinkedDraftOperationIds, upsertReplyWithOperations } from '../../../../../orson/conversationOperations';
import { useOrsonWait } from '../../../../../orson/useOrsonWait';
import { trendDescription, trendSymbols } from '../../../../../orson/trend';
import { orsonIdentityKey, OrsonSessionChangedError } from '../../../../../orson/session';
import { cleanOrsonResponse, isInitialOrsonMetricDefinition } from '../../../../../orson/promptBuilder';
import { parseOrsonMessageBlocks } from '../../../../../orson/messageBlocks';
import { OrsonIncompleteResponseError } from '../../../../../orson/responseCompletion';
import type { OrsonResponsePreview } from '../../../../../orson/responsePreview';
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

const parseStoredMessages = (value: string | null): ChatMessage[] | null => {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((message): message is ChatMessage & { timestamp: string } => {
        return message && message.id !== 'welcome' &&
          (message.type === 'user' || message.type === 'ai') &&
          typeof message.message === 'string' &&
          typeof message.id === 'string';
      })
      .map((message) => ({
        ...message,
        pondId: typeof message.pondId === 'string' ? message.pondId : undefined,
        pondName: typeof message.pondName === 'string' ? message.pondName : undefined,
        cycleId: typeof message.cycleId === 'string' ? message.cycleId : undefined,
        cycleName: typeof message.cycleName === 'string' ? message.cycleName : undefined,
        savedRecords: typeof message.savedRecords === 'string' ? message.savedRecords : undefined,
        operationIds: Array.isArray(message.operationIds)
          ? message.operationIds.filter((id): id is string => typeof id === 'string').slice(-10)
          : undefined,
        timestamp: new Date(message.timestamp),
      }));
  } catch {
    return null;
  }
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
  const { data: cycles, loading: cyclesLoading, error: cyclesError } = useCompanyCycles<EnterpriseCycleRecord>('asc', canUseOrson);
  const availableCycles = cycles.filter(isEnterpriseCycleOpen);
  const openCycles = availableCycles.map(cycle => ({
    ...cycle,
    ponds: ponds.filter(pond => pond.cycleId === cycle.id || (!pond.cycleId && availableCycles.length === 1)),
  }));
  const storageKey = `orson_messages_v3:${identity}:`;
  const generation = useRef(0);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return [];
    return parseStoredMessages(sessionStorage.getItem(storageKey)) ?? [];
  });
  const [inputText, setInputText] = useState('');
  const [streamingReply, setStreamingReply] = useState<{ id: string; retryPrompt: string } | null>(null);
  const streamingReplyId = streamingReply?.id;
  const [preview, setPreview] = useState<OrsonResponsePreview | null>(null);

  const { sendMessage, loading, clearChat, error } = useGemini();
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
  const contextDisabled = loading || agent.busy || !pondsReady;
  const initialUnscopedTurn = !messages.length && !selectedCycleId && !agent.operations.length;
  const canSendBeforePonds = (question: string) =>
    initialUnscopedTurn && !pondLoadError && isInitialOrsonMetricDefinition(question, ponds);
  const isCycleAvailable = (id: string) => openCycles.some(cycle => cycle.id === id && cycle.ponds.length > 0);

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
    sessionStorage.setItem(storageKey, JSON.stringify(saved));
    lastPersistAtRef.current = Date.now();
  }, [storageKey, uid]);

  useEffect(() => {
    if (auth.currentUser?.uid !== uid || !messages.length) return;
    const elapsed = Date.now() - lastPersistAtRef.current;
    if (!streamingReply || elapsed >= 250) {
      persistTranscriptNow(messages, streamingReply);
      return;
    }
    if (persistTimerRef.current === null) {
      persistTimerRef.current = window.setTimeout(() => {
        persistTimerRef.current = null;
        persistTranscriptNow();
      }, 250 - elapsed);
    }
  }, [messages, persistTranscriptNow, streamingReply, uid]);

  useEffect(() => {
    const flush = () => persistTranscriptNow();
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

  const handleSend = async (textToSubmit?: string, retryId?: string) => {
    const text = textToSubmit || inputText;
    if (!canUseOrson || !text.trim() || loading || agent.busy || auth.currentUser?.uid !== uid) return;
    if (!pondsReady && (retryId || !canSendBeforePonds(text))) return;
    const retryMessage = retryId ? messages.find(message => message.id === retryId) : undefined;
    const cycleId = retryMessage ? retryMessage.cycleId : selectedCycleId || undefined;
    const pondId = retryMessage?.pondId;
    const cycle = cycleId ? openCycles.find(item => item.id === cycleId) : undefined;
    if (cycleId && !cycle?.ponds.length) return;
    const scopedPond = pondId ? ponds.find(pond => pond.id === pondId) : undefined;
    if (pondId && !scopedPond) return;
    const scopedPonds = cycle?.ponds ?? (scopedPond ? [scopedPond] : ponds);
    const cycleName = cycle ? cycle.cycleName || copy('Cycle') : undefined;
    const scope = { cycleId, cycleName, pondId, pondName: scopedPond?.pondName };
    const scopeInstruction = cycleName
      ? copy('Use the selected cycle {cycle} for this question. Its ponds are: {ponds}.', {
        cycle: cycleName,
        ponds: scopedPonds.map(pond => pond.pondName || copy('Unnamed pond')).join(', '),
      })
      : scopedPond?.pondName ? copy('Use the selected pond for this question: {pond}.', { pond: scopedPond.pondName }) : '';
    const question = text.trim();
    const currentGeneration = ++generation.current;
    const isCurrent = () => generation.current === currentGeneration && auth.currentUser?.uid === uid;

    const replyTimestamp = new Date();
    const userMessage: ChatMessage = {
      id: `user-${replyTimestamp.getTime()}-${currentGeneration}`,
      type: 'user',
      message: text.trim(),
      timestamp: new Date(),
      ...scope,
    };

    followTranscript.current = true;
    const replyId = retryId || `orson-${replyTimestamp.getTime()}-${currentGeneration}`;
    const pendingReply = { id: replyId, retryPrompt: question };
    if (!retryId) {
      const nextMessages = [...messages, userMessage];
      setMessages(nextMessages);
      persistTranscriptNow(nextMessages, pendingReply);
      setInputText('');
    }
    setPreview(null);
    let previewOpen = true;
    let savedRecords: string | undefined;
    const upsertReply = (message: string, retryPrompt?: string) => {
      if (!isCurrent()) return;
      setMessages((previous) => upsertReplyWithOperations(previous, {
        id: replyId, type: 'ai', message, timestamp: replyTimestamp, ...scope, savedRecords,
        ...(retryPrompt ? { retryPrompt } : {}),
      }));
    };

    try {
      const aiResponse = await sendMessage(question, scopedPonds, {
        companyId,
        scopeInstruction,
        initialGeneralTurn: !retryId && initialUnscopedTurn,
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
      upsertReply(aiResponse);
    } catch (err) {
      if (!isCurrent() || err instanceof OrsonSessionChangedError) return;
      if (err instanceof OrsonIncompleteResponseError) upsertReply(err.partialText || copy('No answer received.'), text.trim());
      else upsertReply(copy('No answer received.'), text.trim());
    } finally {
      previewOpen = false;
      if (isCurrent()) { setPreview(null); setStreamingReply(null); agent.clearActivity(); }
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
      setMessages([]);
    }
  };

  const draftIds = unlinkedDraftOperationIds(messages, agent.operations);
  const scopeUnavailable = Boolean(selectedCycleId && !isCycleAvailable(selectedCycleId));
  const contextOptions = [
    { id: '', label: copy('All'), disabled: false },
    ...openCycles.map(cycle => ({
      id: cycle.id,
      label: cycle.cycleName || copy('Cycle'),
      disabled: !cycle.ponds.length,
    })),
  ];
  const contextLabel = contextOptions.find(option => option.id === selectedCycleId)?.label
    ?? copy('Selected cycle unavailable');

  if (!canUseOrson) return <div style={{ textAlign: 'center', padding: '100px' }}>{copy('You do not have permission to use Orson AI.')}</div>;

  return (
    <div className="dashboard-page authenticated-compact-page orson-page">
      <div className="orson-shell">
        <header className="orson-toolbar">
          <span>{copy('Aquaculture assistant')}</span>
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

        <section className="orson-chat-card" aria-label={copy('Aquaculture assistant')}>
          <div className="orson-messages" ref={transcriptRef} onScroll={(event) => {
            const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
            followTranscript.current = Math.abs(scrollTop - transcriptTarget.current) < 2 || scrollHeight - scrollTop - clientHeight < 64;
          }}>
            {!messages.length && !draftIds.length && !loading && (
              <div className="orson-empty">
                <h2>{copy('What would you like to check?')}</h2>
                <p>{copy('Ask about your pond records, or add a file to review it with Orson.')}</p>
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
              {messages.map((msg) => (
                <div key={msg.id} data-orson-message className={`orson-message-row ${msg.type === 'user' ? 'is-user' : 'is-ai'} ${msg.operationIds?.length ? 'has-operation' : ''}`}>
                  <div className="orson-message-stack">
                    {msg.type === 'ai' && <strong className="orson-author">Orson</strong>}
                    {(msg.message || msg.retryPrompt) && <div className={msg.type === 'user' ? 'orson-bubble' : 'orson-reply'}>
                      {msg.type === 'ai' ? <OrsonAnswerContent message={msg.message} tableLabel={copy('Pond readings table')}
                        complete={streamingReplyId !== msg.id && !msg.retryPrompt} language={currentLanguage} /> : msg.message}
                      {msg.retryPrompt && <div role="status">{copy('Response interrupted.')} <button type="button" disabled={loading || agent.busy || !pondsReady || Boolean(msg.cycleId && !isCycleAvailable(msg.cycleId)) || Boolean(msg.pondId && !ponds.some(pond => pond.id === msg.pondId))} onClick={() => handleSend(msg.retryPrompt, msg.id)}>{copy('Retry')}</button></div>}
                    </div>}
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
                    <span className="orson-time">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}

              {waitingLabel && (
                <div className="orson-message-row is-ai">
                  <div className="orson-message-stack">
                    <div className="orson-wait" role="status" aria-live="polite" aria-atomic="true">{waitingLabel}</div>
                    {preview && <div className="orson-reply"><strong>{preview.title}</strong>{'\n'}{preview.recordsText ?? preview.text}</div>}
                  </div>
                </div>
              )}

              <AgentCards agent={agent} operationIds={draftIds} />

              {error && (
                <div className="orson-error">
                  <AlertCircle size={17} /> {error}
                </div>
              )}
            </div>

            <div className="orson-composer">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="orson-form">
                <textarea
                  ref={composerRef}
                  aria-label={copy('Type a question for Orson...')}
                  placeholder={copy('Type a question for Orson...')}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  className="orson-input"
                />
                <AgentInputTools language={currentLanguage} companyId={companyId} uid={uid} agent={agent} disabled={loading || agent.busy} onTranscript={text => setInputText(previous => `${previous}${previous ? " " : ""}${text}`)} />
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
                      {contextOptions.map(option => (
                        <button
                          type="button"
                          key={option.id}
                          aria-label={option.label}
                          aria-pressed={option.id === selectedCycleId}
                          disabled={option.disabled || contextDisabled}
                          onClick={() => {
                            setSelectedCycleId(option.id);
                            const menu = contextMenuRef.current;
                            if (menu) {
                              menu.open = false;
                              menu.querySelector('summary')?.focus();
                            }
                          }}
                        >
                          <span>{option.label}</span>
                          {option.id === selectedCycleId && <Check size={15} aria-hidden="true" />}
                        </button>
                      ))}
                    </div>
                  </details>
                </div>
                <span className="orson-input-status" role="status">
                    {pondLoadError && !pondsReady ? copy('Pond records could not be loaded.')
                      : !pondsReady ? copy('Loading pond records…')
                      : cyclesLoading ? copy('Loading cycles…')
                      : cyclesError ? copy('Cycles could not be loaded.')
                      : scopeUnavailable ? copy('Choose another cycle or all ponds.')
                      : !ponds.length ? copy('No active pond records connected.') : ''}
                </span>
                <button
                  type="submit"
                  disabled={!inputText.trim() || loading || agent.busy || (!pondsReady && !canSendBeforePonds(inputText)) || scopeUnavailable}
                  className="orson-send"
                  aria-label={copy('Send message')}
                >
                  <ArrowUp size={21} strokeWidth={2.4} />
                </button>
              </form>
            </div>
        </section>
      </div>
    </div>
  );
}
