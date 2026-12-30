import FarmEdgeGradient, { FARM_HEADER_OVERLAP, farmEdgeStyles } from './components/FarmEdgeGradient';
import FarmModal from './components/FarmModal';
import FarmModalBackdrop from './components/FarmModalBackdrop';
import { FarmHeaderButton } from './components/FarmPageHeader';
import { farmSurfaceColors } from '../constants/Colors';
import { AppAlert as Alert } from '../components/alerts/appAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { ref as storageRef, uploadBytes, deleteObject } from 'firebase/storage';
import { randomUUID } from 'expo-crypto';
import app, { auth, db, storage } from '../config/firebase';
import { callRegionalCallable } from './services/regionalCallable';
import { useAgentOperations } from '../orson/useAgentOperations';
import { linkOperationToReply, unlinkedDraftOperationIds, upsertReplyWithOperations } from '../orson/conversationOperations';
import { useOrsonWait } from '../orson/useOrsonWait';
import { trendDescription, trendSymbols } from '../orson/trend';
import { agentActivityLabel } from '../shared/orsonAgentPresentation';
import { buildOrsonInlineCharts } from '../orson/chatCharts';
import {
  buildMorningRounds,
  formatMorningWaterSavedSummary,
  parseCheckedPondIds,
  roundsCheckedStorageKey,
  shouldAutoConfirmMorningWater,
  type MorningRoundItem,
} from '../orson/morningRounds';
import type { OrsonCommand } from '../shared/orsonAgentContract';
import {
  getPhotoCategoryMeta,
  ORSON_PHOTO_CATEGORIES,
  type OrsonPhotoAttachment,
  type OrsonPhotoCategory,
} from '../orson/photoTriage';
import OrsonInlineCharts from './components/OrsonInlineCharts';
import OrsonMorningRoundsModal from './components/OrsonMorningRoundsModal';
import OrsonMorningWaterCard, { type MorningEntryTarget } from './components/OrsonMorningWaterCard';
import {
  createOrsonThreadId,
  deriveOrsonThreadTitle,
  mergeOrsonThreads,
  resolveAiSuggestedPrompt,
  sanitizeThreadMessages,
  type OrsonThreadRecord,
} from '../orson/phase1Helpers';
import {
  loadLocalThreads,
  removeThreadFromList,
  saveLocalThreads,
  upsertThreadInList,
  type OrsonThreadSyncState,
} from '../orson/threadStore';
import {
  deleteRemoteOrsonThread,
  saveRemoteOrsonThread,
  subscribeUserOrsonThreads,
} from '../orson/firestoreThreadSync';
import OrsonAgentCards from './components/OrsonAgentCards';
import OrsonAgentInput from './components/OrsonAgentInput';
import React, { memo, useCallback, useState, useRef, useEffect, useMemo } from 'react';
import { AccessibilityInfo, BackHandler, Image, Keyboard, Linking, View, Text, TextInput, Pressable, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, StatusBar, ScrollView } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  pondId?: string;
  pondName?: string;
  cycleId?: string;
  cycleName?: string;
  photoLabel?: string;
  photoNotice?: string;
  suggestedPrompt?: string;
}

type PendingMobilePhoto = {
  uri: string;
  mimeType: string;
  fileName?: string;
  category: OrsonPhotoCategory;
};

const STREAM_THROTTLE_MS = 60;

const formatMessageTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const hydrateMessages = (records: Array<Record<string, unknown>>): ChatMessage[] =>
  records.flatMap((message) => {
    if (!message || typeof message.id !== 'string' || typeof message.message !== 'string'
      || (message.type !== 'user' && message.type !== 'ai') || typeof message.timestamp !== 'string') return [];
    const timestamp = new Date(message.timestamp);
    return Number.isFinite(timestamp.getTime())
      ? [{
          id: message.id,
          type: message.type,
          message: message.message,
          timestamp,
          formattedTime: formatMessageTime(timestamp),
          ...(typeof message.language === 'string' ? { language: message.language } : {}),
          ...(typeof message.retryPrompt === 'string' ? { retryPrompt: message.retryPrompt } : {}),
          ...(Array.isArray(message.operationIds) ? { operationIds: message.operationIds.filter((id): id is string => typeof id === 'string') } : {}),
          ...(typeof message.pondId === 'string' ? { pondId: message.pondId } : {}),
          ...(typeof message.pondName === 'string' ? { pondName: message.pondName } : {}),
          ...(typeof message.cycleId === 'string' ? { cycleId: message.cycleId } : {}),
          ...(typeof message.cycleName === 'string' ? { cycleName: message.cycleName } : {}),
          ...(typeof message.suggestedPrompt === 'string' && message.suggestedPrompt.trim() ? { suggestedPrompt: message.suggestedPrompt.trim() } : {}),
        }]
      : [];
  });

const parseTranscript = (value: string | null): ChatMessage[] => {
  const saved = value ? JSON.parse(value) : [];
  if (!Array.isArray(saved)) return [];
  return hydrateMessages(saved);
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
    const colWidths = block.headers.map((header, colIndex) => {
      const maxChars = Math.max(
        header.length,
        ...block.rows.map((row) => (row[colIndex] ?? '').length),
      );
      return Math.min(220, Math.max(96, Math.ceil(maxChars * 8.2) + 22));
    });
    return <ScrollView key={index} horizontal nestedScrollEnabled accessibilityLabel="Pond readings table. Swipe sideways for more columns." style={{maxWidth:'100%',marginVertical:12}}>
      <View>
        <View style={{flexDirection:'row',backgroundColor:'#edf4f8'}}>{block.headers.map((cell,column)=><Text key={column} accessibilityRole="header" style={{width:colWidths[column],padding:10,fontWeight:'700',color:'#17324D'}}>{cell}</Text>)}</View>
        {block.rows.map((row,line)=><View key={line} style={{flexDirection:'row',borderBottomWidth:1,borderBottomColor:'#d9e4ec'}}>{row.map((cell,column)=><Text key={column} style={{width:colWidths[column],padding:10,fontSize:13,lineHeight:20,color:'#17324D'}}>{cell}</Text>)}</View>)}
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
  previousUserPrompt?: string;
  ponds: Record<string, any>[];
  timeZone?: string;
  isStreaming: boolean;
  selectedPondId?: string;
  currentLanguage: string;
  isIndonesian: boolean;
  retryDisabled: boolean;
  agent: ReturnType<typeof useAgentOperations>;
  onRetry: (retryPrompt: string, retryId: string) => void;
};

