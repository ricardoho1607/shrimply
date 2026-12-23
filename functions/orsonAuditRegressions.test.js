"use strict";

process.env.NODE_ENV = "test";

const test = require("node:test");
const assert = require("node:assert/strict");
const { __test: orsonTest } = require("./orson");
const { loadDosingContext } = require("./shared/orsonDosingContext");
const { generateGroundedOrsonResponse } = require("./shared/orsonAnswerGrounding");

test("enterprise technician scope blocks mortality context for unassigned block ponds", async () => {
  const docs = new Map([
    ["companies/farm-1/ponds/pond-a", { pondName: "Pond A", blockId: "block-a" }],
    ["companies/farm-1/ponds/pond-b", { pondName: "Pond B", blockId: "block-b" }],
  ]);
  const makeDb = () => ({
    collection: (col) => ({
      doc: (companyId) => ({
        collection: (sub) => ({
          doc: (id) => ({
            get: async () => {
              const key = `${col}/${companyId}/${sub}/${id}`;
              return docs.has(key)
                ? { exists: true, id, data: () => docs.get(key) }
                : { exists: false, id, data: () => undefined };
            },
            collection: () => ({
              orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
            }),
          }),
          get: async () => ({ docs: [] }),
          orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
        }),
      }),
    }),
  });

  const scope = { scoped: true, blockIds: new Set(["block-a"]), pondIds: new Set(["pond-a"]) };
  await assert.rejects(
    orsonTest.loadOrsonMortalityContext(makeDb(), { timeZone: "Asia/Jakarta" }, "farm-1", "pond-b", "2026-12-20", scope),
    (err) => err?.code === "permission-denied",
  );

  const allowed = await orsonTest.loadOrsonMortalityContext(
    makeDb(),
    { timeZone: "Asia/Jakarta" },
    "farm-1",
    "pond-a",
    "2026-12-20",
    scope,
  );
  assert.equal(allowed.pondId, "pond-a");
});

test("normalizeOrsonProductDocuments filters recent_usage to assigned ponds for enterprise technicians", () => {
  const docs = [
    {
      id: "add-1",
      data: () => ({
        additiveName: "Dolomite Lime",
        usageHistory: [
          { date: "2026-12-20", pondId: "pond-a", pondName: "Pond A", quantity: 5, notes: "Block A" },
          { date: "2026-12-21", pondId: "pond-b", pondName: "Pond B", quantity: 10, notes: "Secret Block B" },
        ],
      }),
    },
  ];
  const products = orsonTest.normalizeOrsonProductDocuments(docs, "lime usage", new Set(["pond-a"]));
  assert.equal(products.length, 1);
  assert.deepEqual(
    products[0].recent_usage.map((row) => row.pond_id),
    ["pond-a"],
  );
});

test("loadDosingContext returns null for ponds outside enterprise technician assigned blocks", async () => {
  const db = {
    collection: () => ({
      doc: () => ({
        collection: (sub) => ({
          doc: (id) => ({
            get: async () => {
              if (sub === "ponds" && id === "pond-b") {
                return { exists: true, id, data: () => ({ pondName: "Pond B", blockId: "block-b", pondArea: 1000 }) };
              }
              return { exists: false, id, data: () => undefined };
            },
            collection: () => ({
              orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
            }),
          }),
        }),
      }),
    }),
  };

  const result = await loadDosingContext({
    db,
    companyId: "farm-1",
    pondId: "pond-b",
    analyte: "calcium",
    today: "2026-12-24",
    allowedBlockIds: new Set(["block-a"]),
  });
  assert.equal(result, null);
});

test("pre-stream safety filter suppresses unsafe chemical dosing and ammonia sentences before emitting chunks", async () => {
  const emittedDose = [];
  await generateGroundedOrsonResponse({
    prompt: "USER QUESTION:\nHow much lime should I add?",
    mode: "standard",
    questionRoute: "inventory_product",
    onTextDelta: async (chunk) => { emittedDose.push(chunk); },
    generate: async ({ onTextDelta }) => {
      const text = "Apply 5 kg of lime immediately to Pond 1. Check alkalinity tomorrow.";
      await onTextDelta("Apply 5 kg of lime immediately to Pond 1. ");
      await onTextDelta("Check alkalinity tomorrow.");
      return { text, finishReason: "STOP" };
    },
  });
  assert.equal(emittedDose.join(""), "");

  const emittedNitrogen = [];
  await generateGroundedOrsonResponse({
    prompt: "USER QUESTION:\nWhat is safe ammonia?",
    mode: "standard",
    questionRoute: "aquaculture_knowledge",
    onTextDelta: async (chunk) => { emittedNitrogen.push(chunk); },
    generate: async ({ onTextDelta }) => {
      const text = "Keep NH3 below 0.5 mg/L for safe shrimp growth. Measure pH and temperature.";
      await onTextDelta("Keep NH3 below 0.5 mg/L for safe shrimp growth. ");
      await onTextDelta("Measure pH and temperature.");
      return { text, finishReason: "STOP" };
    },
  });
  assert.equal(emittedNitrogen.join(""), "");
});

test("extractRecentConversationForNewEntry preserves bounded recent conversation turns", () => {
  const turns = [
    { role: "user", text: "Turn 1: Add 10 bags of NewProbiotic at 50000 IDR today" },
    { role: "model", text: "Which category should I use for NewProbiotic?" },
  ];
  const prompt = `ORSON RECENT CONVERSATION:\n${JSON.stringify(turns)}\n\nUSER QUESTION:\nRecord it as Probiotic`;
  const extracted = orsonTest.extractRecentConversationForNewEntry(prompt);
  assert.match(extracted, /ORSON RECENT CONVERSATION:/);
  assert.match(extracted, /NewProbiotic at 50000 IDR/);
});
