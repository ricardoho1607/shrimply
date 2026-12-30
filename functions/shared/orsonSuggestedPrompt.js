const MARKER_PREFIX = "[[ORSON_NEXT:";
const MARKER_REGEX = /\s*\[\[ORSON_NEXT:\s*([^\]]*?)\s*\]\]\s*$/i;
const PARTIAL_MARKER_AT_END_REGEX = /\s*\[\[ORSON_NEXT:[^\]]*$/i;

const ORSON_SUGGESTED_PROMPT_INSTRUCTION =
  "\nOPTIONAL NEXT-QUESTION SUGGESTION: At the very end of your reply, ONLY if there is one genuinely useful, specific follow-up question the user has NOT already asked, append a single final line in this exact format: [[ORSON_NEXT: short question in the user's language]]. Keep it under 90 characters, never use an em dash, and never repeat an earlier user question. Omit this line completely after greetings, simple definitions, data-entry drafts, or complete answers with no clear next check.";

const normalizeForCompare = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const isDuplicatePrompt = (candidate, priorUserMessages = []) => {
  const normCandidate = normalizeForCompare(candidate);
  if (!normCandidate) return true;
  for (const prev of priorUserMessages) {
    const normPrev = normalizeForCompare(prev);
    if (!normPrev) continue;
    if (normPrev === normCandidate) return true;
    if (normCandidate.length >= 16 && (normPrev.includes(normCandidate) || normCandidate.includes(normPrev))) {
      return true;
    }
  }
  return false;
};

const sanitizeSuggestedPrompt = (raw) => {
  const singleLine = String(raw || "")
    .replace(/\r?\n/g, " ")
    .replace(/\u2014/g, ", ")
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (singleLine.length < 6 || singleLine.length > 120) return "";
  return singleLine;
};

const extractOrsonSuggestedPrompt = (rawText, options = {}) => {
  const source = String(rawText || "");
  const match = source.match(MARKER_REGEX);
  if (!match) {
    // Also strip any truncated marker at the end if generation cut off right inside the tag.
    const cleaned = source.replace(PARTIAL_MARKER_AT_END_REGEX, "").trimEnd();
    return { text: cleaned, suggestedPrompt: "" };
  }
  const cleanedText = source.slice(0, match.index).trimEnd();
  if (options.hasOperations) {
    return { text: cleanedText, suggestedPrompt: "" };
  }
  const candidate = sanitizeSuggestedPrompt(match[1]);
  if (!candidate || isDuplicatePrompt(candidate, options.priorUserMessages)) {
    return { text: cleanedText, suggestedPrompt: "" };
  }
  return { text: cleanedText, suggestedPrompt: candidate };
};

/**
 * Finds the shortest suffix of `buffer` that could still grow into `[[ORSON_NEXT:`
 * (including leading whitespace/newlines right before `[[ORSON_NEXT:`).
 */
const findHoldbackIndex = (buffer) => {
  const upper = buffer.toUpperCase();
  const fullIndex = upper.indexOf(MARKER_PREFIX);
  if (fullIndex !== -1) {
    // Include immediately preceding whitespace/newlines so we don't emit trailing blank lines before the hidden tag.
    let start = fullIndex;
    while (start > 0 && /[\s]/.test(buffer[start - 1])) start -= 1;
    return { start, matchedMarker: true };
  }
  // Check if the tail ends with whitespace + a non-empty prefix of MARKER_PREFIX.
  const maxPrefixLen = Math.min(MARKER_PREFIX.length - 1, upper.length);
  for (let len = maxPrefixLen; len >= 1; len -= 1) {
    if (upper.endsWith(MARKER_PREFIX.slice(0, len))) {
      let start = upper.length - len;
      while (start > 0 && /[\s]/.test(buffer[start - 1])) start -= 1;
      return { start, matchedMarker: false };
    }
  }
  // Normal paragraphs end with newlines, so only hold trailing whitespace when followed by a `[` prefix.
  return { start: buffer.length, matchedMarker: false };
};

const createOrsonSuggestionStreamFilter = (emitDelta) => {
  let pending = "";
  let swallowing = false;

  const push = async (delta) => {
    if (!delta || swallowing) return;
    pending += String(delta);
    const { start, matchedMarker } = findHoldbackIndex(pending);
    if (matchedMarker) {
      const safePart = pending.slice(0, start);
      pending = "";
      swallowing = true;
      if (safePart) await emitDelta(safePart);
      return;
    }
    if (start > 0) {
      const safePart = pending.slice(0, start);
      pending = pending.slice(start);
      await emitDelta(safePart);
    }
  };

  const flush = async () => {
    if (swallowing || !pending) {
      pending = "";
      return;
    }
    const cleaned = pending.replace(PARTIAL_MARKER_AT_END_REGEX, "");
    pending = "";
    if (cleaned) await emitDelta(cleaned);
  };

  return { push, flush };
};

module.exports = {
  ORSON_SUGGESTED_PROMPT_INSTRUCTION,
  createOrsonSuggestionStreamFilter,
  extractOrsonSuggestedPrompt,
  isDuplicatePrompt,
};
