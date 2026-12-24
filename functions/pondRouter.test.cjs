"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { handlePondDocumentWritten, onlyOverwatchPondFieldsChanged } = require("./pondRouter");

const snap = (data) => ({
  exists: data !== null && data !== undefined,
  data: () => data,
});

const makeSpyHandlers = () => {
  const calls = [];
  const make = (name, impl) => async (event) => {
    calls.push(name);
    if (impl) return impl(event);
    return null;
  };
  return {
    calls,
    handlers: {
      handleWebPondChange: make("webEfficiency"),
      handlePondInboxChange: make("pondInbox"),
      handleRefreshConsultantPond: make("consultants"),
      handleOrsonProactiveConsultant: make("orsonProactive"),
      handleOrsonPondCycleLearning: make("orsonLearning"),
    },
  };
};

test("onlyOverwatchPondFieldsChanged short-circuits overwatch-only updates with zero sub-handler calls", async () => {
  const before = { pondName: "A1", samplings: [{ date: "2026-12-25", mbw: 10 }], updatedAt: 1 };
  const after = { ...before, latestPlanktonOverwatch: { level: "watch" }, updatedAt: 2 };
  assert.equal(onlyOverwatchPondFieldsChanged(before, after), true);
  assert.equal(onlyOverwatchPondFieldsChanged(before, { ...after, pondName: "A2" }), false);

  const { calls, handlers } = makeSpyHandlers();
  const result = await handlePondDocumentWritten(
    { params: { companyId: "farm", pondId: "p1" }, data: { before: snap(before), after: snap(after) } },
    handlers,
  );
  assert.deepEqual(result, { skipped: "overwatch-only" });
  assert.deepEqual(calls, []);
});

test("active pond update fans out to 4 handlers and skips ended-cycle learning", async () => {
  const { calls, handlers } = makeSpyHandlers();
  const event = {
    params: { companyId: "farm", pondId: "p1" },
    data: {
      before: snap({ pondName: "A1", cycleStatus: "active", samplings: [] }),
      after: snap({ pondName: "A1", cycleStatus: "active", samplings: [{ date: "2026-12-25", mbw: 12 }] }),
    },
  };
  const result = await handlePondDocumentWritten(event, handlers);
  assert.deepEqual(result.ran, ["webEfficiency", "pondInbox", "consultants", "orsonProactive"]);
  assert.deepEqual(calls.sort(), ["consultants", "orsonProactive", "pondInbox", "webEfficiency"]);
});

test("ended pond update also runs orsonLearning", async () => {
  const { calls, handlers } = makeSpyHandlers();
  const event = {
    params: { companyId: "farm", pondId: "p1" },
    data: {
      before: snap({ pondName: "A1", cycleStatus: "active" }),
      after: snap({ pondName: "A1", cycleStatus: "ended" }),
    },
  };
  const result = await handlePondDocumentWritten(event, handlers);
  assert.equal(result.ran.includes("orsonLearning"), true);
  assert.equal(calls.includes("orsonLearning"), true);
});

test("pond create and delete skip update-only handlers", async () => {
  for (const data of [
    { before: snap(null), after: snap({ pondName: "New", cycleStatus: "active" }) },
    { before: snap({ pondName: "Old", cycleStatus: "ended" }), after: snap(null) },
  ]) {
    const { calls, handlers } = makeSpyHandlers();
    const result = await handlePondDocumentWritten({ params: { companyId: "farm", pondId: "p1" }, data }, handlers);
    assert.deepEqual(result.ran, ["webEfficiency", "pondInbox", "consultants"]);
    assert.deepEqual(calls.sort(), ["consultants", "pondInbox", "webEfficiency"]);
  }
});

test("partial handler failure allows other handlers to finish and rethrows for idempotent retry", async () => {
  const { calls, handlers } = makeSpyHandlers();
  handlers.handlePondInboxChange = async () => {
    calls.push("pondInbox");
    throw new Error("transient firestore contention");
  };
  await assert.rejects(
    handlePondDocumentWritten(
      {
        params: { companyId: "farm", pondId: "p1" },
        data: { before: snap({ pondName: "A1" }), after: snap({ pondName: "A2" }) },
      },
      handlers,
    ),
    /transient firestore contention/,
  );
  assert.deepEqual(calls.sort(), ["consultants", "orsonProactive", "pondInbox", "webEfficiency"]);
});
