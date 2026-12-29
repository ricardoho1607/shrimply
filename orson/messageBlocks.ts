import { parseOrsonTrend, type OrsonTrend } from './trend';

export interface OrsonSourceItem {
  title: string;
  url: string;
  host: string;
}

export type OrsonMessageBlock = { type: 'text' | 'heading' | 'quote'; text: string }
  | { type: 'list'; ordered: boolean; start: number; items: string[] }
  | { type: 'trends'; items: OrsonTrend[] }
  | { type: 'sources'; items: OrsonSourceItem[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

const LIST_ITEM = /^\s*(?:([-*+])|(\d{1,6})[.)])\s+(\S.*)$/;
const SOURCES_HEADING = /^\s*(?:#{1,6}\s+)?(?:\*{1,2})?(sources|sumber|references)(?:\*{1,2})?\s*:?\s*$/i;
const MARKDOWN_LINK = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\s*$/;
const LABELED_URL = /^(.*?):\s*(https?:\/\/\S+)\s*$/;
const BARE_URL = /^(https?:\/\/\S+)\s*$/;

const extractSourceHost = (rawUrl: string): string => {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./i, '');
    if (/vertexaisearch\.cloud\.google\.com/i.test(host)) return '';
    return host;
  } catch {
    return '';
  }
};

const isShrimplySource = (item: Pick<OrsonSourceItem, 'title' | 'url' | 'host'>): boolean => {
  const host = item.host.toLowerCase();
  if (host === 'shrimplytech.com' || host.endsWith('.shrimplytech.com')) return true;
  if (/(?:^|\/\/|\.)shrimplytech\.com(?:\/|$)/i.test(item.url)) return true;
  if (/\bshrimplytech\.com\b/i.test(item.title)) return true;
  return false;
};

const prioritizeOrsonSources = (items: OrsonSourceItem[]): OrsonSourceItem[] => {
  const shrimply = items.filter(isShrimplySource);
  const others = items.filter((item) => !isShrimplySource(item));
  if (shrimply.length > 0) {
    return [...shrimply.slice(0, 1), ...others.slice(0, 2)];
  }
  return others.slice(0, 3);
};

const parseSourceLine = (line: string): OrsonSourceItem | null => {
  const item = line.match(LIST_ITEM);
  const content = (item ? item[3] : line).trim();
  if (!content) return null;

  const md = content.match(MARKDOWN_LINK);
  if (md) {
    const url = md[2].replace(/[.,;]+$/, '');
    const host = extractSourceHost(url);
    return { title: md[1].trim() || host || 'Source', url, host };
  }

  const labeled = content.match(LABELED_URL);
  if (labeled) {
    const url = labeled[2].replace(/[.,;]+$/, '');
    const host = extractSourceHost(url);
    const title = labeled[1].trim().replace(/^\*+|\*+$/g, '').trim() || host || 'Source';
    return { title, url, host };
  }

  const bare = content.match(BARE_URL);
  if (bare) {
    const url = bare[1].replace(/[.,;]+$/, '');
    const host = extractSourceHost(url);
    return { title: host || 'Source', url, host };
  }

  return null;
};

const cells = (line: string): string[] => {
  const source = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const result: string[] = [];
  let cell = '';
  for (let index = 0; index < source.length; index++) {
    if (source[index] === '\\' && source[index+1] === '|') { cell += '|'; index++; }
    else if (source[index] === '|') { result.push(cell.trim()); cell = ''; }
    else cell += source[index];
  }
  result.push(cell.trim());
  return result;
};

const INTERNAL_SOURCE_MAP: Record<string, OrsonSourceItem | null> = {
  'shrimply-vannamei-water-quality-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources/vannamei-water-quality-parameters',
    host: 'shrimplytech.com',
  },
  'shrimply-vannamei-cross-parameter-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources/water-quality-trends',
    host: 'shrimplytech.com',
  },
  'shrimply-vannamei-feed-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources/shrimp-feed-index-calculation',
    host: 'shrimplytech.com',
  },
  'shrimply-vannamei-growth-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources/slow-shrimp-growth-adg-troubleshooting',
    host: 'shrimplytech.com',
  },
  'shrimply-vannamei-lab-plankton-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources/shrimp-pond-water-colour-algae',
    host: 'shrimplytech.com',
  },
  'shrimply-vannamei-additives-v1': {
    title: 'shrimplytech.com',
    url: 'https://www.shrimplytech.com/resources',
    host: 'shrimplytech.com',
  },
  'fao-shrimp-feed-management': {
    title: 'fao.org',
    url: 'https://www.fao.org/fishery/docs/CDrom/T583/root/18.pdf',
    host: 'fao.org',
  },
  'fao-shrimp-culture': {
    title: 'fao.org',
    url: 'https://www.fao.org/4/ac418e/AC418E03.htm',
    host: 'fao.org',
  },
  'fao-shrimp-health': {
    title: 'fao.org',
    url: 'https://www.fao.org/fishery/docs/CDrom/aquaculture/a0845t/volume2/docrep/field/377193.htm',
    host: 'fao.org',
  },
  'shrimply-diagnostic-calculations': null,
  'fao-srac-anchor': null,
};

const INTERNAL_CITATION_BRACKET = /\s*\[([a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)*)\]/gi;

