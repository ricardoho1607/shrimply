export type OrsonFollowUpChip = {
  id: string;
  label: string;
  prompt: string;
  /** 'send' submits right away; 'draft' fills the composer so the user can type numbers. */
  mode: 'send' | 'draft';
};

export type OrsonDeepLinkInput = {
  pondId?: string;
  cycleId?: string;
  prompt?: string;
};

export type OrsonThreadMessageRecord = {
  id: string;
  type: 'user' | 'ai';
  message: string;
  timestamp: string;
  language?: string;
  retryPrompt?: string;
  operationIds?: string[];
  pondId?: string;
  pondName?: string;
  cycleId?: string;
  cycleName?: string;
  savedRecords?: string;
  suggestedPrompt?: string;
};

export type OrsonThreadRecord = {
  id: string;
  companyId: string;
  title: string;
  pondId?: string;
  pondName?: string;
  cycleId?: string;
  cycleName?: string;
  updatedAt: number;
  createdAt: number;
  messages: OrsonThreadMessageRecord[];
};

const MAX_THREADS = 25;
const MAX_MESSAGES_PER_THREAD = 60;
const MAX_MESSAGE_CHARS = 12000;

export const buildOrsonWebHref = ({ pondId, cycleId, prompt }: OrsonDeepLinkInput): string => {
  const params = new URLSearchParams();
  if (pondId) params.set('pondId', pondId);
  if (cycleId) params.set('cycleId', cycleId);
  if (prompt) params.set('prompt', prompt);
  const query = params.toString();
  return query ? `/dashboard/ai?${query}` : '/dashboard/ai';
};

export const buildOrsonMobileRoute = ({ pondId, cycleId, prompt }: OrsonDeepLinkInput): {
  pathname: '/AIChat';
  params: Record<string, string>;
} => {
  const params: Record<string, string> = {};
  if (pondId) params.pondId = pondId;
  if (cycleId) params.cycleId = cycleId;
  if (prompt) params.prompt = prompt;
  return { pathname: '/AIChat', params };
};

export const buildOrsonShareText = (
  message: string,
  options: {
    pondName?: string;
    cycleName?: string;
    language?: string;
    timestamp?: Date;
  } = {},
): string => {
  const isId = options.language === 'id';
  const scopeParts = [options.pondName, options.cycleName].filter(Boolean);
  const header = scopeParts.length
    ? `*Orson AI (Shrimply)* | ${scopeParts.join(' · ')}`
    : '*Orson AI (Shrimply)*';
  const cleaned = message
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const footer = options.timestamp && Number.isFinite(options.timestamp.getTime())
    ? `${isId ? 'Waktu' : 'Time'}: ${options.timestamp.toLocaleString(isId ? 'id-ID' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`
    : '';
  return [header, cleaned, footer].filter(Boolean).join('\n\n');
};

export const buildWhatsAppShareUrl = (text: string): string =>
  `https://wa.me/?text=${encodeURIComponent(text)}`;

