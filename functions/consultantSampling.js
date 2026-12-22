"use strict";
const { HttpsError } = require("firebase-functions/v2/https");
const P = require("./consultantPolicy");
const {
  getFarmDateKey,
  normalizeFarmDateKey,
} = require("./shared/orsonDomain/farmDate");
const {
  buildPondReportSnapshot,
  reportCalculationOptions,
} = require("./shared/orsonDomain/reportSnapshots");
const {
  calculatePondMetricsWithHarvest,
  calculateSamplingAdg,
  getSamplingMbw,
  isBaselineSampling,
  toFiniteNumber,
} = require("./shared/orsonDomain/pondCalculations");

// Date discovery and downloads must use exactly the same weight observations.
function weightSamples(pond, zone, from, to) {
  return pond.samplings.filter((s) => {
    if (isBaselineSampling(s) || getSamplingMbw(s) <= 0) return false;
    const date = normalizeFarmDateKey(s.date, zone);
    return date && date >= from && date <= to;
  });
}

// Return only the fields the sampling PDF can display. Never send raw pond
// documents, supplier names, private notes or harvest records to a consultant.
function reportPond(pond, harvests, zone, from, to) {
  const initialStock = toFiniteNumber(
    pond.initialPopulation || pond.initialStock,
  );
  const samplingHistory = weightSamples(pond, zone, from, to).map((s, i) => {
    // Only filter the displayed samples. Feed, ADG and harvests still need
    // the full history through each observation, including before "from".
    const snapshot = buildPondReportSnapshot(pond, s.date, harvests, zone);
    const m = calculatePondMetricsWithHarvest(
      snapshot,
      zone,
      reportCalculationOptions(snapshot, s.date, zone),
    );
    const mbw = getSamplingMbw(s);
    return {
      samplingNumber: i + 1,
      samplingDate: normalizeFarmDateKey(s.date, zone),
      doc: m.doc,
      mbw,
      abw: mbw,
      adg: calculateSamplingAdg(snapshot, s, zone) ?? 0,
      size: 1000 / mbw,
      sr: m.adjustedSR,
      biomass: m.currentBiomass,
      feedCumulative: m.totalFeedConsumed,
      fcr: m.biomassGainFCR,
      mortality: toFiniteNumber(s.mortality),
      mortalityPercentage:
        initialStock > 0 ? (100 * m.totalMortality) / initialStock : 0,
    };
  });
  return {
    pondNumber: P.text(pond.pondName) || pond.id,
    supplier: "-",
    stockingDate: normalizeFarmDateKey(pond.docStart, zone) || "",
    area: toFiniteNumber(pond.pondArea || pond.area),
    initialStock,
    density: toFiniteNumber(pond.density),
    isMidcycleBaseline: pond.cycleStartMode === "midcycle",
    baselineDate: normalizeFarmDateKey(pond.baselineDate, zone) || "",
    samplingHistory,
  };
}

async function readConsultantSampling(db, ctx, data, time) {
  const { companyId, company, grant } = ctx;
  const zone = company.timeZone || "UTC";
  const today = getFarmDateKey(new Date(time), zone);
  const { pondIds, from = "", to = today } = data;
  if (
    !Array.isArray(pondIds) ||
    !pondIds.length ||
    pondIds.length > 2000 ||
    new Set(pondIds).size !== pondIds.length ||
    (from !== "" && !P.validDate(from)) ||
    !P.validDate(to) ||
    from > to ||
    to > today
  )
    throw new HttpsError(
      "invalid-argument",
      "Check the ponds and sampling dates.",
    );
  if (!pondIds.every((id) => P.allowsPond(grant, P.id(id))))
    throw new HttpsError("permission-denied", "Pond access has changed.");
  // A multi-batch download must revalidate the entire selection at the end.
  if (data.checkOnly === true) return { ponds: [] };
  if (pondIds.length > 20)
    throw new HttpsError(
      "invalid-argument",
      "Request up to 20 ponds at a time.",
    );
  const refs = pondIds.map((id) =>
    db.doc("companies/" + companyId + "/ponds/" + id),
  );
  const datesOnly = data.action === "samplingDates";
  const docs = datesOnly
    ? await db.getAll(...refs, {
        fieldMask: ["samplings", "cycleStatus", "cycleId", "pondCycleId"],
      })
    : await db.getAll(...refs);
  const ponds = docs.map((doc) => {
    const raw = doc.data();
    if (!raw || ["ended", "closed"].includes(raw.cycleStatus))
      throw new HttpsError(
        "failed-precondition",
        "A pond is no longer active. Refresh and try again.",
      );
    return { ...raw, id: doc.id, samplings: P.currentRecords(raw).reverse() };
  });
  if (datesOnly) {
    // Never fetch harvests or calculate report metrics just to populate the list.
    return {
      dates: ponds.map((pond) => ({
        pondId: pond.id,
        days: [
          ...new Set(
            weightSamples(pond, zone, from, to).map((s) =>
              normalizeFarmDateKey(s.date, zone),
            ),
          ),
        ].reverse(),
      })),
    };
  }
  const harvests = [];
  const records = db
    .collection("companies/" + companyId + "/harvestRecords")
    .select("date", "voided", "cycleId", "ponds");
  for await (const doc of records.stream()) {
    const record = doc.data();
    if (record.voided || !Array.isArray(record.ponds)) continue;
    const lines = record.ponds.filter((line) => pondIds.includes(line.pondId));
    if (lines.length) harvests.push({ ...record, ponds: lines });
  }
  try {
    return { ponds: ponds.map((p) => reportPond(p, harvests, zone, from, to)) };
  } catch (err) {
    if (/harvest/i.test(err.message))
      throw new HttpsError(
        "failed-precondition",
        "Ask the farm to check its harvest history before exporting.",
      );
    throw err;
  }
}
module.exports = { readConsultantSampling };