const stripInternalCitations = (rawText: string): { cleanedText: string; inlineSources: OrsonSourceItem[] } => {
  const inlineSources: OrsonSourceItem[] = [];
  const seenUrls = new Set<string>();
  const cleanedText = rawText.replace(INTERNAL_CITATION_BRACKET, (fullMatch, inner: string) => {
    const tokens = inner.split(',').map((token) => token.trim().toLowerCase()).filter(Boolean);
    const hasInternalId = tokens.some((token) =>
      Object.prototype.hasOwnProperty.call(INTERNAL_SOURCE_MAP, token)
      || /^shrimply-[a-z0-9-]+$/i.test(token)
      || /^fao-[a-z0-9-]+$/i.test(token),
    );
    if (!hasInternalId) return fullMatch;
    for (const token of tokens) {
      const mapped = INTERNAL_SOURCE_MAP[token];
      if (mapped && !seenUrls.has(mapped.url)) {
        seenUrls.add(mapped.url);
        inlineSources.push(mapped);
      }
    }
    return '';
  });
  return { cleanedText, inlineSources };
};

// Parse tables as data only. Every cell is rendered as text, never HTML.
// Partial or malformed tables remain readable text while streaming.
export const parseOrsonMessageBlocks = (text: string, { showTrends = true } = {}): OrsonMessageBlock[] => {
  const { cleanedText, inlineSources } = stripInternalCitations(text);
  const lines = cleanedText.split('\n'), blocks: OrsonMessageBlock[] = [];
  let pending: string[] = [], fence = '';
  const flush = () => { if (pending.length) { blocks.push({type:'text',text:pending.join('\n')}); pending=[]; } };
  for (let index = 0; index < lines.length; index++) {
    const marker = lines[index].match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      if (!fence && marker) fence = marker;
      else if (marker?.startsWith(fence) && lines[index].trim() === marker) fence = '';
      pending.push(lines[index]);
      continue;
    }
    const headers = cells(lines[index]);
    const divider = index+1 < lines.length ? cells(lines[index+1]) : [];
    if (headers.length >= 2 && divider.length === headers.length
      && divider.every(cell => /^:?-{3,}:?$/.test(cell))) {
      const rows: string[][] = [];
      let cursor = index+2;
      while (cursor < lines.length && lines[cursor].includes('|') && cells(lines[cursor]).length === headers.length) {
        rows.push(cells(lines[cursor++]));
      }
      if (rows.length) {
        flush(); blocks.push({type:'table',headers,rows}); index=cursor-1; continue;
      }
    }
    if (SOURCES_HEADING.test(lines[index])) {
      const items: OrsonSourceItem[] = [];
      const seenUrls = new Set<string>();
      let cursor = index + 1;
      while (cursor < lines.length && !lines[cursor].trim()) cursor++;
      while (cursor < lines.length) {
        const parsed = parseSourceLine(lines[cursor]);
        if (!parsed) break;
        if (!seenUrls.has(parsed.url)) {
          seenUrls.add(parsed.url);
          items.push(parsed);
        }
        cursor++;
      }
      if (items.length > 0) {
        flush();
        blocks.push({ type: 'sources', items: prioritizeOrsonSources(items) });
        index = cursor - 1;
        continue;
      }
    }
    const heading = lines[index].match(/^\s*#{1,6}\s+(\S.*)$/);
    const quote = lines[index].match(/^\s*>\s+(\S.*)$/);
    if (heading || quote) {
      flush();
      blocks.push({ type: heading ? 'heading' : 'quote', text: (heading ?? quote)![1] });
      continue;
    }
    const firstItem = lines[index].match(LIST_ITEM);
    const trend = showTrends && !firstItem?.[2] ? parseOrsonTrend(firstItem?.[3] ?? lines[index]) : null;
    if (trend) {
      flush();
      const previous = blocks[blocks.length - 1];
      if (previous?.type === 'trends') previous.items.push(trend);
      else blocks.push({ type: 'trends', items: [trend] });
      continue;
    }
    if (firstItem) {
      flush();
      const ordered = Boolean(firstItem[2]);
      const items = [firstItem[3]];
      for (let cursor = index + 1; cursor < lines.length; cursor++) {
        const item = lines[cursor].match(LIST_ITEM);
        if (!item || Boolean(item[2]) !== ordered) break;
        if (showTrends && !ordered && parseOrsonTrend(item[3])) break;
        items.push(item[3]);
        index = cursor;
      }
      blocks.push({ type: 'list', ordered, start: Number(firstItem[2] ?? 1), items });
      continue;
    }
    pending.push(lines[index]);
  }
  flush();
  const filtered = blocks.filter(block => block.type !== 'text' || block.text.trim());
  if (inlineSources.length > 0) {
    const existingSourcesIndex = filtered.findIndex((block) => block.type === 'sources');
    if (existingSourcesIndex >= 0) {
      const existing = filtered[existingSourcesIndex];
      if (existing.type === 'sources') {
        const merged: OrsonSourceItem[] = [];
        const seen = new Set<string>();
        for (const item of [...inlineSources, ...existing.items]) {
          if (!seen.has(item.url)) {
            seen.add(item.url);
            merged.push(item);
          }
        }
        filtered[existingSourcesIndex] = { type: 'sources', items: prioritizeOrsonSources(merged) };
      }
    } else {
      filtered.push({ type: 'sources', items: prioritizeOrsonSources(inlineSources) });
    }
  }
  return filtered;
};
