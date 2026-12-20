"use strict";
const { HttpsError } = require("firebase-functions/v2/https");
const { LAB_WATER_FIELDS } = require("./shared/labMeasurementContract");
const {
  LAB_MICROBIOLOGY_KEYS,
  LAB_PLANKTON_KEYS,
} = require("./shared/orsonDomain/orsonLabReport");
const {
  getFarmDateKey,
  normalizeFarmDateKey,
} = require("./shared/orsonDomain/farmDate");
const { text, number, validDate, id } = require("./consultantPolicy");

const pageSize = 10;
const labels = {
  vibrioYellow: "Yellow Vibrio",
  vibrioGreen: "Green Vibrio",
  vibrioTotal: "Total Vibrio",
  tbc: "Total bacteria",
  tvcTbcRatioPercent: "TVC/TBC",
  total: "Total plankton",
  beneficial: "Beneficial plankton",
  harmful: "Harmful plankton",
  chlorophyta: "Green algae",
  cyanophyta: "Blue-green algae",
  diatom: "Diatoms",
  chrysophyta: "Golden-green algae",
  dinoflagellata: "Dinoflagellates",
  protozoa: "Protozoa",
};

// Only link a flag to a reading when the stored finding identifies it.
// Compound findings and unit checks remain visible at report level.
const findingFields = {
  lab_no2_high: "no2",
  lab_nh4_high: "nh4",
  lab_nh3_elevated: "nh3",
  lab_tom_high: "tom",
  lab_alkalinity_low: "alkalinityTotal",
  lab_cyanophyta_high: "cyanophytaPercent",
  lab_dinoflagellata_high: "dinoflagellataPercent",
};
const levels = ["good", "watch", "warning", "critical"];

function measurements(row, findings) {
  const readings = [];
  const add = (key, label, value, unit, basis = "") => {
    const parsed = key.endsWith("Species")
      ? text(value, 120) || null
      : number(value);
    if (parsed === null) return;
    const severity =
      findings.find((f) => findingFields[f.id] === key)?.severity || null;
    readings.push({ key, label, value: parsed, unit, basis, severity });
  };
  add("transparencyCm", "Transparency", row.transparencyCm, "cm");
  for (const [key, field] of Object.entries(LAB_WATER_FIELDS)) {
    const units = row.measurementUnits?.[key];
    const unit = text(typeof units === "string" ? units : units?.unit, 32);
    add(
      key,
      field.label,
      row.waterQuality?.[key],
      unit || "Unit unknown",
      text(units?.basis, 40) || "Basis unknown",
    );
  }
  for (const key of LAB_MICROBIOLOGY_KEYS) {
    add(
      key,
      labels[key],
      row.microbiology?.[key],
      key.endsWith("Percent")
        ? "%"
        : text(row.microbiologyUnit, 32) || "Unit unknown",
    );
  }
  for (const key of LAB_PLANKTON_KEYS) {
    const name = labels[key.replace(/(CellPerMl|Percent|Species)$/, "")];
    const species = key.endsWith("Species");
    add(
      key,
      species ? name + " species" : name,
      row.plankton?.[key],
      species ? "" : key.endsWith("Percent") ? "%" : "cells/mL",
    );
  }
  return readings;
}

function publicSample(summary, row) {
  const findings = (Array.isArray(summary.findings) ? summary.findings : [])
    .filter((f) => f && levels.indexOf(f.severity) > 0 && text(f.title))
    .sort((a, b) => levels.indexOf(b.severity) - levels.indexOf(a.severity));
  const status = levels.includes(summary.status)
    ? summary.status
    : summary.status === "info"
      ? "good"
      : "unknown";
  const alerts = findings.map((f) => ({
    title: text(f.title),
    severity: f.severity,
    action: text(f.recommendation, 400),
  }));
  if (!alerts.length && levels.indexOf(status) > 0 && text(summary.mainIssue)) {
    alerts.push({
      title: text(summary.mainIssue),
      severity: status,
      action: text(summary.recommendations?.[0], 400),
    });
  }
  return {
    sampleDate: summary.sampleDate,
    type: summary.reportType === "plankton" ? "Plankton" : "Water quality",
    status,
    alerts,
    readings: measurements(row, findings),
  };
}

// Read only the selected pond's processed summaries. The source report may
// contain private notes, files and rows for other ponds. Return
// only the matching confirmed measurements, including source units and basis.
async function readConsultantLabs(db, ctx, pondId, cursor, now) {
  const { companyId, company } = ctx;
  const zone = company.timeZone || "UTC";
  const today = getFarmDateKey(new Date(now), zone);
  const companyRef = db.collection("companies").doc(companyId);
  const pondRef = companyRef.collection("ponds").doc(pondId);
  if (cursor != null && !validDate(cursor.date)) {
    throw new HttpsError("invalid-argument", "Invalid lab history page.");
  }
  return db.runTransaction(
    async (tx) => {
      const pond = (await tx.get(pondRef)).data();
      if (!pond) throw new HttpsError("not-found", "Pond not found.");
      const start = normalizeFarmDateKey(
        pond.cycleStartedAt ?? pond.docStart ?? pond.stockingDate,
        zone,
      );
      const inCycle = (item) =>
        (!item.pondCycleId ||
          item.pondCycleId === (pond.pondCycleId || pondId)) &&
        (!item.cycleId || !pond.cycleId || item.cycleId === pond.cycleId);
      let query = pondRef
        .collection("labSummaries")
        .where("sampleDate", "<=", today);
      if (start) query = query.where("sampleDate", ">=", start);
      query = query.orderBy("sampleDate", "desc").orderBy("__name__", "desc");
      if (cursor) query = query.startAfter(cursor.date, id(cursor.id));
      const { docs } = await tx.get(query.limit(pageSize + 1));
      const page = docs.slice(0, pageSize).filter((doc) => {
        const s = doc.data();
        return (
          validDate(s.sampleDate) &&
          inCycle(s) &&
          (!s.pondId || s.pondId === pondId) &&
          (!s.companyId || s.companyId === companyId) &&
          (!s.labReportId || s.labReportId === doc.id)
        );
      });
      const reports = page.length
        ? await tx.getAll(
            ...page.map((doc) =>
              companyRef.collection("labReports").doc(doc.id),
            ),
            {
              fieldMask: [
                "status",
                "companyId",
                "reportType",
                "sampleDate",
                "pondResults",
              ],
            },
          )
        : [];
      const samples = [];
      for (const doc of page) {
        const summary = doc.data();
        const report = reports.find((r) => r.id === doc.id)?.data();
        if (
          report?.status !== "confirmed" ||
          report.companyId !== companyId ||
          report.sampleDate !== summary.sampleDate ||
          !Array.isArray(report.pondResults) ||
          (summary.reportType &&
            report.reportType &&
            summary.reportType !== report.reportType)
        )
          continue;
        const row = report.pondResults.find(
          (r) => r?.pondId === pondId && inCycle(r),
        );
        if (row)
          samples.push(
            publicSample(
              {
                ...summary,
                reportType: summary.reportType || report.reportType,
              },
              row,
            ),
          );
      }
      const last = docs[pageSize - 1];
      return {
        samples,
        nextCursor:
          docs.length > pageSize
            ? { date: last.data().sampleDate, id: last.id }
            : null,
      };
    },
    { readOnly: true },
  );
}

module.exports = { readConsultantLabs };