const ChatMessageRow = memo(function ChatMessageRow({
  message,
  previousUserPrompt,
  ponds,
  timeZone,
  isStreaming,
  selectedPondId,
  currentLanguage,
  isIndonesian,
  retryDisabled,
  agent,
  onRetry,
}: ChatMessageRowProps) {
  const formattedTime = message.formattedTime ?? formatMessageTime(message.timestamp);
  const hasOperations = Boolean(message.operationIds?.length);
  const isCompleteAi = message.type === 'ai' && !isStreaming && !message.retryPrompt && Boolean(message.message.trim());
  const inlineCharts = isCompleteAi
    ? buildOrsonInlineCharts({
        ponds,
        pondId: message.pondId || selectedPondId,
        messageText: message.message,
        promptText: previousUserPrompt,
        hasOperations,
        language: currentLanguage,
        timeZone,
      })
    : [];

  return (
    <View style={[styles.messageContainer, message.type === 'user' ? styles.userMessage : styles.aiMessage, hasOperations && styles.entryMessage]}>
      <View style={[styles.messageStack, message.type === 'user' && styles.userMessageStack, hasOperations && styles.entryStack]}>
        {message.type === 'ai' && <Text style={styles.author}>Orson</Text>}
        {message.type === 'user' && !!message.photoLabel && (
          <View style={styles.photoPill}>
            <Ionicons name="camera-outline" size={12} color={farmSurfaceColors.primary} />
            <Text style={styles.photoPillText}>{message.photoLabel}</Text>
          </View>
        )}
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
        {message.type === 'ai' && !!message.photoNotice && (
          <Text style={styles.photoNoticeText}>{message.photoNotice}</Text>
        )}
        {inlineCharts.length > 0 && (
          <OrsonInlineCharts charts={inlineCharts} language={currentLanguage} />
        )}
        {message.type === 'ai' && hasOperations && (
          <OrsonAgentCards agent={agent} operationIds={message.operationIds!} showStatus={false} />
        )}
        {message.type === 'ai' && (message.pondName || message.cycleName) && (
          <Text style={styles.timestamp}>{message.pondName || message.cycleName}</Text>
        )}
        <View style={styles.messageFooter}>
          <Text style={styles.timestamp}>{formattedTime}</Text>
        </View>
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
  suggestedPrompt?: string;
  pendingPhoto: PendingMobilePhoto | null;
  onPickTriagePhoto: (photo: { uri: string; mimeType: string; fileName?: string }) => void;
  onChangePhotoCategory: (category: OrsonPhotoCategory) => void;
  onClearPendingPhoto: () => void;
  companyId: string;
  uid: string;
  agent: ReturnType<typeof useAgentOperations>;
  busy: boolean;
  loading: boolean;
  scopeUnavailable: boolean;
  conversationLanguage: string;
  isIndonesian: boolean;
  contextLabel: string;
  scopeLabel: string;
  inputLabel: string;
  contextPickerOpen: boolean;
  paddingBottom: number;
  onOpenContextPicker: () => void;
  onSendText: (text: string, retryId?: string, photo?: PendingMobilePhoto | null) => Promise<void> | void;
  onStop: () => void;
};

const OrsonChatComposer = memo(function OrsonChatComposer({
  draftSeed,
  suggestedPrompt,
  pendingPhoto,
  onPickTriagePhoto,
  onChangePhotoCategory,
  onClearPendingPhoto,
  companyId,
  uid,
  agent,
  busy,
  loading,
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
  onStop,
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

  const sendDisabled = (!currentText.trim() && !pendingPhoto) || busy || scopeUnavailable;

  const handleChangeText = useCallback((next: string) => {
    if (!currentText && next === ' ' && suggestedPrompt && !pendingPhoto) {
      setInputText(suggestedPrompt);
      return;
    }
    setInputText(next);
  }, [currentText, suggestedPrompt, pendingPhoto]);

  const inputPlaceholder = pendingPhoto
    ? (isIndonesian ? 'Tanya Orson tentang foto ini (atau langsung kirim)…' : 'Ask Orson about this photo (or tap Send)…')
    : suggestedPrompt
      ? `${suggestedPrompt} (${isIndonesian ? 'Spasi' : 'Space'})`
      : inputLabel;

  const handleTranscript = useCallback((text: string) => {
    setInputText(previous => `${previous}${previous ? ' ' : ''}${text}`);
  }, []);

  const handlePressSend = useCallback(() => {
    const trimmed = currentText.trim();
    if ((!trimmed && !pendingPhoto) || busy || scopeUnavailable) return;
    Keyboard.dismiss();
    const photoToSend = pendingPhoto;
    setInputText('');
    onClearPendingPhoto();
    void onSendText(trimmed, undefined, photoToSend);
  }, [currentText, pendingPhoto, busy, scopeUnavailable, onClearPendingPhoto, onSendText]);

  return (
    <View style={[styles.inputContainer, { paddingBottom }]}>
      <FarmEdgeGradient direction="up" color={farmSurfaceColors.card} style={farmEdgeStyles.aboveFooter} />
      {pendingPhoto && (
        <View style={styles.photoPreviewBar}>
          <Image source={{ uri: pendingPhoto.uri }} style={styles.photoThumb} />
          <View style={styles.photoPreviewInfo}>
            <Text style={styles.photoPreviewTitle} numberOfLines={1}>
              {isIndonesian ? 'Periksa foto dengan Orson' : 'Inspect photo with Orson'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoCatRow}>
              {ORSON_PHOTO_CATEGORIES.map((cat) => {
                const active = pendingPhoto.category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.photoCatChip, active && styles.photoCatChipActive]}
                    onPress={() => onChangePhotoCategory(cat.id)}
                  >
                    <Text style={[styles.photoCatText, active && styles.photoCatTextActive]}>
                      {isIndonesian ? cat.labelId : cat.labelEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isIndonesian ? 'Hapus foto' : 'Remove photo'}
            style={styles.photoRemoveBtn}
            onPress={onClearPendingPhoto}
          >
            <Ionicons name="close" size={16} color={farmSurfaceColors.mutedText} />
          </TouchableOpacity>
        </View>
      )}
      <View style={styles.composer}>
        <TextInput
          ref={inputRef}
          style={styles.textInput}
          value={currentText}
          onChangeText={handleChangeText}
          onKeyPress={(event) => {
            if (event?.nativeEvent?.key === 'Tab' && !currentText && suggestedPrompt && !pendingPhoto) {
              setInputText(suggestedPrompt);
            }
          }}
          accessibilityLabel={inputLabel}
          placeholder={inputPlaceholder}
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
          onPickTriagePhoto={onPickTriagePhoto}
        >
          <View style={styles.scope}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${contextLabel} · ${scopeLabel}`}
              accessibilityState={{ expanded: contextPickerOpen }}
              disabled={busy}
              onPress={onOpenContextPicker}
              style={[styles.scopeButton, busy && styles.disabled]}
            >
              <Text style={styles.scopeText} numberOfLines={1}>{scopeLabel}</Text>
              <Ionicons name="chevron-down" size={13} color={farmSurfaceColors.secondaryText} />
            </TouchableOpacity>
          </View>
          {loading ? (
            <TouchableOpacity
              style={[styles.sendButton, styles.stopButton]}
              onPress={onStop}
              accessibilityRole="button"
              accessibilityLabel={isIndonesian ? 'Hentikan jawaban' : 'Stop response'}
            >
              <Ionicons name="stop" size={18} color={farmSurfaceColors.onPrimary} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              disabled={sendDisabled}
              style={[styles.sendButton, sendDisabled && styles.disabled]}
              onPress={handlePressSend}
              accessibilityRole="button"
              accessibilityLabel={isIndonesian ? 'Kirim pesan' : 'Send message'}
            >
              <Ionicons name="arrow-up" size={22} color={farmSurfaceColors.onPrimary} />
            </TouchableOpacity>
          )}
        </OrsonAgentInput>
        {scopeUnavailable && (
          <Text style={styles.scopeStatus}>
            {isIndonesian ? 'Pilih kolam lain, siklus lain, atau semua kolam.' : 'Choose another pond, cycle, or all ponds.'}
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
  const { user, company } = useAuth();
  const routeParams = (typeof useLocalSearchParams === 'function' ? useLocalSearchParams() : {}) as {
    pondId?: string | string[];
    cycleId?: string | string[];
    prompt?: string | string[];
  };
  const paramValue = (value?: string | string[]) => Array.isArray(value) ? value[0] : value;
  const linkedPondId = paramValue(routeParams?.pondId);
  const linkedCycleId = paramValue(routeParams?.cycleId);
  const linkedPrompt = paramValue(routeParams?.prompt);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threads, setThreads] = useState<OrsonThreadRecord[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => createOrsonThreadId());
  const [syncState, setSyncState] = useState<OrsonThreadSyncState>('local');
  const [threadsModalOpen, setThreadsModalOpen] = useState(false);
  const [roundsModalOpen, setRoundsModalOpen] = useState(false);
  const [checkedRoundPonds, setCheckedRoundPonds] = useState<string[]>([]);
  const [morningEntryTarget, setMorningEntryTarget] = useState<MorningEntryTarget | null>(null);
  const [morningEntryError, setMorningEntryError] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<PendingMobilePhoto | null>(null);
  const [transcriptReady, setTranscriptReady] = useState(false);
  const [transcriptLoadFailed, setTranscriptLoadFailed] = useState(false);
  const [transcriptLoadAttempt, setTranscriptLoadAttempt] = useState(0);
  const messagesRef = useRef<ChatMessage[]>([]);
  const threadsRef = useRef<OrsonThreadRecord[]>([]);
  const activeThreadIdRef = useRef<string>(activeThreadId);
  const pendingReply = useRef<ChatMessage | null>(null);
  const appliedLinkKeyRef = useRef<string>('');
  const transcriptKey = `orson_mobile_transcript_v1:${identity}`;
  const [conversationLanguage, setConversationLanguage] = useState<string>(currentLanguage);
  const [streamingReplyId, setStreamingReplyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<OrsonResponsePreview | null>(null);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [contextPickerOpen, setContextPickerOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string>();
  const [selectedPondId, setSelectedPondId] = useState<string>();
  const [draftSeed, setDraftSeed] = useState<OrsonDraftSeed | null>(null);
  const streamThrottleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  activeThreadIdRef.current = activeThreadId;
  threadsRef.current = threads;

  const persistMessages = useCallback((syncRemote = false) => {
    const currentMessages = messagesRef.current;
    const pending = pendingReply.current;
    const saved = pending ? upsertReplyWithOperations(currentMessages, {
      ...pending,
      message: currentMessages.find(message => message.id === pending.id)?.message ?? '',
    }) : currentMessages;
    saveOrsonTranscript(AsyncStorage, transcriptKey, saved.length ? JSON.stringify(saved) : null);

    if (!company?.id || !user?.uid) return;
    if (!saved.length) return;
    const threadId = activeThreadIdRef.current;
    const existing = threadsRef.current.find(item => item.id === threadId);
    const lastScoped = [...saved].reverse().find(item => item.pondId || item.cycleId);
    const now = Date.now();
    const record: OrsonThreadRecord = {
      id: threadId,
      companyId: company.id,
      title: deriveOrsonThreadTitle(saved, existing?.title || (isIndonesian ? 'Obrolan baru' : 'New chat')),
      ...(lastScoped?.pondId ? { pondId: lastScoped.pondId, pondName: lastScoped.pondName } : {}),
      ...(lastScoped?.cycleId ? { cycleId: lastScoped.cycleId, cycleName: lastScoped.cycleName } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      messages: sanitizeThreadMessages(saved),
    };
    const nextThreads = upsertThreadInList(threadsRef.current, record);
    threadsRef.current = nextThreads;
    setThreads(nextThreads);
    saveLocalThreads(AsyncStorage, identity, nextThreads);
    if (syncRemote && !pending) {
      void saveRemoteOrsonThread(db, user.uid, record);
    }
  }, [company?.id, identity, isIndonesian, transcriptKey, user?.uid]);

  const updateMessages = useCallback((update: (previous: ChatMessage[]) => ChatMessage[], persist = true) => {
    const updated = update(messagesRef.current);
    messagesRef.current = updated;
    setMessages(updated);
    if (persist) persistMessages(false);
  }, [persistMessages]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      loadOrsonTranscript(AsyncStorage, transcriptKey),
      loadLocalThreads(AsyncStorage, identity, company?.id || ''),
    ]).then(([stored, localThreads]) => {
      if (!active) return;
      const restored = parseTranscript(stored);
      let initialThreads = localThreads;
      let initialMessages = restored;
      let initialThreadId = activeThreadIdRef.current;

      if (restored.length) {
        if (localThreads.length) {
          initialThreadId = localThreads[0].id;
        } else if (company?.id) {
          const now = Date.now();
          const migrated: OrsonThreadRecord = {
            id: initialThreadId,
            companyId: company.id,
            title: deriveOrsonThreadTitle(restored, 'Chat'),
            createdAt: now,
            updatedAt: now,
            messages: sanitizeThreadMessages(restored),
          };
          initialThreads = [migrated];
          saveLocalThreads(AsyncStorage, identity, initialThreads);
        }
      } else if (localThreads.length && stored === null) {
        // Only fall back to thread list if transcript wasn't explicitly cleared.
        initialThreads = localThreads;
      }

      threadsRef.current = initialThreads;
      setThreads(initialThreads);
      setActiveThreadId(initialThreadId);
      updateMessages(() => initialMessages, false);
      const lastQuestion = initialMessages.findLast(message => message.type === 'user');
      if (!linkedPondId && !linkedCycleId) {
        setSelectedPondId(lastQuestion?.pondId);
        setSelectedCycleId(lastQuestion?.pondId ? undefined : lastQuestion?.cycleId);
      }
      const lastLanguage = initialMessages.findLast(message => message.type === 'user' && message.language && message.language !== 'en')?.language;
      if (lastLanguage) setConversationLanguage(lastLanguage);
      setTranscriptReady(true);
    }).catch(() => {
      if (active) setTranscriptLoadFailed(true);
    });
    return () => {
      active = false;
      if (pendingReply.current) persistMessages(false);
    };
  }, [company?.id, identity, linkedCycleId, linkedPondId, persistMessages, transcriptKey, transcriptLoadAttempt, updateMessages]);

  // Apply deep-link route params (?pondId=...&cycleId=...&prompt=...)
  useEffect(() => {
    if (!transcriptReady) return;
    const linkKey = `${linkedPondId || ''}|${linkedCycleId || ''}|${linkedPrompt || ''}`;
    if (linkKey === '||' || appliedLinkKeyRef.current === linkKey) return;
    appliedLinkKeyRef.current = linkKey;
    if (messagesRef.current.length) {
      setActiveThreadId(createOrsonThreadId());
      updateMessages(() => [], false);
    }
    if (linkedPondId) {
      setSelectedPondId(linkedPondId);
      setSelectedCycleId(undefined);
    } else if (linkedCycleId) {
      setSelectedCycleId(linkedCycleId);
      setSelectedPondId(undefined);
    }
    if (linkedPrompt) {
      setDraftSeed(previous => ({ text: linkedPrompt, version: (previous?.version ?? 0) + 1 }));
    }
  }, [linkedCycleId, linkedPondId, linkedPrompt, transcriptReady, updateMessages]);

  const { sendMessage, stopGeneration, loading, clearChat } = useGemini();

  const waitingLabel = useOrsonWait(loading && !streamingReplyId, conversationLanguage);
  useEffect(() => {
    // Android reads live regions. VoiceOver needs a separate polite announcement.
    if (waitingLabel && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(waitingLabel, { queue: true });
    }
  }, [waitingLabel]);
  const ponds = usePondStore(state => state.ponds);
  const cycles = usePondStore(state => state.cycles);
  const activePonds = useMemo(
    () => ponds
      .filter(isPondCycleActive)
      .sort((a, b) => (a.pondName || '').localeCompare(b.pondName || '', undefined, { numeric: true, sensitivity: 'base' })),
    [ponds],
  );
  const cycleContexts = useMemo(() => {
    const openCycles = cycles.filter(isFarmCycleOpen);
    return openCycles.map(cycle => ({
      id: cycle.id,
      name: cycle.cycleName,
      ponds: activePonds.filter(pond => pond.cycleId === cycle.id || (!pond.cycleId && openCycles.length === 1)),
    }));
  }, [activePonds, cycles]);
  const canUseOrson = hasFarmPermission(user, 'useOrson', company?.ownerId);

  const morningRounds = useMemo(
    () => buildMorningRounds(activePonds as Record<string, any>[], { timeZone: company?.timeZone, language: currentLanguage }),
    [activePonds, company?.timeZone, currentLanguage],
  );

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(roundsCheckedStorageKey(identity, morningRounds.dateKey))
      .then((raw) => { if (active) setCheckedRoundPonds(parseCheckedPondIds(raw)); })
      .catch(() => {});
    return () => { active = false; };
  }, [identity, morningRounds.dateKey]);

  const toggleRoundChecked = useCallback((pondId: string) => {
    setCheckedRoundPonds((prev) => {
      const next = prev.includes(pondId) ? prev.filter((id) => id !== pondId) : [...prev, pondId];
      void AsyncStorage.setItem(roundsCheckedStorageKey(identity, morningRounds.dateKey), JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [identity, morningRounds.dateKey]);

  const markRoundChecked = useCallback((pondId: string) => {
    setCheckedRoundPonds((prev) => {
      if (prev.includes(pondId)) return prev;
      const next = [...prev, pondId];
      void AsyncStorage.setItem(roundsCheckedStorageKey(identity, morningRounds.dateKey), JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, [identity, morningRounds.dateKey]);

  const handlePickTriagePhoto = useCallback((photo: { uri: string; mimeType: string; fileName?: string }) => {
    setPendingPhoto({ ...photo, category: 'shrimp' });
  }, []);

  const handleChangePhotoCategory = useCallback((category: OrsonPhotoCategory) => {
    setPendingPhoto((prev) => (prev ? { ...prev, category } : null));
  }, []);

  const handleClearPendingPhoto = useCallback(() => {
    setPendingPhoto(null);
  }, []);

  // Sync threads with Firestore in the background when permitted.
  useEffect(() => {
    if (!canUseOrson || !user?.uid || !company?.id) return;
    return subscribeUserOrsonThreads({
      db,
      uid: user.uid,
      companyId: company.id,
      onSyncState: setSyncState,
      onThreads: (remoteThreads) => {
        const merged = mergeOrsonThreads(threadsRef.current, remoteThreads);
        threadsRef.current = merged;
        setThreads(merged);
        saveLocalThreads(AsyncStorage, identity, merged);
      },
    });
  }, [canUseOrson, company?.id, identity, user?.uid]);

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

  const handleStop = useCallback(() => {
    generation.current += 1;
    clearStreamTimer();
    stopGeneration?.();
    pendingReply.current = null;
    setPreview(null);
    setStreamingReplyId(null);
    agent.clearActivity();
    persistMessages(true);
  }, [agent, clearStreamTimer, persistMessages, stopGeneration]);

  const handleNewChat = useCallback(() => {
    generation.current += 1;
    clearStreamTimer();
    clearChat();
    agent.clearActivity();
    followReply.current = true;
    userScrolling.current = false;
    setPreview(null);
    setStreamingReplyId(null);
    pendingReply.current = null;
    setActiveThreadId(createOrsonThreadId());
    updateMessages(() => [], false);
    saveOrsonTranscript(AsyncStorage, transcriptKey, null);
    setThreadsModalOpen(false);
  }, [agent, clearChat, clearStreamTimer, transcriptKey, updateMessages]);

  const handleSelectThread = useCallback((thread: OrsonThreadRecord) => {
    generation.current += 1;
    clearStreamTimer();
    clearChat();
    agent.clearActivity();
    setPreview(null);
    setStreamingReplyId(null);
    pendingReply.current = null;
    setActiveThreadId(thread.id);
    const hydrated = hydrateMessages(thread.messages as unknown as Array<Record<string, unknown>>);
    updateMessages(() => hydrated, false);
    saveOrsonTranscript(AsyncStorage, transcriptKey, hydrated.length ? JSON.stringify(hydrated) : null);
    setSelectedPondId(thread.pondId);
    setSelectedCycleId(thread.pondId ? undefined : thread.cycleId);
    setThreadsModalOpen(false);
  }, [agent, clearChat, clearStreamTimer, transcriptKey, updateMessages]);

  const handleDeleteThread = useCallback((threadId: string) => {
    const nextThreads = removeThreadFromList(threadsRef.current, threadId);
    threadsRef.current = nextThreads;
    setThreads(nextThreads);
    saveLocalThreads(AsyncStorage, identity, nextThreads);
    if (user?.uid) void deleteRemoteOrsonThread(db, user.uid, threadId);
    if (threadId === activeThreadIdRef.current) {
      handleNewChat();
    }
  }, [handleNewChat, identity, user?.uid]);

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
            const removedId = activeThreadIdRef.current;
            const nextThreads = removeThreadFromList(threadsRef.current, removedId);
            threadsRef.current = nextThreads;
            setThreads(nextThreads);
            saveLocalThreads(AsyncStorage, identity, nextThreads);
            if (user?.uid) void deleteRemoteOrsonThread(db, user.uid, removedId);
            setActiveThreadId(createOrsonThreadId());
            updateMessages(() => []);
          }
        }
      ]
    );
  };

  const handleSend = useCallback(async (promptText: string, retryId?: string, photoToSend?: PendingMobilePhoto | null) => {
    const fallbackPrompt = photoToSend
      ? (isIndonesian
          ? getPhotoCategoryMeta(photoToSend.category).defaultPromptId
          : getPhotoCategoryMeta(photoToSend.category).defaultPromptEn)
      : '';
    const userText = promptText.trim() || fallbackPrompt;
    if (!userText || !transcriptReady || loading || agent.busy) return;
    const currentMessages = messagesRef.current;
    const retryMessage = retryId ? currentMessages.find(message => message.id === retryId) : undefined;
    const cycleId = retryMessage ? retryMessage.cycleId : selectedCycleId;
    const pondId = retryMessage ? retryMessage.pondId : selectedPondId;
    const cycle = cycleContexts.find(context => context.id === cycleId);
    if (cycleId && !cycle?.ponds.length) return;
    const scopedPond = pondId ? activePonds.find(pond => pond.id === pondId) : undefined;
    if (pondId && !scopedPond) return;
    const scopedPonds = scopedPond ? [scopedPond] : (cycle?.ponds ?? activePonds);
    const scope = { cycleId, cycleName: cycle?.name, pondId, pondName: scopedPond?.pondName };
    const scopeInstruction = scopedPond
      ? `Use the selected pond for this question: ${scopedPond.pondName}.`
      : cycle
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

    let photoAttachment: OrsonPhotoAttachment | undefined;
    let uploadedPhotoRef: ReturnType<typeof storageRef> | null = null;
    let photoInspectedByServer = false;
    const photoMeta = photoToSend ? getPhotoCategoryMeta(photoToSend.category) : null;
    const photoLabel = photoToSend && photoMeta
      ? `${isIndonesian ? photoMeta.labelId : photoMeta.labelEn}${photoToSend.fileName ? `: ${photoToSend.fileName}` : ''}`
      : undefined;

    if (photoToSend && company?.id && user?.uid) {
      try {
        const uploadId = randomUUID();
        uploadedPhotoRef = storageRef(storage, `companies/${company.id}/orsonTemp/${user.uid}/${uploadId}`);
        const blob = await (await fetch(photoToSend.uri)).blob();
        if (blob.size > 10 * 1024 * 1024) {
          Alert.alert(isIndonesian ? 'Foto terlalu besar' : 'Photo too large', isIndonesian ? 'Gunakan foto maksimal 10 MB.' : 'Use a photo up to 10 MB.');
          return;
        }
        await uploadBytes(uploadedPhotoRef, blob, { contentType: photoToSend.mimeType || 'image/jpeg' });
        photoAttachment = {
          uploadId,
          category: photoToSend.category,
          fileName: photoToSend.fileName,
          mimeType: photoToSend.mimeType,
        };
      } catch {
        Alert.alert(isIndonesian ? 'Gagal mengunggah foto' : 'Photo upload failed', isIndonesian ? 'Periksa koneksi Anda dan coba lagi.' : 'Check your connection and try again.');
        return;
      }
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
      ...(photoLabel ? { photoLabel } : {}),
    };
    if (!retryId) {
      updateMessages(prev => [...prev, userMessage]);
    }
    setPreview(null);
    let previewOpen = true;
    let latestPartial = '';
    let lastFlushAt = 0;
    let streamDone = false;
    let photoNotice: string | undefined;
    let turnSuggestedPrompt = '';

    const clearPartialTimer = () => {
      clearStreamTimer();
    };

    const upsertReply = (message: string, retryPrompt?: string) => {
      if (!isCurrent()) return;
      updateMessages((previous) => upsertReplyWithOperations(previous, {
        id: replyId, type: 'ai', message, timestamp: replyTimestamp, formattedTime, ...scope,
        ...(photoNotice ? { photoNotice } : {}),
        ...(turnSuggestedPrompt && !retryPrompt ? { suggestedPrompt: turnSuggestedPrompt } : {}),
        ...(retryPrompt ? { retryPrompt } : {}),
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
        photoAttachment,
        onPhotoInspected: (inspected) => { photoInspectedByServer = inspected; },
        onSuggestedPrompt: (prompt) => { turnSuggestedPrompt = prompt; },
        initialGeneralTurn: !retryId && !currentMessages.length && !cycleId && !pondId && !agent.operations.length && !photoAttachment,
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
          .filter(message => message.cycleId === cycleId && message.pondId === pondId && !message.retryPrompt && message.id !== retryId)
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
      photoNotice = photoAttachment && !photoInspectedByServer
        ? (isIndonesian
            ? 'Catatan: Analisis foto langsung aktif setelah fungsi backend Orson terbaru di-deploy.'
            : 'Note: Live photo inspection activates once the updated Orson backend function is deployed.')
        : undefined;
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
      if (uploadedPhotoRef) {
        void deleteObject(uploadedPhotoRef).catch(() => {});
      }
      if (isCurrent()) {
        persistMessages(true);
        setPreview(null);
        setStreamingReplyId(null);
        agent.clearActivity();
      }
    }
  }, [transcriptReady, loading, selectedCycleId, selectedPondId, cycleContexts, conversationLanguage, sendMessage, activePonds, company, user?.uid, isIndonesian, agent, updateMessages, persistMessages, clearStreamTimer]);

  const handleRetryMessage = useCallback((retryPrompt: string, retryId: string) => {
    void handleSend(retryPrompt, retryId);
  }, [handleSend]);

  const handleSubmitMorningWater = useCallback(async (command: OrsonCommand) => {
    if (!morningEntryTarget) return;
    setMorningEntryError('');
    const prepared = await agent.prepare([command]);
    if (!prepared) {
      setMorningEntryError(
        agent.error || (isIndonesian ? 'Gagal menyiapkan catatan air pagi.' : 'Could not prepare morning water reading.'),
      );
      return;
    }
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
        markRoundChecked(morningEntryTarget.pondId);
        agent.dismiss(confirmed.id);
        setMorningEntryTarget(null);
        followReply.current = true;
        const savedAt = new Date();
        setMessages((prev) => [
          ...prev,
          {
            id: `morning_saved_${Date.now()}`,
            type: 'ai',
            message: summaryText,
            timestamp: savedAt,
            formattedTime: formatMessageTime(savedAt),
            language: currentLanguage,
            pondId: morningEntryTarget.pondId,
            pondName: morningEntryTarget.pondName,
          },
        ]);
        return;
      }
    }
    setMorningEntryTarget(null);
    followReply.current = true;
    const draftAt = new Date();
    setMessages((prev) => [
      ...prev,
      {
        id: `morning_draft_${Date.now()}`,
        type: 'ai',
        message: isIndonesian
          ? 'Draf kualitas air pagi disiapkan. Tinjau perbedaan nilai pada kartu lalu simpan.'
          : 'Morning water draft prepared. Review the changes on the card and save.',
        timestamp: draftAt,
        formattedTime: formatMessageTime(draftAt),
        language: currentLanguage,
        pondId: morningEntryTarget.pondId,
        pondName: morningEntryTarget.pondName,
        operationIds: [prepared.id],
      },
    ]);
  }, [agent, currentLanguage, isIndonesian, markRoundChecked, morningEntryTarget]);

  const handleOpenContextPicker = useCallback(() => {
    Keyboard.dismiss();
    setContextPickerOpen(true);
  }, []);

  const availableCycleIds = useMemo(
    () => new Set(cycleContexts.filter(cycle => cycle.ponds.length > 0).map(cycle => cycle.id)),
    [cycleContexts],
  );
  const availablePondIds = useMemo(
    () => new Set(activePonds.map(pond => pond.id)),
    [activePonds],
  );

  const busy = !transcriptReady || loading || agent.busy;
  const draftIds = unlinkedDraftOperationIds(messages, agent.operations);
  const isEmpty = transcriptReady && !messages.length && !draftIds.length && !loading;
  const selectedCycle = cycleContexts.find(cycle => cycle.id === selectedCycleId);
  const selectedPond = activePonds.find(pond => pond.id === selectedPondId);
  const scopeUnavailable = Boolean(
    (selectedCycleId && !selectedCycle?.ponds.length) ||
    (selectedPondId && !selectedPond),
  );
  const contextLabel = isIndonesian ? 'Konteks' : 'Context';
  const allLabel = isIndonesian ? 'Semua' : 'All';
  const scopeLabel = selectedPond?.pondName
    ?? selectedCycle?.name
    ?? (scopeUnavailable ? (isIndonesian ? 'Tidak tersedia' : 'Unavailable') : allLabel);
  const inputLabel = isIndonesian ? 'Ketik pertanyaan untuk Orson…' : 'Type a question for Orson…';
  const assistantLabel = isIndonesian ? 'Asisten akuakultur' : 'Aquaculture assistant';
  const liveStatusLabel = waitingLabel
    ? (agent.activity ? `${agentActivityLabel(agent.activity.step, conversationLanguage)}…` : waitingLabel)
    : null;
  const suggestedPrompt = useMemo(() => {
    if (busy || pendingPhoto) return '';
    return resolveAiSuggestedPrompt(messages, streamingReplyId);
  }, [busy, pendingPhoto, messages, streamingReplyId]);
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
            accessibilityLabel={isIndonesian ? 'Cek pagi kolam' : 'Morning rounds'}
            onPress={() => setRoundsModalOpen(true)}
            style={styles.headerActionButton}
          >
            <View>
              <Ionicons name="clipboard-outline" size={20} color={farmSurfaceColors.secondaryText} />
              {(morningRounds.counts.red + morningRounds.counts.amber) > 0 && (
                <View style={[styles.headerDot, { backgroundColor: morningRounds.counts.red > 0 ? farmSurfaceColors.danger : '#d97706' }]} />
              )}
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isIndonesian ? 'Riwayat percakapan' : 'Chat history'}
            onPress={() => setThreadsModalOpen(true)}
            style={styles.headerActionButton}
          >
            <Ionicons name="chatbubbles-outline" size={20} color={farmSurfaceColors.secondaryText} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isIndonesian ? 'Percakapan baru' : 'New chat'}
            disabled={isEmpty}
            onPress={handleNewChat}
            style={[styles.headerActionButton, isEmpty && styles.disabled]}
          >
            <Ionicons name="create-outline" size={20} color={farmSurfaceColors.secondaryText} />
          </TouchableOpacity>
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
                ? 'Tanyakan catatan kolam, rekam suara di tepi tambak, atau foto berkas untuk ditinjau bersama Orson.'
                : 'Ask about your pond records, speak pond-side notes by voice, or snap a photo to review with Orson.'}</Text>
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
          {messages.map((message, index) => (
            <ChatMessageRow
              key={message.id}
              message={message}
              previousUserPrompt={index > 0 && messages[index - 1]?.type === 'user' ? messages[index - 1].message : undefined}
              ponds={activePonds as Record<string, any>[]}
              timeZone={company?.timeZone}
              isStreaming={streamingReplyId === message.id}
              selectedPondId={selectedPondId}
              currentLanguage={currentLanguage}
              isIndonesian={isIndonesian}
              retryDisabled={
                busy ||
                Boolean(message.cycleId && !availableCycleIds.has(message.cycleId)) ||
                Boolean(message.pondId && !availablePondIds.has(message.pondId))
              }
              agent={agent}
              onRetry={handleRetryMessage}
            />
          ))}
          {liveStatusLabel && (
            <View style={[styles.messageContainer, styles.aiMessage]}>
              <View style={styles.messageStack}>
                <Text style={styles.waitText} accessibilityLiveRegion="polite">{liveStatusLabel}</Text>
                {preview && <Text style={[styles.messageText, styles.aiText]}>{preview.title}{'\n'}{preview.recordsText ?? preview.text}</Text>}
              </View>
            </View>
          )}
          <OrsonAgentCards agent={agent} operationIds={draftIds} />
          {morningEntryTarget && (
            <OrsonMorningWaterCard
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
        </ScrollView>

        <OrsonChatComposer
          draftSeed={draftSeed}
          suggestedPrompt={suggestedPrompt}
          pendingPhoto={pendingPhoto}
          onPickTriagePhoto={handlePickTriagePhoto}
          onChangePhotoCategory={handleChangePhotoCategory}
          onClearPendingPhoto={handleClearPendingPhoto}
          companyId={company!.id}
          uid={user!.uid}
          agent={agent}
          busy={busy}
          loading={loading}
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
          onStop={handleStop}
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
              <TouchableOpacity
                key="all"
                accessibilityRole="radio"
                accessibilityLabel={allLabel}
                accessibilityState={{ checked: !selectedCycleId && !selectedPondId, disabled: false }}
                style={[styles.contextOption, !selectedCycleId && !selectedPondId && styles.selectedContext]}
                onPress={() => {
                  setSelectedCycleId(undefined);
                  setSelectedPondId(undefined);
                  setContextPickerOpen(false);
                }}
              >
                <Text style={styles.contextOptionText}>{allLabel}</Text>
                {!selectedCycleId && !selectedPondId && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.primary} />}
              </TouchableOpacity>
              {cycleContexts.length > 0 && (
                <>
                  <Text style={styles.contextGroupLabel}>{isIndonesian ? 'SIKLUS' : 'CYCLES'}</Text>
                  {cycleContexts.map(cycle => {
                    const selected = !selectedPondId && cycle.id === selectedCycleId;
                    const disabled = !cycle.ponds.length;
                    return (
                      <TouchableOpacity
                        key={`cycle:${cycle.id}`}
                        accessibilityRole="radio"
                        accessibilityLabel={cycle.name}
                        accessibilityState={{ checked: selected, disabled }}
                        disabled={disabled}
                        style={[styles.contextOption, selected && styles.selectedContext, disabled && styles.disabled]}
                        onPress={() => {
                          setSelectedCycleId(cycle.id);
                          setSelectedPondId(undefined);
                          setContextPickerOpen(false);
                        }}
                      >
                        <Text style={styles.contextOptionText}>{cycle.name}</Text>
                        {selected && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}
              {activePonds.length > 0 && (
                <>
                  <Text style={styles.contextGroupLabel}>{isIndonesian ? 'KOLAM' : 'PONDS'}</Text>
                  {activePonds.map(pond => {
                    const selected = pond.id === selectedPondId;
                    return (
                      <TouchableOpacity
                        key={`pond:${pond.id}`}
                        accessibilityRole="radio"
                        accessibilityLabel={pond.pondName}
                        accessibilityState={{ checked: selected, disabled: false }}
                        style={[styles.contextOption, selected && styles.selectedContext]}
                        onPress={() => {
                          setSelectedPondId(pond.id);
                          setSelectedCycleId(undefined);
                          setContextPickerOpen(false);
                        }}
                      >
                        <Text style={styles.contextOptionText}>{pond.pondName}</Text>
                        {selected && <Ionicons name="checkmark" size={18} color={farmSurfaceColors.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      )}</FarmModal>

      <FarmModal visible={threadsModalOpen} transparent animationType="fade" onRequestClose={() => setThreadsModalOpen(false)}>{() => (
        <View style={styles.contextOverlay}>
          <FarmModalBackdrop />
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setThreadsModalOpen(false)} />
          <View style={styles.contextPanel} accessibilityViewIsModal>
            <View style={styles.contextHeader}>
              <Text accessibilityRole="header" style={styles.headerTitle}>
                {isIndonesian ? 'Riwayat Obrolan' : 'Chat History'}
              </Text>
              <FarmHeaderButton icon="close" label={isIndonesian ? 'Tutup' : 'Close'} onPress={() => setThreadsModalOpen(false)} />
            </View>
            <View style={styles.threadSheetMeta}>
              <Text style={styles.syncBadgeText}>
                {syncState === 'synced'
                  ? (isIndonesian ? 'Tersinkron lintas perangkat' : 'Synced across devices')
                  : (isIndonesian ? 'Tersimpan di perangkat ini' : 'Saved on this device')}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={isIndonesian ? 'Obrolan baru' : 'New chat'}
                style={styles.newChatPill}
                onPress={handleNewChat}
              >
                <Ionicons name="add" size={15} color={farmSurfaceColors.onPrimary} />
                <Text style={styles.newChatPillText}>{isIndonesian ? 'Baru' : 'New chat'}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.contextOptions} keyboardShouldPersistTaps="handled">
              {threads.length === 0 ? (
                <Text style={styles.emptyThreadsText}>
                  {isIndonesian ? 'Belum ada percakapan tersimpan.' : 'No saved chats yet.'}
                </Text>
              ) : threads.map(thread => {
                const isActive = thread.id === activeThreadId;
                return (
                  <View key={thread.id} style={[styles.threadRow, isActive && styles.selectedContext]}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.threadSelectBtn}
                      onPress={() => handleSelectThread(thread)}
                    >
                      <Text style={styles.threadTitleText} numberOfLines={1}>{thread.title}</Text>
                      <Text style={styles.threadMetaText} numberOfLines={1}>
                        {thread.pondName || thread.cycleName || allLabel} · {new Date(thread.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isIndonesian ? 'Hapus obrolan' : 'Delete chat'}
                      style={styles.threadDeleteBtn}
                      onPress={() => handleDeleteThread(thread.id)}
                    >
                      <Ionicons name="trash-outline" size={17} color={farmSurfaceColors.mutedText} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}</FarmModal>

      <OrsonMorningRoundsModal
        visible={roundsModalOpen}
        summary={morningRounds}
        checkedIds={new Set(checkedRoundPonds)}
        language={currentLanguage}
        onToggleChecked={toggleRoundChecked}
        onInspectPond={(item: MorningRoundItem) => {
          setSelectedPondId(item.pondId);
          setSelectedCycleId(undefined);
          setRoundsModalOpen(false);
          void handleSend(item.inspectPrompt);
        }}
        onLogMorning={(item: MorningRoundItem) => {
          setSelectedPondId(item.pondId);
          setSelectedCycleId(undefined);
          setRoundsModalOpen(false);
          setMorningEntryError('');
          setMorningEntryTarget({
            pondId: item.pondId,
            pondName: item.pondName,
            dateKey: morningRounds.dateKey,
          });
          followReply.current = true;
        }}
        onClose={() => setRoundsModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fullContainer: { flex: 1, backgroundColor: farmSurfaceColors.card },
  topSafeArea: { zIndex: 2 },
  permissionState: { flex: 1, padding: 20 },
  permissionText: { marginTop: 32, color: farmSurfaceColors.text, fontSize: 16, lineHeight: 24 },
  header: { minHeight: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 2 },
  headerTitle: { flex: 1, color: farmSurfaceColors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  headerActionButton: { width: 34, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerDot: { position: 'absolute', top: -2, right: -3, width: 7, height: 7, borderRadius: 4 },
  photoPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: farmSurfaceColors.ice },
  photoPillText: { color: farmSurfaceColors.primary, fontSize: 11, fontWeight: '600' },
  photoNoticeText: { color: farmSurfaceColors.mutedText, fontSize: 11, lineHeight: 16 },
  photoPreviewBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: '#c8dfee', backgroundColor: farmSurfaceColors.ice },
  photoThumb: { width: 44, height: 44, borderRadius: 8 },
  photoPreviewInfo: { flex: 1, gap: 4 },
  photoPreviewTitle: { color: farmSurfaceColors.text, fontSize: 12, fontWeight: '700' },
  photoCatRow: { gap: 5 },
  photoCatChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: farmSurfaceColors.card, borderWidth: 1, borderColor: '#c8dfee' },
  photoCatChipActive: { backgroundColor: farmSurfaceColors.primary, borderColor: farmSurfaceColors.primary },
  photoCatText: { color: farmSurfaceColors.primary, fontSize: 11, fontWeight: '600' },
  photoCatTextActive: { color: farmSurfaceColors.onPrimary },
  photoRemoveBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  optionsButton: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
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
  messageFooter: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  timestamp: { color: farmSurfaceColors.mutedText, fontSize: 11 },
  inputContainer: { paddingHorizontal: 12, backgroundColor: farmSurfaceColors.card, zIndex: 1 },
  composer: { padding: 5, gap: 2, borderWidth: 1, borderColor: farmSurfaceColors.border, borderRadius: 20, backgroundColor: farmSurfaceColors.inset },
  textInput: { minHeight: 38, maxHeight: 110, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 2, color: farmSurfaceColors.text, fontSize: 15, lineHeight: 20, textAlignVertical: 'top' },
  scope: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  scopeButton: { flexShrink: 1, minWidth: 0, minHeight: 30, paddingHorizontal: 8, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  scopeText: { flexShrink: 1, color: farmSurfaceColors.text, fontSize: 12, fontWeight: '600' },
  scopeStatus: { paddingHorizontal: 10, paddingBottom: 4, color: farmSurfaceColors.warningText, fontSize: 12 },
  sendButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: farmSurfaceColors.primary, justifyContent: 'center', alignItems: 'center' },
  stopButton: { backgroundColor: farmSurfaceColors.danger },
  disabled: { opacity: 0.48 },
  menuOverlay: { ...StyleSheet.absoluteFill, zIndex: 4 },
  menuPanel: { position: 'absolute', maxWidth: '86%', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card, shadowColor: farmSurfaceColors.primary, shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  menuAction: { minHeight: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  resetText: { flexShrink: 1, color: farmSurfaceColors.danger, fontSize: 14, fontWeight: '600' },
  contextOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  contextPanel: { width: '100%', maxWidth: 420, maxHeight: '80%', padding: 12, gap: 8, borderRadius: 20, borderWidth: 1, borderColor: farmSurfaceColors.border, backgroundColor: farmSurfaceColors.card },
  contextHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: 44 },
  contextGroupLabel: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, color: farmSurfaceColors.mutedText, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  contextOptions: { flexGrow: 0 },
  contextOption: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderRadius: 10 },
  contextOptionText: { flex: 1, color: farmSurfaceColors.text, fontSize: 15 },
  selectedContext: { backgroundColor: farmSurfaceColors.selected },
  threadSheetMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  syncBadgeText: { color: farmSurfaceColors.mutedText, fontSize: 12, fontWeight: '500' },
  newChatPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: farmSurfaceColors.primary },
  newChatPillText: { color: farmSurfaceColors.onPrimary, fontSize: 12, fontWeight: '600' },
  emptyThreadsText: { padding: 24, textAlign: 'center', color: farmSurfaceColors.mutedText, fontSize: 13 },
  threadRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, paddingLeft: 10, paddingRight: 4, minHeight: 52 },
  threadSelectBtn: { flex: 1, paddingVertical: 8, gap: 2 },
  threadTitleText: { color: farmSurfaceColors.text, fontSize: 14, fontWeight: '600' },
  threadMetaText: { color: farmSurfaceColors.mutedText, fontSize: 12 },
  threadDeleteBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
});
