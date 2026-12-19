"use strict";
const { pondAlerts } = require("./consultantAlerts");
const crypto = require("node:crypto");
const { HttpsError } = require("firebase-functions/v2/https");
const {
  calculatePondMetricsWithHarvest,
} = require("./shared/orsonDomain/pondCalculations");
const { getFarmDateKey } = require("./shared/orsonDomain/farmDate");
const {
  extractDailyFeedFromRecord,
  selectDailyFeedEntries,
} = require("./shared/orsonDomain/orsonEvidence");
const key = (...parts) =>
  crypto.createHash("sha256").update(JSON.stringify(parts)).digest("hex");
const id = (value) => {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value !== value.trim() ||
    value.length > 160 ||
    value.includes("/")
  )
    throw new HttpsError("invalid-argument", "Choose a valid company or pond.");
  return value;
};
const text = (value, max = 200) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const number = (value) =>
  !["number", "string"].includes(typeof value) ||
  (typeof value === "string" && !value.trim()) ||
  !Number.isFinite(Number(value))
    ? null
    : Number(value);
const permissions = (value = {}) =>
  Object.fromEntries(
    ["viewFinance", "exportReports", "useOrson"].map((k) => [
      k,
      value?.[k] === true,
    ]),
  );
const scope = (value) => {
  if (
    !value ||
    typeof value.allPonds !== "boolean" ||
    !Array.isArray(value.pondIds) ||
    value.pondIds.length > 200
  )
    throw new HttpsError(
      "invalid-argument",
      "Choose all ponds or up to 200 specific ponds.",
    );
  const pondIds = [...new Set(value.pondIds.map(id))];
  if (!value.allPonds && !pondIds.length)
    throw new HttpsError("invalid-argument", "Select at least one pond.");
  return { allPonds: value.allPonds, pondIds: value.allPonds ? [] : pondIds };
};
const allowsPond = (grant, pondId) =>
  grant?.status === "active" &&
  (grant.allPonds === true || grant.pondIds?.includes(pondId));
const defaults = { oxygenMin: null, phMin: null, phMax: null, overdueDays: 1 };
const targets = (value) => {
  const result = { ...defaults, ...value };
  for (const [field, min, max] of [
    ["oxygenMin", 0, 30],
    ["phMin", 0, 14],
    ["phMax", 0, 14],
    ["overdueDays", 0, 30],
  ]) {
    result[field] = number(result[field]);
    if (
      (result[field] !== null &&
        (result[field] < min || result[field] > max)) ||
      (field === "overdueDays" && !Number.isInteger(result[field]))
    )
      throw new HttpsError(
        "invalid-argument",
        "Enter valid water targets and whole days from 0 to 30.",
      );
  }
  if (
    result.phMin !== null &&
    result.phMax !== null &&
    result.phMin > result.phMax
  )
    throw new HttpsError(
      "invalid-argument",
      "Minimum pH must not exceed maximum pH.",
    );
  return Object.fromEntries(Object.keys(defaults).map((k) => [k, result[k]]));
};
const validDate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + "T00:00:00Z")) &&
  new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
