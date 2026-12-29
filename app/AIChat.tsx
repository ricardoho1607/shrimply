import FarmEdgeGradient, { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import FarmModal from './components/FarmModal';
import FarmModalBackdrop from './components/FarmModalBackdrop';
import { FarmHeaderButton } from './components/FarmPageHeader';
import { farmSurfaceColors } from '../constants/Colors';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { getFunctions, httpsCallable } from 'firebase/functions';
import app, { auth } from '../config/firebase';
import { callRegionalCallable } from './services/regionalCallable';
import { useAgentOperations } from '../orson/useAgentOperations';
import { linkOperationToReply, unlinkedDraftOperationIds, upsertReplyWithOperations } from '../orson/conversationOperations';
import { useOrsonWait } from '../orson/useOrsonWait';
import { trendDescription, trendSymbols } from '../orson/trend';
import OrsonAgentCards from './components/OrsonAgentCards';
import OrsonAgentInput from './components/OrsonAgentInput';
import React, { memo, useCallback, useState, useRef, useEffect, useMemo } from 'react';
import { AccessibilityInfo, BackHandler, Keyboard, Linking, View, Text, TextInput, Pressable, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, StatusBar, ScrollView } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGemini } from './hooks/useGemini';
import { isFarmCycleOpen, isPondCycleActive, usePondStore } from './store/pondStore';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { orsonIdentityKey, OrsonSessionChangedError } from '../orson/session';
import { loadOrsonTranscript, saveOrsonTranscript } from '../orson/transcriptStorage';
import { cleanOrsonResponse } from '../orson/promptBuilder';
import { parseOrsonMessageBlocks, type OrsonSourceItem } from '../orson/messageBlocks';
import { OrsonIncompleteResponseError } from '../orson/responseCompletion';
import type { OrsonResponsePreview } from '../orson/responsePreview';
import { hasFarmPermission } from '../shared/permissions';

interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  message: string;
  timestamp: Date;
  formattedTime?: string;
  language?: string;
  retryPrompt?: string;
  operationIds?: string[];
  cycleId?: string;
  cycleName?: string;
}

const STREAM_THROTTLE_MS = 60;

const formatMessageTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const parseTranscript = (value: string | null): ChatMessage[] => {
  const saved = value ? JSON.parse(value) : [];
  if (!Array.isArray(saved)) return [];
  return saved.flatMap((message) => {
    if (!message || typeof message.id !== 'string' || typeof message.message !== 'string'
      || (message.type !== 'user' && message.type !== 'ai') || typeof message.timestamp !== 'string') return [];
    const timestamp = new Date(message.timestamp);
    return Number.isFinite(timestamp.getTime())
      ? [{ ...message, timestamp, formattedTime: formatMessageTime(timestamp) }]
      : [];
  });
};

const starterQuestions = [
  {
    icon: 'pulse-outline', label: 'Farm check', labelId: 'Cek tambak',
    question: 'What should I check on the farm today based on the latest saved pond records?',
    questionId: 'Apa yang perlu saya periksa di tambak hari ini berdasarkan catatan kolam terakhir?',
  },
  {
    icon: 'cube-outline', label: 'Feed trends', labelId: 'Tren pakan',
    question: 'Compare recorded feed totals over the last 7 days and flag any gaps.',
    questionId: 'Bandingkan total pakan yang tercatat selama 7 hari terakhir dan tunjukkan jika ada data yang kurang.',
  },
  {
    icon: 'water-outline', label: 'Water readings', labelId: 'Data kualitas air',
    question: 'Show the latest saved water readings with their dates.',
    questionId: 'Tampilkan catatan kualitas air terbaru beserta tanggalnya.',
  },
] as const;

