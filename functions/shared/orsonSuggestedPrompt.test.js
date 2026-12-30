const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createOrsonSuggestionStreamFilter,
  extractOrsonSuggestedPrompt,
} = require("./orsonSuggestedPrompt");

test("extractOrsonSuggestedPrompt leaves normal replies untouched with empty suggestion", () => {
  const res = extractOrsonSuggestedPrompt("Morning DO in SIM-A1 is 5.0 mg/L.");
  assert.equal(res.text, "Morning DO in SIM-A1 is 5.0 mg/L.");
  assert.equal(res.suggestedPrompt, "");
});

test("extractOrsonSuggestedPrompt extracts marker, strips tag, and filters duplicates and drafts", () => {
  const raw = "Morning DO dropped to 3.8 mg/L after heavy rain.\n\n[[ORSON_NEXT: Check SIM-B1 aerator runtime tonight?]]";
  const ok = extractOrsonSuggestedPrompt(raw, {
    hasOperations: false,
    priorUserMessages: ["How is SIM-B1 DO today?"],
  });
  assert.equal(ok.text, "Morning DO dropped to 3.8 mg/L after heavy rain.");
  assert.equal(ok.suggestedPrompt, "Check SIM-B1 aerator runtime tonight?");

  // Duplicate of earlier user question -> empty
  const dup = extractOrsonSuggestedPrompt(raw, {
    hasOperations: false,
    priorUserMessages: ["Check SIM-B1 aerator runtime tonight"],
  });
  assert.equal(dup.suggestedPrompt, "");

  // Data-entry draft -> empty
  const draft = extractOrsonSuggestedPrompt(raw, { hasOperations: true });
  assert.equal(draft.suggestedPrompt, "");
});

test("stream filter suppresses [[ORSON_NEXT:...]] split across arbitrary chunks without leaking brackets", async () => {
  const emitted = [];
  const filter = createOrsonSuggestionStreamFilter(async (delta) => {
    emitted.push(delta);
  });

  const chunks = [
    "Pond SIM-A1 looks stable [1].",
    "\n\n[",
    "[ORSON_",
    "NEXT: Compare ",
    "SIM-A1 and SIM-B1 FCR?]]",
  ];
  for (const chunk of chunks) {
    await filter.push(chunk);
  }
  await filter.flush();

  assert.equal(emitted.join(""), "Pond SIM-A1 looks stable [1].");
});

test("stream filter flushes normal trailing bracket text when it is not a suggestion tag", async () => {
  const emitted = [];
  const filter = createOrsonSuggestionStreamFilter(async (delta) => {
    emitted.push(delta);
  });

  await filter.push("Check reading [");
  await filter.push("2]");
  await filter.flush();

  assert.equal(emitted.join(""), "Check reading [2]");
});
