import { parseOrsonTrend, type OrsonTrend } from './trend';

export type OrsonMessageBlock = { type: 'text' | 'heading' | 'quote'; text: string }
  | { type: 'list'; ordered: boolean; start: number; items: string[] }
  | { type: 'trends'; items: OrsonTrend[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

const LIST_ITEM = /^\s*(?:([-*+])|(\d{1,6})[.)])\s+(\S.*)$/;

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

// Parse tables as data only. Every cell is rendered as text, never HTML.
// Partial or malformed tables remain readable text while streaming.
export const parseOrsonMessageBlocks = (text: string, { showTrends = true } = {}): OrsonMessageBlock[] => {
  const lines = text.split('\n'), blocks: OrsonMessageBlock[] = [];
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
  return blocks.filter(block => block.type !== 'text' || block.text.trim());
};
