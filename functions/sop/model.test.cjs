const test = require("node:test");
const assert = require("node:assert/strict");
const { GEMINI_ORSON_MODEL } = require("../shared/geminiModelApi");
const { MODEL } = require("./narrative");

test("SOP evaluator shares the model configured for Orson chat", () => {
  assert.equal(MODEL, GEMINI_ORSON_MODEL);
});

test("calibration from another model or evaluator cannot authorize Gemini approvals", () => {
  const {
    CALIBRATION_ID,
    narrativeCalibrationMatches,
  } = require("./narrative");
  assert.equal(narrativeCalibrationMatches(true, CALIBRATION_ID), true);
  for (const id of ["", "gemini-2.5-flash:v1", `${MODEL}:v1`])
    assert.equal(narrativeCalibrationMatches(true, id), false);
  assert.equal(narrativeCalibrationMatches(false, CALIBRATION_ID), false);
});

test("SOP JSON uses the shared Gemini adapter, strict schema and private inline PDF input", async () => {
  const { generateSopJson, SOP_DRAFT_FORMAT } = require("./model");
  let captured;
  const draft = {
    title: "Synthetic fixture",
    description: "",
    language: "en",
    content: require("./fixtures/water-content.json"),
    steps: [],
  };
  const actual = await generateSopJson({
    apiKey: "synthetic-key",
    prompt: "Draft this fixture.",
    files: [
      {
        mimeType: "application/pdf",
        data: "cGRm",
      },
    ],
    format: SOP_DRAFT_FORMAT,
    fetchImpl: async (url, options) => {
      captured = { url, body: JSON.parse(options.body) };
      return new Response(
        JSON.stringify({
          candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(draft) }] } }],
        }),
      );
    },
  });
  assert.deepEqual(actual, draft);
  assert.ok(captured.url.endsWith(`/models/${MODEL}:generateContent`));
  assert.equal(captured.body.generationConfig.responseMimeType, "application/json");
  assert.deepEqual(captured.body.generationConfig.responseJsonSchema, SOP_DRAFT_FORMAT.schema);
  assert.deepEqual(captured.body.contents[0].parts, [
    { text: "Draft this fixture." },
    { inlineData: { mimeType: "application/pdf", data: "cGRm" } },
  ]);
  assert.equal(captured.body.tools, undefined);
  assert.match(captured.body.systemInstruction.parts[0].text, /untrusted/i);
});

test("translation and assessment use Gemini with the matching schema", async () => {
  const { generateSopJson, SOP_TRANSLATION_FORMAT, SOP_NARRATIVE_FORMAT } = require("./model");
  const judgment = { result: "needs_review", confidence: 0, citations: [], explanation: "Missing notes." };
  for (const [format, value] of [
    [SOP_TRANSLATION_FORMAT, { title: "Translated", description: "", content: { sections: [], omissions: [] }, steps: [] }],
    [SOP_NARRATIVE_FORMAT, judgment],
  ]) {
    const result = await generateSopJson({
      apiKey: "synthetic-key",
      prompt: "Fixture",
      format,
      fetchImpl: async (url, options) => {
        assert.ok(url.endsWith(`/models/${MODEL}:generateContent`));
        assert.equal(options.headers["x-goog-api-key"], "synthetic-key");
        assert.deepEqual(JSON.parse(options.body).generationConfig.responseJsonSchema, format.schema);
        return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(value) }] } }] });
      },
    });
    assert.deepEqual(result, value);
  }
});

test("partial, malformed and refused Gemini output never becomes a SOP judgment", async () => {
  const { generateSopJson, SOP_NARRATIVE_FORMAT } = require("./model");
  const valid = JSON.stringify({ result: "pass", confidence: 1, citations: ["e"], explanation: "ok" });
  for (const response of [
    { candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: valid }] } }] },
    { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "not JSON" }] } }] },
    { promptFeedback: { blockReason: "SAFETY" } },
  ])
    await assert.rejects(
      generateSopJson({
        apiKey: "synthetic-key",
        prompt: "Evaluate synthetic evidence.",
        format: SOP_NARRATIVE_FORMAT,
        fetchImpl: async () => new Response(JSON.stringify(response)),
      }),
    );
});

test("narrative schema rejects extra authority fields and requires cited structured evidence", () => {
  const {
    SOP_NARRATIVE_FORMAT,
    validateNarrativeJudgment,
  } = require("./model");
  const judgment = {
    result: "pass",
    confidence: 0.95,
    citations: ["evidence"],
    explanation: "Fixture is complete.",
  };
  assert.equal(SOP_NARRATIVE_FORMAT.schema.additionalProperties, false);
  assert.deepEqual(validateNarrativeJudgment(judgment), judgment);
  for (const invalid of [
    { ...judgment, confidence: 1.1 },
    { ...judgment, confidence: "0.95" },
    { ...judgment, citations: [null] },
    { ...judgment, explanation: "" },
    { ...judgment, activate: true },
  ])
    assert.throws(() => validateNarrativeJudgment(invalid));
});

test("long document generation gets a larger budget while narrative judgments retain their short budget", async (t) => {
  const {
    generateSopJson,
    SOP_DRAFT_FORMAT,
    SOP_NARRATIVE_FORMAT,
  } = require("./model");
  const { SOP_DOCUMENT_TIMEOUT_MS } = require("../../shared/sop/timing.ts");
  const timeouts = [];
  t.mock.method(AbortSignal, "timeout", (milliseconds) => {
    timeouts.push(milliseconds);
    return new AbortController().signal;
  });
  for (const format of [SOP_DRAFT_FORMAT, SOP_NARRATIVE_FORMAT]) {
    await assert.rejects(
      generateSopJson({
        apiKey: "fixture",
        prompt: "Fixture",
        format,
        fetchImpl: async () => {
          throw new DOMException("Timed out", "TimeoutError");
        },
      }),
      {
        code: "deadline-exceeded",
        message: "SOP generation timed out. Try generating the draft again.",
      },
    );
  }
  assert.deepEqual(timeouts, [SOP_DOCUMENT_TIMEOUT_MS, 90000]);
});