const currentRecords = (pond) =>
  (Array.isArray(pond.samplings) ? pond.samplings : [])
    .filter(
      (s) =>
        s &&
        validDate(s.date?.slice(0, 10)) &&
        !(
          pond.cycleId &&
          (s.feedData?.cycleId || s.cycleId) &&
          pond.cycleId !== (s.feedData?.cycleId || s.cycleId)
        ) &&
        !(
          pond.pondCycleId &&
          (s.feedData?.pondCycleId || s.pondCycleId) &&
          pond.pondCycleId !== (s.feedData?.pondCycleId || s.pondCycleId)
        ),
    )
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
function historyRecord(s, pond) {
  const first = (...values) =>
    values.map(number).find((v) => v !== null) ?? null;
  // Morning and evening are separate observations: keep the lower oxygen value for review.
  const oxygens = [s.doMorning, s.doEvening]
    .map(number)
    .filter((v) => v !== null);
  const start = validDate(pond.docStart?.slice(0, 10))
    ? pond.docStart.slice(0, 10)
    : null;
  const weight = first(s.mbw, s.abw);
  const feed =
    s.feedEntryStatus === "not_recorded"
      ? null
      : s.feedEntryStatus === "fasted"
        ? 0
        : (extractDailyFeedFromRecord(s).feedKg ??
          (number(s.feed) > 0 || s.feedEntryStatus === "recorded"
            ? number(s.feed)
            : null));
  return {
    date: s.date.slice(0, 10),
    cultureDay: start
      ? Math.floor(
          (Date.parse(s.date.slice(0, 10)) - Date.parse(start)) / 86400000,
        )
      : null,
    weight: weight > 0 ? weight : null,
    feed,
    oxygen: oxygens.length ? Math.min(...oxygens) : null,
    ph: first(s.phEvening, s.phMorning),
    temperature: first(
      s.temperatureEvening,
      s.temperatureMorning,
      s.temperature,
      s.temp,
    ),
    salinity: number(s.salinity),
    feedingResponse: ["strong", "normal", "weak"].includes(
      s.feedData?.feedingResponse,
    )
      ? s.feedData.feedingResponse
      : null,
  };
}
function buildHistory(pond, timeZone, farmDate) {
  const records = currentRecords(pond).filter(
    (s) =>
      s.date.slice(0, 10) <= farmDate &&
      !s.isBaselineEstimate &&
      s.source !== "midcycle_onboarding",
  );
  const days = new Map();
  for (const record of records) {
    const row = historyRecord(record, pond);
    const existing = days.get(row.date);
    if (!existing) days.set(row.date, row);
    else
      for (const field of Object.keys(row))
        if (existing[field] === null && row[field] !== null)
          existing[field] = row[field];
  }
  for (const feed of selectDailyFeedEntries(records, {
    timeZone,
    asOfDate: farmDate,
  })) {
    const row = days.get(feed.farmDate);
    if (row) {
      row.feed = feed.feedKg;
      row.feedingResponse = feed.feedingResponse || row.feedingResponse;
    }
  }
  return [...days.values()];
}
function summarizePond(
  companyId,
  pondId,
  pond,
  timeZone = "UTC",
  now = Date.now(),
  options = {},
) {
  const farmDate = getFarmDateKey(new Date(now), timeZone);
  const records = currentRecords(pond).filter(
    (s) => s.date.slice(0, 10) <= farmDate,
  );
  const history = buildHistory(pond, timeZone, farmDate);
  const latest = (field) => {
    const s = history.find((h) => h[field] !== null);
    return { value: s?.[field] ?? null, date: s?.date ?? null };
  };
  const growthRecords = records.filter(
    (s) =>
      number(s.mbw ?? s.abw) > 0 &&
      !s.isBaselineEstimate &&
      s.source !== "midcycle_onboarding",
  );
  const metrics = calculatePondMetricsWithHarvest(
    { ...pond, samplings: records },
    timeZone,
    { currentDateKey: farmDate },
  );
  const active = !["ended", "closed"].includes(pond.cycleStatus);
  const response = history.find((h) => h.feedingResponse);
  return {
    id: pondId,
    companyId,
    name: text(pond.pondName) || pondId,
    blockName: text(pond.blockName) || null,
    blockKey: text(pond.blockId)
      ? "id:" + text(pond.blockId)
      : text(pond.blockName)
        ? "name:" + text(pond.blockName)
        : null,
    active,
    ...(active
      ? pondAlerts({ ...pond, id: pondId }, timeZone, new Date(now), options)
      : { alerts: [], missing: [], nextCheck: null }),
    cycleId: text(pond.cycleId) || null,
    docStart: validDate(pond.docStart?.slice(0, 10))
      ? pond.docStart.slice(0, 10)
      : null,
    cultureDay: Number.isFinite(metrics.doc) ? metrics.doc : null,
    density: number(pond.density),
    ...Object.fromEntries(
      ["weight", "oxygen", "ph", "temperature", "salinity", "feed"].map((k) => [
        k,
        latest(k),
      ]),
    ),
    growth: growthRecords.length >= 2 ? number(metrics.adg) : null,
    survival:
      number(pond.initialPopulation) > 0 && growthRecords.length
        ? number(metrics.adjustedSR)
        : null,
    biomass:
      number(pond.initialPopulation) > 0 && growthRecords.length
        ? number(metrics.currentBiomass)
        : null,
    fcr:
      growthRecords.length && history.some((h) => h.feed !== null)
        ? number(metrics.adjustedFCR)
        : null,
    feedingResponse: response?.feedingResponse ?? null,
    feedingResponseDate: response?.date ?? null,
    updatedAt: now,
    farmDate,
    targets: defaults,
  };
}
// The model sees dated review evidence for the selected block only. Bound the
// prompt even for large blocks, keeping flagged readings ahead of record gaps.
function blockEvidence(ponds, reviewTargets) {
  const {
    consultantAlerts,
    recordGaps,
    overdueReadings,
  } = require("./shared/consultantReview");
  const rows = ponds.map((pond) => {
    const current = { ...pond, targets: reviewTargets };
    const alerts = consultantAlerts(current);
    return {
      name: pond.name,
      issues: alerts.map((item) => item.title),
      // Keep free-text lab findings and advice out of the model prompt.
      findings: alerts.map(({ code, title, severity, date, detail }) => ({
        title,
        severity,
        date,
        detail: code === "lab_report_risk" ? "" : detail,
      })),
      missing: recordGaps(current),
      overdue: overdueReadings(current),
      oxygenMgL: pond.oxygen,
      ph: pond.ph,
      feedKg: pond.feed,
      temperatureC: pond.temperature,
      salinityPpt: pond.salinity,
      feedingResponse: pond.feedingResponse,
      feedingResponseDate: pond.feedingResponseDate,
    };
  });
  const flagged = rows
    .filter((r) => r.issues.length || r.overdue.length || r.missing.length)
    .sort(
      (a, b) =>
        Number(b.findings[0]?.severity === "critical") -
          Number(a.findings[0]?.severity === "critical") ||
        b.issues.length - a.issues.length ||
        b.overdue.length - a.overdue.length,
    );
  return {
    block: ponds[0].blockName || ponds[0].blockKey.slice(3),
    farmDate: ponds[0].farmDate,
    targets: reviewTargets,
    activePonds: ponds.length,
    needReview: rows.filter((r) => r.issues.length).length,
    overduePonds: rows.filter((r) => r.overdue.length).length,
    omittedFlaggedPonds: Math.max(0, flagged.length - 30),
    attention: flagged.slice(0, 30),
  };
}

// Explicit fields prevent financial costs, supplier details, and private notes leaking through pond documents.
module.exports = {
  key,
  id,
  text,
  number,
  permissions,
  scope,
  allowsPond,
  defaults,
  targets,
  validDate,
  currentRecords,
  historyRecord,
  buildHistory,
  summarizePond,
  blockEvidence,
};
