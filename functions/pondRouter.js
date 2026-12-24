"use strict";

const { isDeepStrictEqual } = require("node:util");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const admin = require("./firebaseAdmin");

const OVERWATCH_ONLY_POND_FIELDS = new Set(["latestPlanktonOverwatch", "updatedAt"]);

const onlyOverwatchPondFieldsChanged = (before, after) => {
  if (!before || !after) return false;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (OVERWATCH_ONLY_POND_FIELDS.has(key)) continue;
    if (!isDeepStrictEqual(before[key], after[key])) return false;
  }
  return true;
};

let cachedHandlers = null;
const getDefaultHandlers = () => {
  if (cachedHandlers) return cachedHandlers;
  const { handleWebPondChange } = require("./webEfficiency");
  const { handlePondInboxChange } = require("./pondInbox");
  const { handleOrsonProactiveConsultant } = require("./orson");
  const { handleRefreshConsultantPond } = require("./consultants");
  const { assertCompanyMemberForCallable } = require("./shared/companyAccess");
  const { handleOrsonPondCycleLearning } = require("./orsonLearning")({
    admin,
    assertCompanyMemberForCallable,
  });
  cachedHandlers = {
    handleWebPondChange,
    handlePondInboxChange,
    handleOrsonProactiveConsultant,
    handleRefreshConsultantPond,
    handleOrsonPondCycleLearning,
  };
  return cachedHandlers;
};

const handlePondDocumentWritten = async (event, handlers = getDefaultHandlers()) => {
  const before = event?.data?.before?.exists ? event.data.before.data() : event?.data?.before?.data?.();
  const after = event?.data?.after?.exists ? event.data.after.data() : event?.data?.after?.data?.();

  if (before && after && onlyOverwatchPondFieldsChanged(before, after)) {
    return { skipped: "overwatch-only" };
  }

  const isUpdate = Boolean(before && after);
  const tasks = [
    ["webEfficiency", () => handlers.handleWebPondChange(event)],
    ["pondInbox", () => handlers.handlePondInboxChange(event)],
    ["consultants", () => handlers.handleRefreshConsultantPond(event)],
  ];

  if (isUpdate) {
    tasks.push(["orsonProactive", () => handlers.handleOrsonProactiveConsultant(event)]);
    if (after.cycleStatus === "ended") {
      tasks.push(["orsonLearning", () => handlers.handleOrsonPondCycleLearning(event)]);
    }
  }

  const settled = await Promise.allSettled(tasks.map(([, fn]) => Promise.resolve().then(fn)));
  const failures = [];
  settled.forEach((result, index) => {
    if (result.status === "rejected") {
      const name = tasks[index][0];
      console.error(`[pondRouter] ${name} failed for ${event?.params?.companyId}/${event?.params?.pondId}:`, result.reason);
      failures.push({ name, reason: result.reason });
    }
  });

  if (failures.length > 0) {
    throw failures[0].reason;
  }

  return { ran: tasks.map(([name]) => name) };
};

const onPondDocumentWritten = onDocumentWritten(
  {
    document: "companies/{companyId}/ponds/{pondId}",
    region: "asia-southeast1",
    timeoutSeconds: 300,
    memory: "512MiB",
    retry: true,
  },
  (event) => handlePondDocumentWritten(event),
);

module.exports = {
  onPondDocumentWritten,
  handlePondDocumentWritten,
  onlyOverwatchPondFieldsChanged,
};