const OrsonSourcesPill = React.memo(function OrsonSourcesPill({
  items,
  language,
}: {
  items: OrsonSourceItem[];
  language: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const isId = language === 'id';
  const label = isId
    ? `Sumber · ${items.length}`
    : `${items.length === 1 ? 'Source' : 'Sources'} · ${items.length}`;

  const handleOpen = useCallback((url: string) => {
    if (!/^https?:\/\//i.test(url)) return;
    void Linking.openURL(url).catch(() => undefined);
  }, []);

  return (
    <View style={styles.sourcesWrap}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={({ pressed }) => [styles.sourcesPill, pressed && styles.sourcesPillPressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={label}
      >
        <Ionicons name="globe-outline" size={13} color="#4a78a8" />
        <Text style={styles.sourcesPillText}>{label}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={12} color="#526777" />
      </Pressable>
      {expanded && (
        <View style={styles.sourcesChipList}>
          {items.map((source) => (
            <Pressable
              key={source.url}
              onPress={() => handleOpen(source.url)}
              style={({ pressed }) => [styles.sourceChip, pressed && styles.sourcesPillPressed]}
              accessibilityRole="link"
              accessibilityLabel={source.title}
            >
              <Text style={styles.sourceChipTitle} numberOfLines={1}>{source.title}</Text>
              {!!source.host && source.host.toLowerCase() !== source.title.toLowerCase() && (
                <Text style={styles.sourceChipHost} numberOfLines={1}>{source.host}</Text>
              )}
              <Ionicons name="open-outline" size={11} color="#526777" />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
});

const OrsonAnswerContent = React.memo(function OrsonAnswerContent({ message, complete, language }: {
  message: string; complete: boolean; language: string;
}) {
  const blocks = parseOrsonMessageBlocks(cleanOrsonResponse(message), { showTrends: complete });
  return blocks.map((block, index) => {
    if (block.type === 'sources') return <OrsonSourcesPill key={index} items={block.items} language={language} />;
    if (block.type === 'trends') return <View key={index} style={styles.trends}>
      {block.items.map((item, line) => (
        <View key={line} accessible accessibilityLabel={trendDescription(item, language)} style={styles.trend}>
          <View style={styles.trendHeading}>
            <Text style={styles.trendLabel}>{item.label}</Text>
            <Text style={styles.trendChange}>{trendSymbols[item.direction]}{item.change && ' ' + item.change}</Text>
          </View>
          <Text style={styles.trendValue}>{item.before} → {item.after}{!!item.unit && <Text style={styles.trendLabel}> {item.unit}</Text>}</Text>
        </View>
      ))}
    </View>;
    if (block.type === 'list') return <View key={index} style={{ marginVertical: 4 }}>{block.items.map((item, line) => (
      <Text key={line} style={[styles.messageText, styles.aiText]}>{block.ordered ? `${block.start + line}. ` : '• '}{item}</Text>
    ))}</View>;
    if (block.type !== 'table') return <Text key={index} accessibilityRole={block.type === 'heading' ? 'header' : undefined}
      style={[styles.messageText, styles.aiText, block.type === 'heading' && { fontWeight: '700', marginTop: 8 }, block.type === 'quote' && { marginLeft: 10 }]}
    >{block.text.trim()}</Text>;
    return <ScrollView key={index} horizontal nestedScrollEnabled accessibilityLabel="Pond readings table. Swipe sideways for more columns." style={{maxWidth:'100%',marginVertical:12}}>
      <View>
        <View style={{flexDirection:'row',backgroundColor:'#edf4f8'}}>{block.headers.map((cell,column)=><Text key={column} accessibilityRole="header" style={{width:140,padding:10,fontWeight:'700',color:'#17324D'}}>{cell}</Text>)}</View>
        {block.rows.map((row,line)=><View key={line} style={{flexDirection:'row',borderBottomWidth:1,borderBottomColor:'#d9e4ec'}}>{row.map((cell,column)=><Text key={column} style={{width:140,padding:10,fontSize:13,lineHeight:20,color:'#17324D'}}>{cell}</Text>)}</View>)}
      </View>
    </ScrollView>;
  });
});

// --- HELPERS ---
const detectLanguage = (text: string): string => {
  const cleanText = text.toLowerCase().trim();
  if (cleanText.length < 5) return 'en';
  const patterns = {
    en: { common: /\b(the|is|and|to|a|in|for|on|of|with|you|i)\b/gi, weight: 1 },
    id: { common: /\b(dan|atau|tidak|ya|saya|kami|udang|tambak|air|pakan)\b/gi, weight: 3 },
    zh: { common: /[\u4e00-\u9fff]/g, weight: 1.5 },
    th: { common: /[\u0e00-\u0e7f]/g, weight: 1.5 },
    vi: { common: /\b(tôm|ao|nước|thức ăn|nuôi trồng|bệnh|tăng trưởng)\b/gi, weight: 2 }
  };
  let maxScore = 0;
  let detectedLang = 'en';
  for (const [lang, config] of Object.entries(patterns)) {
    const matches = cleanText.match(config.common);
    const score = matches ? matches.length * (config as any).weight : 0;
    if (score > maxScore) {
      maxScore = score;
      detectedLang = lang;
    }
  }
  return detectedLang;
};

type ChatMessageRowProps = {
  message: ChatMessage;
  isStreaming: boolean;
  currentLanguage: string;
  isIndonesian: boolean;
  retryDisabled: boolean;
  agent: ReturnType<typeof useAgentOperations>;
  onRetry: (retryPrompt: string, retryId: string) => void;
};

const ChatMessageRow = memo(function ChatMessageRow({
  message,
  isStreaming,
  currentLanguage,
  isIndonesian,
  retryDisabled,
  agent,
  onRetry,
}: ChatMessageRowProps) {
  const formattedTime = message.formattedTime ?? formatMessageTime(message.timestamp);
  const hasOperations = Boolean(message.operationIds?.length);

  return (
    <View style={[styles.messageContainer, message.type === 'user' ? styles.userMessage : styles.aiMessage, hasOperations && styles.entryMessage]}>
      <View style={[styles.messageStack, message.type === 'user' && styles.userMessageStack, hasOperations && styles.entryStack]}>
        {message.type === 'ai' && <Text style={styles.author}>Orson</Text>}
        {(message.message || message.retryPrompt) && (
          <View style={message.type === 'user' ? styles.userBubble : styles.aiReply}>
            {message.type === 'ai' ? (
              <OrsonAnswerContent
                message={message.message}
                complete={!isStreaming && !message.retryPrompt}
                language={currentLanguage}
              />
            ) : (
              <Text style={[styles.messageText, styles.userText]}>{message.message}</Text>
            )}
            {message.retryPrompt && (
              <TouchableOpacity
                accessibilityRole="button"
                disabled={retryDisabled}
                onPress={() => onRetry(message.retryPrompt!, message.id)}
              >
                <Text style={styles.retryText}>
                  {isIndonesian ? 'Respons terputus. Coba lagi' : 'Response interrupted. Retry'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {message.type === 'ai' && hasOperations && (
          <OrsonAgentCards agent={agent} operationIds={message.operationIds!} showStatus={false} />
        )}
        {message.type === 'ai' && message.cycleName && (
          <Text style={styles.timestamp}>{message.cycleName}</Text>
        )}
        <Text style={styles.timestamp}>{formattedTime}</Text>
      </View>
    </View>
  );
});

type OrsonDraftSeed = {
  text: string;
  version: number;
};

type OrsonChatComposerProps = {
  draftSeed: OrsonDraftSeed | null;
  companyId: string;
  uid: string;
  agent: ReturnType<typeof useAgentOperations>;
  busy: boolean;
  scopeUnavailable: boolean;
  conversationLanguage: string;
  isIndonesian: boolean;
  contextLabel: string;
  scopeLabel: string;
  inputLabel: string;
  contextPickerOpen: boolean;
  paddingBottom: number;
  onOpenContextPicker: () => void;
  onSendText: (text: string) => Promise<void> | void;
};

const OrsonChatComposer = memo(function OrsonChatComposer({
  draftSeed,
  companyId,
  uid,
  agent,
  busy,
  scopeUnavailable,
  conversationLanguage,
  isIndonesian,
  contextLabel,
  scopeLabel,
  inputLabel,
  contextPickerOpen,
  paddingBottom,
  onOpenContextPicker,
  onSendText,
}: OrsonChatComposerProps) {
  const [inputText, setInputText] = useState('');
  const [appliedSeedVersion, setAppliedSeedVersion] = useState(0);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  let currentText = inputText;
  if (draftSeed && draftSeed.version !== appliedSeedVersion) {
    currentText = draftSeed.text;
    setAppliedSeedVersion(draftSeed.version);
    setInputText(draftSeed.text);
  }

  useEffect(() => {
    if (draftSeed?.text) {
      inputRef.current?.focus?.();
    }
  }, [draftSeed]);

  const sendDisabled = !currentText.trim() || busy || scopeUnavailable;

  const handleTranscript = useCallback((text: string) => {
    setInputText(previous => `${previous}${previous ? ' ' : ''}${text}`);
  }, []);

  const handlePressSend = useCallback(() => {
    const trimmed = currentText.trim();
    if (!trimmed || busy || scopeUnavailable) return;
    Keyboard.dismiss();
    setInputText('');
    void onSendText(trimmed);
  }, [currentText, busy, scopeUnavailable, onSendText]);

  return (
    <View style={[styles.inputContainer, { paddingBottom }]}>
      <FarmEdgeGradient direction="up" color={farmSurfaceColors.card} style={farmEdgeStyles.aboveFooter} />
      <View style={styles.composer}>
        <TextInput
          ref={inputRef}
          style={styles.textInput}
          value={currentText}
          onChangeText={setInputText}
          accessibilityLabel={inputLabel}
          placeholder={inputLabel}
          placeholderTextColor={farmSurfaceColors.mutedText}
          multiline
          editable={!busy}
        />
        <OrsonAgentInput
          companyId={companyId}
          uid={uid}
          agent={agent}
          disabled={busy}
          language={conversationLanguage}
          addFilesLabel={isIndonesian ? 'Tambahkan berkas' : 'Add files'}
          onTranscript={handleTranscript}
        >
          <View style={styles.scope}>
            <Text style={styles.scopeLabel} accessible={false}>{contextLabel}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${contextLabel} · ${scopeLabel}`}
              accessibilityState={{ expanded: contextPickerOpen }}
              disabled={busy}
              onPress={onOpenContextPicker}
              style={[styles.scopeButton, busy && styles.disabled]}
            >
              <Text style={styles.scopeText} numberOfLines={1}>{scopeLabel}</Text>
              <Ionicons name="chevron-down" size={14} color={farmSurfaceColors.secondaryText} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            disabled={sendDisabled}
            style={[styles.sendButton, sendDisabled && styles.disabled]}
            onPress={handlePressSend}
            accessibilityRole="button"
            accessibilityLabel={isIndonesian ? 'Kirim pesan' : 'Send message'}
          >
            <Ionicons name="arrow-up" size={22} color={farmSurfaceColors.onPrimary} />
          </TouchableOpacity>
        </OrsonAgentInput>
        {scopeUnavailable && (
          <Text style={styles.scopeStatus}>
            {isIndonesian ? 'Pilih siklus lain atau semua kolam.' : 'Choose another cycle or all ponds.'}
          </Text>
        )}
      </View>
    </View>
  );
});

// --- MAIN COMPONENT ---
export default function AIChat() {
  const { user, company, loading } = useAuth();
  const currentCompanyId = usePondStore(state => state.currentCompanyId);
  const farmCacheUserId = usePondStore(state => state.farmCacheUserId);
  const identity = !loading && user?.companyId === company?.id && currentCompanyId === company?.id && farmCacheUserId === user?.uid
    ? orsonIdentityKey(user?.uid, company?.id) : null;
  if (!identity) return null;
  return <AIChatSession key={identity} identity={identity} />;
}

function AIChatSession({ identity }: { identity: string }) {
  const { currentLanguage } = useLanguage();
  const isIndonesian = currentLanguage === 'id';
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [transcriptReady, setTranscriptReady] = useState(false);
  const [transcriptLoadFailed, setTranscriptLoadFailed] = useState(false);
  const [transcriptLoadAttempt, setTranscriptLoadAttempt] = useState(0);
  const messagesRef = useRef<ChatMessage[]>([]);
  const pendingReply = useRef<ChatMessage | null>(null);
  const transcriptKey = `orson_mobile_transcript_v1:${identity}`;
  const [conversationLanguage, setConversationLanguage] = useState<string>(currentLanguage);
  const [streamingReplyId, setStreamingReplyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<OrsonResponsePreview | null>(null);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [contextPickerOpen, setContextPickerOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string>();
  const [draftSeed, setDraftSeed] = useState<OrsonDraftSeed | null>(null);
  const streamThrottleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistMessages = useCallback(() => {
    const messages = messagesRef.current;
    const pending = pendingReply.current;
    const saved = pending ? upsertReplyWithOperations(messages, {
      ...pending,
      message: messages.find(message => message.id === pending.id)?.message ?? '',
    }) : messages;
    saveOrsonTranscript(AsyncStorage, transcriptKey, saved.length ? JSON.stringify(saved) : null);
  }, [transcriptKey]);

  const updateMessages = useCallback((update: (previous: ChatMessage[]) => ChatMessage[], persist = true) => {
    const updated = update(messagesRef.current);
    messagesRef.current = updated;
    setMessages(updated);
    if (persist) persistMessages();
  }, [persistMessages]);

  useEffect(() => {
    let active = true;
    void loadOrsonTranscript(AsyncStorage, transcriptKey).then((stored) => {
      if (!active) return;
      const restored = parseTranscript(stored);
      updateMessages(() => restored, false);
      const lastQuestion = restored.findLast(message => message.type === 'user');
      setSelectedCycleId(lastQuestion?.cycleId);
      const lastLanguage = restored.findLast(message => message.type === 'user' && message.language && message.language !== 'en')?.language;
      if (lastLanguage) setConversationLanguage(lastLanguage);
      setTranscriptReady(true);
    }).catch(() => {
      if (active) setTranscriptLoadFailed(true);
    });
    return () => {
      active = false;
      if (pendingReply.current) persistMessages();
    };
  }, [persistMessages, transcriptKey, transcriptLoadAttempt, updateMessages]);

  const { sendMessage, loading, clearChat } = useGemini();

  const waitingLabel = useOrsonWait(loading && !streamingReplyId, conversationLanguage);
  useEffect(() => {
    // Android reads live regions. VoiceOver needs a separate polite announcement.
    if (waitingLabel && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(waitingLabel, { queue: true });
    }
  }, [waitingLabel]);
  const ponds = usePondStore(state => state.ponds);
  const cycles = usePondStore(state => state.cycles);
  const activePonds = useMemo(() => ponds.filter(isPondCycleActive), [ponds]);
  const cycleContexts = useMemo(() => {
    const openCycles = cycles.filter(isFarmCycleOpen);
    return openCycles.map(cycle => ({
      id: cycle.id,
      name: cycle.cycleName,
      ponds: activePonds.filter(pond => pond.cycleId === cycle.id || (!pond.cycleId && openCycles.length === 1)),
    }));
  }, [activePonds, cycles]);
  const { user, company } = useAuth();
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);
  const agentTransport = useCallback(async (name: string, data: Record<string, unknown>) => {
    const connection = await NetInfo.fetch();
    if (auth.currentUser?.uid !== user?.uid || connection.isConnected === false) throw new Error('Reconnect and sign in to use farm actions.');
    if (name === 'executeOrsonAction' || name === 'confirmOrsonOperation') {
      return (await callRegionalCallable(app, name, data, { timeout: 150000, failoverMode: 'not-found-only' })).data;
    }
    return (await httpsCallable(getFunctions(app), name, { timeout: 150000 })(data)).data;
  }, [user]);
  const agent = useAgentOperations(company!.id, user!.uid, agentTransport, AsyncStorage, loading);

  
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const followReply = useRef(true);
  const userScrolling = useRef(false);
  const scrollFrame = useRef<number | null>(null);
  const scrollToLatest = useCallback(() => {
    if (!followReply.current || scrollFrame.current !== null) return;
    scrollFrame.current = requestAnimationFrame(() => {
      scrollFrame.current = null;
      if (followReply.current) scrollViewRef.current?.scrollToEnd({ animated: false });
    });
  }, []);
  const updateFollowReply = ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) => {
    followReply.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 64;
  };
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);

  useEffect(() => {
    if (!chatMenuOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setChatMenuOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [chatMenuOpen]);

  const clearStreamTimer = useCallback(() => {
    const timer = streamThrottleTimerRef.current;
    if (timer === null) return;
    streamThrottleTimerRef.current = null;
    if (typeof window !== 'undefined' && typeof window.clearTimeout === 'function') {
      window.clearTimeout(timer);
    } else {
      clearTimeout(timer);
    }
  }, []);

  useEffect(() => () => {
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = null;
    clearStreamTimer();
  }, [clearStreamTimer]);

  const confirmClearChat = () => {
    setChatMenuOpen(false);
    Alert.alert(
      isIndonesian ? 'Hapus riwayat percakapan?' : 'Clear conversation history?',
      undefined,
      [
        { text: isIndonesian ? 'Batal' : 'Cancel', style: 'cancel' },
        { 
          text: isIndonesian ? 'Hapus' : 'Clear',
          style: 'destructive',
          onPress: () => {
            generation.current += 1;
            clearStreamTimer();
            clearChat();
            followReply.current = true;
            userScrolling.current = false;
            setPreview(null);
            setStreamingReplyId(null);
            setDraftSeed(previous => ({ text: '', version: (previous?.version ?? 0) + 1 }));
            pendingReply.current = null;
            updateMessages(() => []);
          } 
        }
      ]
    );
  };

  const handleSend = useCallback(async (promptText: string, retryId?: string) => {
    const userText = promptText.trim();
    if (!userText || !transcriptReady || loading || agent.busy) return;
    const currentMessages = messagesRef.current;
    const retryMessage = retryId ? currentMessages.find(message => message.id === retryId) : undefined;
    const cycleId = retryMessage ? retryMessage.cycleId : selectedCycleId;
    const cycle = cycleContexts.find(context => context.id === cycleId);
    if (cycleId && !cycle?.ponds.length) return;
    const scopedPonds = cycle?.ponds ?? activePonds;
    const scope = { cycleId, cycleName: cycle?.name };
    const scopeInstruction = cycle
      ? `Use the selected cycle ${cycle.name} for this question. Its ponds are: ${scopedPonds.map(pond => pond.pondName).join(', ')}.`
      : undefined;
    followReply.current = true;
    userScrolling.current = false;
    const currentGeneration = ++generation.current;
    const isCurrent = () => generation.current === currentGeneration;
    const detectedLang = detectLanguage(userText);
    if (detectedLang !== conversationLanguage && detectedLang !== 'en') {
      setConversationLanguage(detectedLang);
    }
    const replyTimestamp = new Date();
    const formattedTime = formatMessageTime(replyTimestamp);
    const turnId = `${replyTimestamp.getTime()}-${currentGeneration}`;
    const replyId = retryId || `orson-${turnId}`;
    pendingReply.current = { id: replyId, type: 'ai', message: '', timestamp: replyTimestamp, formattedTime, retryPrompt: userText, ...scope };
    const userMessage: ChatMessage = {
      id: `user-${turnId}`,
      type: 'user',
      message: userText,
      timestamp: replyTimestamp,
      formattedTime,
      language: detectedLang,
      ...scope,
    };
    if (!retryId) {
      updateMessages(prev => [...prev, userMessage]);
    }
    setPreview(null);
    let previewOpen = true;
    let latestPartial = '';
    let lastFlushAt = 0;
    let streamDone = false;

    const clearPartialTimer = () => {
      clearStreamTimer();
    };

    const upsertReply = (message: string, retryPrompt?: string) => {
      if (!isCurrent()) return;
      updateMessages((previous) => upsertReplyWithOperations(previous, {
        id: replyId, type: 'ai', message, timestamp: replyTimestamp, formattedTime, ...scope, ...(retryPrompt ? { retryPrompt } : {}),
      }), false);
    };

    const flushPartial = () => {
      clearPartialTimer();
      if (streamDone || !isCurrent() || !latestPartial) return;
      lastFlushAt = Date.now();
      upsertReply(latestPartial);
    };

    try {
      const aiResponse = await sendMessage(userText, scopedPonds, {
        companyId: company?.id,
        scopeInstruction,
        initialGeneralTurn: !retryId && !currentMessages.length && !cycleId && !agent.operations.length,
        onPreview: value => { if (isCurrent() && previewOpen) setPreview(value); },
        onActivity: event => { if (isCurrent()) agent.onActivity(event); },
        onOperation: operation => {
          if (!isCurrent()) return;
          agent.receive(operation);
          updateMessages(previous => linkOperationToReply(previous, {
            id: replyId, type: 'ai', message: '', timestamp: replyTimestamp, formattedTime, ...scope,
          }, operation.id));
        },
        agentOperationIds: agent.operations.map(op => op.id),
        timeZone: company?.timeZone,
        conversationHistory: currentMessages
          .filter(message => message.cycleId === cycleId && !message.retryPrompt && message.id !== retryId)
          .slice(-20)
          .map((message) => ({ role: message.type === 'ai' ? 'model' : 'user', text: message.message })),
        onPartialResponse: (partialResponse) => {
          if (!isCurrent() || !partialResponse.trim()) return;
          if (previewOpen) {
            previewOpen = false;
            setPreview(null);
            setStreamingReplyId(replyId);
          }
          latestPartial = partialResponse;
          const elapsed = Date.now() - lastFlushAt;
          if (elapsed >= STREAM_THROTTLE_MS) {
            clearPartialTimer();
            lastFlushAt = Date.now();
            upsertReply(partialResponse);
          } else if (streamThrottleTimerRef.current === null) {
            streamThrottleTimerRef.current = setTimeout(flushPartial, STREAM_THROTTLE_MS - elapsed);
          }
        },
      });
      streamDone = true;
      clearPartialTimer();
      if (!isCurrent()) return;
      upsertReply(aiResponse);
      pendingReply.current = null;
    } catch (error) {
      streamDone = true;
      clearPartialTimer();
      if (!isCurrent() || error instanceof OrsonSessionChangedError) return;
      upsertReply(error instanceof OrsonIncompleteResponseError ? error.partialText : '', userText);
      pendingReply.current = null;
    } finally {
      streamDone = true;
      clearPartialTimer();
      previewOpen = false;
      if (isCurrent()) {
        persistMessages();
        setPreview(null);
        setStreamingReplyId(null);
        agent.clearActivity();
      }
    }
  }, [transcriptReady, loading, selectedCycleId, cycleContexts, conversationLanguage, sendMessage, activePonds, company, agent, updateMessages, persistMessages, clearStreamTimer]);

  const handleRetryMessage = useCallback((retryPrompt: string, retryId: string) => {
    void handleSend(retryPrompt, retryId);
  }, [handleSend]);

  const handleOpenContextPicker = useCallback(() => {
    Keyboard.dismiss();
    setContextPickerOpen(true);
  }, []);

  const availableCycleIds = useMemo(
    () => new Set(cycleContexts.filter(cycle => cycle.ponds.length > 0).map(cycle => cycle.id)),
    [cycleContexts],
  );

  const busy = !transcriptReady || loading || agent.busy;
  const draftIds = unlinkedDraftOperationIds(messages, agent.operations);
  const isEmpty = transcriptReady && !messages.length && !draftIds.length && !loading;
  const selectedCycle = cycleContexts.find(cycle => cycle.id === selectedCycleId);
  const scopeUnavailable = Boolean(selectedCycleId && !selectedCycle?.ponds.length);
  const contextLabel = isIndonesian ? 'Konteks' : 'Context';
  const allLabel = isIndonesian ? 'Semua' : 'All';
  const scopeLabel = selectedCycle?.name ?? (scopeUnavailable ? (isIndonesian ? 'Tidak tersedia' : 'Unavailable') : allLabel);
  const inputLabel = isIndonesian ? 'Ketik pertanyaan untuk Orson…' : 'Type a question for Orson…';
  const assistantLabel = isIndonesian ? 'Asisten akuakultur' : 'Aquaculture assistant';
  const backButton = (
    <FarmHeaderButton icon="arrow-back" label={isIndonesian ? 'Kembali' : 'Go back'} onPress={() => {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }} />
  );

  if (!canUseOrson) return (
    <SafeAreaView style={styles.fullContainer}>
      <View style={styles.permissionState}>
        {backButton}
        <Text style={styles.permissionText}>{isIndonesian ? 'Anda tidak memiliki izin untuk menggunakan Orson AI.' : 'You do not have permission to use Orson AI.'}</Text>
      </View>
    </SafeAreaView>
  );

  return (
    <View style={styles.fullContainer}>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
        <FarmEdgeGradient direction="down" header color={farmSurfaceColors.card} style={farmEdgeStyles.overHeader} />
        <View style={styles.header}>
          {backButton}
          <Text accessibilityRole="header" style={styles.headerTitle}>Orson AI</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isIndonesian ? 'Opsi percakapan' : 'Chat options'}
            accessibilityState={{ expanded: chatMenuOpen }}
            onPress={() => setChatMenuOpen(open => !open)}
            style={styles.optionsButton}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={farmSurfaceColors.secondaryText} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={[styles.chatArea, farmEdgeStyles.underHeaderScroll]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={[styles.messagesContent, styles.headerInset]}
          accessibilityLabel={assistantLabel}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={scrollToLatest}
          onLayout={scrollToLatest}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => { userScrolling.current = true; followReply.current = false; }}
          onMomentumScrollBegin={() => { userScrolling.current = true; }}
          onScroll={event => {
            if (userScrolling.current) updateFollowReply(event);
          }}
          onScrollEndDrag={event => {
            updateFollowReply(event);
            userScrolling.current = false;
          }}
          onMomentumScrollEnd={event => {
            updateFollowReply(event);
            userScrolling.current = false;
          }}
        >
          {!transcriptReady && (
            <View style={styles.emptyChat} accessibilityLiveRegion="polite">
              <Text style={styles.emptyDescription}>{transcriptLoadFailed
                ? (isIndonesian ? 'Riwayat percakapan tidak dapat dimuat.' : 'Could not load the chat history.')
                : (isIndonesian ? 'Memuat riwayat percakapan…' : 'Loading chat history…')}</Text>
              {transcriptLoadFailed && (
                <TouchableOpacity accessibilityRole="button" onPress={() => {
                  setTranscriptLoadFailed(false);
                  setTranscriptLoadAttempt(attempt => attempt + 1);
                }}>
                  <Text style={styles.retryText}>{isIndonesian ? 'Coba lagi' : 'Retry'}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          {isEmpty && (
            <View style={styles.emptyChat}>
              <Text accessibilityRole="header" style={styles.emptyTitle}>{isIndonesian ? 'Apa yang ingin Anda periksa?' : 'What would you like to check?'}</Text>
              <Text style={styles.emptyDescription}>{isIndonesian
                ? 'Tanyakan tentang catatan kolam, atau tambahkan berkas untuk ditinjau bersama Orson.'
                : 'Ask about your pond records, or add a file to review it with Orson.'}</Text>
              <View style={styles.starters}>
                {starterQuestions.map(starter => {
                  const label = isIndonesian ? starter.labelId : starter.label;
                  return (
                    <TouchableOpacity key={starter.label} accessibilityRole="button" accessibilityLabel={label} disabled={busy} style={[styles.starter, busy && styles.disabled]} onPress={() => {
                      const starterText = isIndonesian ? starter.questionId : starter.question;
                      setDraftSeed(previous => ({ text: starterText, version: (previous?.version ?? 0) + 1 }));
                    }}>
                      <Ionicons name={starter.icon} size={17} color={farmSurfaceColors.secondaryText} />
                      <Text style={styles.starterText}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
          {messages.map((message) => (
            <ChatMessageRow
              key={message.id}
              message={message}
              isStreaming={streamingReplyId === message.id}
              currentLanguage={currentLanguage}
              isIndonesian={isIndonesian}
              retryDisabled={busy || Boolean(message.cycleId && !availableCycleIds.has(message.cycleId))}
              agent={agent}
              onRetry={handleRetryMessage}
            />
          ))}
          {waitingLabel && (
            <View style={[styles.messageContainer, styles.aiMessage]}>
              <View style={styles.messageStack}>
                <Text style={styles.waitText} accessibilityLiveRegion="polite">{waitingLabel}</Text>
                {preview && <Text style={[styles.messageText, styles.aiText]}>{preview.title}{'\n'}{preview.recordsText ?? preview.text}</Text>}
              </View>
            </View>
          )}
          <OrsonAgentCards agent={agent} operationIds={draftIds} />
        </ScrollView>

        <OrsonChatComposer
          draftSeed={draftSeed}
          companyId={company!.id}
          uid={user!.uid}
          agent={agent}
          busy={busy}
          scopeUnavailable={scopeUnavailable}
          conversationLanguage={conversationLanguage}
          isIndonesian={isIndonesian}
          contextLabel={contextLabel}
          scopeLabel={scopeLabel}
          inputLabel={inputLabel}
          contextPickerOpen={contextPickerOpen}
          paddingBottom={Math.max(insets.bottom, 12)}
          onOpenContextPicker={handleOpenContextPicker}
          onSendText={handleSend}
        />
      </KeyboardAvoidingView>

      {chatMenuOpen && (
        <View style={styles.menuOverlay} accessibilityViewIsModal>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={isIndonesian ? 'Tutup opsi' : 'Close chat options'} onPress={() => setChatMenuOpen(false)} />
          <View style={[styles.menuPanel, { top: insets.top + 54, right: insets.right + 16 }]}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={isIndonesian ? 'Atur ulang percakapan' : 'Reset conversation'} disabled={!transcriptReady || isEmpty} onPress={confirmClearChat} style={[styles.menuAction, (!transcriptReady || isEmpty) && styles.disabled]}>
              <Ionicons name="trash-outline" size={18} color={farmSurfaceColors.danger} />
              <Text style={styles.resetText}>{isIndonesian ? 'Atur ulang percakapan' : 'Reset chat'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FarmModal visible={contextPickerOpen} transparent animationType="fade" onRequestClose={() => setContextPickerOpen(false)}>{() => (
        <View style={styles.contextOverlay}>
          <FarmModalBackdrop />
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setContextPickerOpen(false)} />
          <View style={styles.contextPanel} accessibilityViewIsModal>
            <View style={styles.contextHeader}>
              <Text accessibilityRole="header" style={styles.headerTitle}>{contextLabel}</Text>
              <FarmHeaderButton icon="close" label={isIndonesian ? 'Tutup' : 'Close'} onPress={() => setContextPickerOpen(false)} />
            </View>
            <ScrollView style={styles.contextOptions} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup">
              {[{ id: undefined, name: allLabel, disabled: false }, ...cycleContexts.map(cycle => ({ id: cycle.id, name: cycle.name, disabled: !cycle.ponds.length }))].map(option => {
                const selected = option.id === selectedCycleId;
                return (
                  <TouchableOpacity key={option.id ?? 'all'} accessibilityRole="radio" accessibilityLabel={option.name} accessibilityState={{ checked: selected, disabled: option.disabled }} disabled={option.disabled} style={[styles.contextOption, selected && styles.selectedContext, option.disabled && styles.disabled]} onPress={() => {
                    setSelectedCycleId(option.id);
                    setContextPickerOpen(false);
                  }}>
                    <Text style={styles.contextOptionText}>{option.name}</Text>
                    {selected && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}</FarmModal>
    </View>
  );
}

const styles = StyleSheet.create({
  fullContainer: { flex: 1, backgroundColor: farmSurfaceColors.card },
  topSafeArea: { zIndex: 2 },
  permissionState: { flex: 1, padding: 20 },
  permissionText: { marginTop: 32, color: farmSurfaceColors.text, fontSize: 16, lineHeight: 24 },
  header: { minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { flex: 1, color: farmSurfaceColors.text, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  optionsButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chatArea: { flex: 1, minHeight: 0, width: '100%', maxWidth: 720, alignSelf: 'center' },
  messagesContainer: { flex: 1 },
  headerInset: { paddingTop: FARM_HEADER_OVERLAP + 16 },
  messagesContent: { flexGrow: 1, paddingHorizontal: 18, paddingBottom: 22, gap: 18 },
  emptyChat: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 16 },
  emptyTitle: { color: farmSurfaceColors.text, fontSize: 23, fontWeight: '700', textAlign: 'center' },
  emptyDescription: { maxWidth: 360, color: farmSurfaceColors.mutedText, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  starters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8 },
  starter: { maxWidth: '100%', minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.inset },
  starterText: { flexShrink: 1, color: farmSurfaceColors.text, fontSize: 13, fontWeight: '500' },
  messageContainer: { maxWidth: '88%', alignSelf: 'flex-start' },
  entryMessage: { width: '100%', maxWidth: '100%' },
  userMessage: { alignSelf: 'flex-end' },
  aiMessage: { width: '100%', maxWidth: '100%' },
  messageStack: { alignItems: 'flex-start', gap: 6 },
  entryStack: { width: '100%' },
  userMessageStack: { alignItems: 'flex-end' },
  author: { color: farmSurfaceColors.primary, fontSize: 13, fontWeight: '700' },
  userBubble: { maxWidth: '100%', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: farmSurfaceColors.primary },
  messageText: { fontSize: 15, lineHeight: 23, flexShrink: 1 },
  userText: { color: farmSurfaceColors.onPrimary },
  aiText: { color: farmSurfaceColors.text },
  aiReply: { maxWidth: '100%', alignSelf: 'stretch' },
  waitText: { color: farmSurfaceColors.primary, fontSize: 14, lineHeight: 22, fontWeight: '500', flexShrink: 1 },
  trends: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginVertical: 10, padding: 12, borderRadius: 10, backgroundColor: farmSurfaceColors.ice },
  trend: { flexGrow: 1, flexShrink: 1, flexBasis: 140, maxWidth: '100%', gap: 4 },
  trendHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 4, columnGap: 8 },
  trendLabel: { color: farmSurfaceColors.secondaryText, fontSize: 12, fontWeight: '500', flexShrink: 1 },
  trendChange: { color: farmSurfaceColors.primary, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], flexShrink: 1 },
  trendValue: { color: farmSurfaceColors.text, fontWeight: '700', fontSize: 16, fontVariant: ['tabular-nums'] },
  sourcesWrap: { marginTop: 8, alignItems: 'flex-start', gap: 6 },
  sourcesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: farmSurfaceColors.selected,
    borderWidth: 1,
    borderColor: '#cddceb',
  },
  sourcesPillPressed: { opacity: 0.72 },
  sourcesPillText: { color: farmSurfaceColors.text, fontSize: 12, fontWeight: '700' },
  sourcesChipList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: '100%' },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: farmSurfaceColors.inset,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  sourceChipTitle: { color: farmSurfaceColors.text, fontSize: 11, fontWeight: '600', flexShrink: 1 },
  sourceChipHost: { color: farmSurfaceColors.mutedText, fontSize: 10, fontWeight: '500' },
  retryText: { minHeight: 44, paddingVertical: 10, color: farmSurfaceColors.text, fontSize: 13, fontWeight: '600' },
  timestamp: { color: farmSurfaceColors.mutedText, fontSize: 11 },
  inputContainer: { paddingHorizontal: 12, backgroundColor: farmSurfaceColors.card, zIndex: 1 },
  composer: { padding: 6, gap: 4, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 22, backgroundColor: farmSurfaceColors.inset },
  textInput: { minHeight: 44, maxHeight: 116, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 4, color: farmSurfaceColors.text, fontSize: 15, lineHeight: 20, textAlignVertical: 'top' },
  scope: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  scopeLabel: { flexShrink: 1, color: farmSurfaceColors.mutedText, fontSize: 12 },
  scopeButton: { flexShrink: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 9, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 10, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  scopeText: { flexShrink: 1, color: farmSurfaceColors.text, fontSize: 13, fontWeight: '600' },
  scopeStatus: { paddingHorizontal: 10, paddingBottom: 4, color: farmSurfaceColors.warningText, fontSize: 12 },
  sendButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: farmSurfaceColors.primary, justifyContent: 'center', alignItems: 'center' },
  disabled: { opacity: 0.48 },
  menuOverlay: { ...StyleSheet.absoluteFill, zIndex: 4 },
  menuPanel: { position: 'absolute', maxWidth: '86%', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card, shadowColor: farmSurfaceColors.primary, shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  menuAction: { minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  resetText: { flexShrink: 1, color: farmSurfaceColors.danger, fontSize: 14, fontWeight: '600' },
  contextOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  contextPanel: { width: '100%', maxWidth: 420, maxHeight: '80%', padding: 12, gap: 8, borderRadius: 20, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  contextHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: 44 },
  contextOptions: { flexGrow: 0 },
  contextOption: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderRadius: 10 },
  contextOptionText: { flex: 1, color: farmSurfaceColors.text, fontSize: 15 },
  selectedContext: { backgroundColor: farmSurfaceColors.selected },
});