export const buildOrsonFollowUpChips = (params: {
  message: string;
  pondName?: string;
  cycleName?: string;
  language?: string;
  hasOperations?: boolean;
}): OrsonFollowUpChip[] => {
  const isId = params.language === 'id';
  const text = (params.message || '').toLowerCase();
  const target = params.pondName
    ? (isId ? `Kolam ${params.pondName}` : `Pond ${params.pondName}`)
    : params.cycleName
      ? params.cycleName
      : (isId ? 'tambak ini' : 'the farm');

  const chips: OrsonFollowUpChip[] = [];

  if (params.hasOperations) {
    chips.push({
      id: 'check-impact',
      label: isId ? 'Cek ringkasan terbaru' : 'Check latest summary',
      prompt: isId
        ? `Setelah catatan ini tersimpan, apa yang perlu saya pantau di ${target}?`
        : `After these records are saved, what should I watch next for ${target}?`,
      mode: 'send',
    });
  }

  const mentionsWater = /\b(do|oxygen|oksigen|ph|ammonia|amonia|nitrite|nitrit|salinity|salinitas|alkalinity|alkalinitas|rain|hujan|transparency|kecerahan)\b/i.test(text);
  const mentionsFeed = /\b(feed|pakan|fcr|appetite|nafsu makan|anco|tray|inventory|stok|runway)\b/i.test(text);
  const mentionsHealth = /\b(mortality|mortalitas|kematian|vibrio|disease|penyakit|lab|plankton|white|wssv|ems|ehp|ahpnd)\b/i.test(text);

  if (mentionsWater) {
    chips.push(
      {
        id: 'water-trend',
        label: isId ? 'Tren air 7 hari' : '7-day water trend',
        prompt: isId
          ? `Bandingkan tren DO, pH, dan suhu ${target} selama 7 hari terakhir.`
          : `Compare DO, pH, and temperature trends for ${target} over the last 7 days.`,
        mode: 'send',
      },
      {
        id: 'log-water',
        label: isId ? 'Catat kualitas air' : 'Log water check',
        prompt: isId
          ? `Catat kualitas air ${target} hari ini: DO pagi ..., pH pagi ..., suhu ...`
          : `Log today's water quality for ${target}: morning DO ..., morning pH ..., temp ...`,
        mode: 'draft',
      },
    );
  } else if (mentionsFeed) {
    chips.push(
      {
        id: 'feed-runway',
        label: isId ? 'Cek stok pakan' : 'Check feed runway',
        prompt: isId
          ? 'Berapa hari stok pakan yang tersisa berdasarkan pemakaian terbaru?'
          : 'How many days of feed inventory remain based on recent usage?',
        mode: 'send',
      },
      {
        id: 'log-feed',
        label: isId ? 'Catat pakan hari ini' : "Log today's feed",
        prompt: isId
          ? `Catat total pakan ${target} hari ini ... kg`
          : `Log today's total feed for ${target}: ... kg`,
        mode: 'draft',
      },
    );
  } else if (mentionsHealth) {
    chips.push(
      {
        id: 'trace-14d',
        label: isId ? 'Lacak 14 hari terakhir' : 'Trace last 14 days',
        prompt: isId
          ? `Tinjau catatan kualitas air, pakan, dan mortalitas ${target} selama 14 hari terakhir.`
          : `Review water quality, feed, and mortality records for ${target} over the last 14 days.`,
        mode: 'send',
      },
      {
        id: 'check-lab',
        label: isId ? 'Cek hasil lab terbaru' : 'Check latest lab',
        prompt: isId
          ? `Tampilkan hasil lab terbaru untuk ${target} dan hal yang perlu diwaspadai.`
          : `Show the latest lab results for ${target} and flag anything to watch.`,
        mode: 'send',
      },
    );
  } else {
    chips.push(
      {
        id: 'next-check',
        label: isId ? 'Cek prioritas berikutnya' : 'What to check next',
        prompt: isId
          ? `Apa langkah pemeriksaan berikutnya yang paling penting untuk ${target}?`
          : `What are the top next checks for ${target} based on the latest records?`,
        mode: 'send',
      },
      {
        id: 'compare-cycle',
        label: isId ? 'Bandingkan 7 hari' : 'Compare last 7 days',
        prompt: isId
          ? `Bandingkan pakan dan kualitas air ${target} dalam 7 hari terakhir.`
          : `Compare feed and water readings for ${target} over the last 7 days.`,
        mode: 'send',
      },
    );
  }

  if (chips.length < 3) {
    chips.push({
      id: 'log-reading',
      label: isId ? 'Catat data kolam' : 'Log a reading',
      prompt: isId
        ? `Catat data ${target} hari ini: `
        : `Log today's reading for ${target}: `,
      mode: 'draft',
    });
  }

  return chips.slice(0, 3);
};

export const deriveOrsonThreadTitle = (
  messages: Array<{ type: 'user' | 'ai'; message: string }>,
  fallback = 'New chat',
): string => {
  const firstUser = messages.find((m) => m.type === 'user' && m.message.trim());
  if (!firstUser) return fallback;
  const compact = firstUser.message.replace(/\s+/g, ' ').trim();
  if (compact.length <= 54) return compact;
  return `${compact.slice(0, 51).trimEnd()}...`;
};

export const sanitizeThreadMessages = (
  messages: Array<{
    id: string;
    type: 'user' | 'ai';
    message: string;
    timestamp: Date | string;
    language?: string;
    retryPrompt?: string;
    operationIds?: string[];
    pondId?: string;
    pondName?: string;
    cycleId?: string;
    cycleName?: string;
    savedRecords?: string;
    suggestedPrompt?: string;
  }>,
): OrsonThreadMessageRecord[] =>
  messages
    .filter((m) => m && m.id !== 'welcome' && (m.type === 'user' || m.type === 'ai') && typeof m.id === 'string' && typeof m.message === 'string')
    .slice(-MAX_MESSAGES_PER_THREAD)
    .map((m) => {
      const iso = m.timestamp instanceof Date
        ? (Number.isFinite(m.timestamp.getTime()) ? m.timestamp.toISOString() : new Date().toISOString())
        : (typeof m.timestamp === 'string' && Number.isFinite(Date.parse(m.timestamp)) ? m.timestamp : new Date().toISOString());
      const out: OrsonThreadMessageRecord = {
        id: m.id,
        type: m.type,
        message: m.message.slice(0, MAX_MESSAGE_CHARS),
        timestamp: iso,
      };
      if (typeof m.language === 'string' && m.language) out.language = m.language;
      if (typeof m.retryPrompt === 'string' && m.retryPrompt) out.retryPrompt = m.retryPrompt.slice(0, 2000);
      if (Array.isArray(m.operationIds) && m.operationIds.length) {
        out.operationIds = m.operationIds.filter((id): id is string => typeof id === 'string').slice(-10);
      }
      if (typeof m.pondId === 'string' && m.pondId) out.pondId = m.pondId;
      if (typeof m.pondName === 'string' && m.pondName) out.pondName = m.pondName;
      if (typeof m.cycleId === 'string' && m.cycleId) out.cycleId = m.cycleId;
      if (typeof m.cycleName === 'string' && m.cycleName) out.cycleName = m.cycleName;
      if (typeof m.savedRecords === 'string' && m.savedRecords) out.savedRecords = m.savedRecords.slice(0, 2000);
      if (typeof m.suggestedPrompt === 'string' && m.suggestedPrompt.trim()) {
        out.suggestedPrompt = m.suggestedPrompt.trim().slice(0, 120);
      }
      return out;
    });

const normalizePromptText = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const resolveAiSuggestedPrompt = (
  messages: Array<{
    id: string;
    type: 'user' | 'ai';
    message: string;
    retryPrompt?: string;
    operationIds?: string[];
    suggestedPrompt?: string;
  }>,
  streamingReplyId: string | null | undefined,
): string => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.type !== 'ai') continue;
    if (streamingReplyId === msg.id || msg.retryPrompt || msg.operationIds?.length) return '';
    const candidate = (msg.suggestedPrompt || '').replace(/\r?\n/g, ' ').replace(/\u2014/g, ', ').trim();
    if (candidate.length < 6 || candidate.length > 120) return '';
    const normCandidate = normalizePromptText(candidate);
    if (!normCandidate) return '';
    for (const prior of messages) {
      if (prior.type !== 'user') continue;
      const normPrior = normalizePromptText(prior.message);
      if (!normPrior) continue;
      if (normPrior === normCandidate) return '';
      if (normCandidate.length >= 16 && (normPrior.includes(normCandidate) || normCandidate.includes(normPrior))) {
        return '';
      }
    }
    return candidate;
  }
  return '';
};

export const mergeOrsonThreads = (
  localThreads: OrsonThreadRecord[],
  remoteThreads: OrsonThreadRecord[],
): OrsonThreadRecord[] => {
  const byId = new Map<string, OrsonThreadRecord>();
  for (const thread of localThreads) {
    if (thread?.id) byId.set(thread.id, thread);
  }
  for (const remote of remoteThreads) {
    if (!remote?.id) continue;
    const existing = byId.get(remote.id);
    if (!existing || remote.updatedAt >= existing.updatedAt) {
      byId.set(remote.id, remote);
    }
  }
  return [...byId.values()]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_THREADS);
};

export const createOrsonThreadId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `t_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
};
