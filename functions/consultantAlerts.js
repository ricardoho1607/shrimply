"use strict";
const {
  getEnterprisePondStatus,
  visiblePondAlerts,
} = require("./shared/orsonDomain/enterpriseBlocks");
const { normalizePondData } = require("./shared/orson/normalizePondData");
const {
  evaluateMeasurementFreshness,
} = require("./shared/orsonDomain/orsonEvidence");

// Short labels for the list. Keep the regular pond's evidence and action in detail.
const titles = {
  low_do: "Low oxygen",
  low_do_high_temperature: "Low oxygen and high temperature",
  unsafe_ph: "pH out of range",
  ph_swing: "Large pH change",
  temperature_stress: "Temperature stress",
  salinity_change: "Salinity change",
  salinity_shock: "Salinity shock",
  low_alkalinity: "Low alkalinity",
  field_nh3: "Elevated NH3",
  field_tan_stress: "High TAN",
  nitrite_elevated: "High nitrite",
  mortality: "Estimated loss",
  recovered: "Dead shrimp recovered",
  weak_appetite: "Weak feeding response",
  ammonia_elevated: "Elevated ammonia",
  nh3_elevated: "High lab NH3",
  low_do_high_tan: "Low oxygen and high TAN",
  high_ph_high_tan: "High pH and high TAN",
  high_nitrite_low_do: "High nitrite and low oxygen",
  low_alkalinity_high_ph_swing: "Low alkalinity and pH swing",
  abnormal_shrimp_behaviour: "Abnormal shrimp behaviour",
  heavy_rain_low_do: "Heavy rain and low oxygen",
  high_sludge_load: "Excess sludge",
  surface_scum_observed: "Surface scum",
  plankton_transparency_instability: "Unstable transparency",
  do_decline: "Falling oxygen",
  feed_allocation_drop: "Feed amount decreased",
  feed_pressure_high: "Feed above estimate",
  feed_pressure_low: "Feed below estimate",
  biomass_model_disagreement: "Population estimates differ",
  slow_growth: "Slow growth",
  high_fcr: "High FCR",
  mbw_outlier: "Check sample weight",
};

function pondAlerts(pond, timeZone, now, { includeLabGuidance = false } = {}) {
  const status = getEnterprisePondStatus(pond, timeZone, now);
  const alerts = [];
  for (const item of [
    ...visiblePondAlerts(status.warnings),
    ...status.performance,
  ]) {
    if (item.code === "lab_report_risk") {
      // The regular card picks the most urgent report. Include concurrent reports
      // with each report's own sample date and cycle. Only the authorized
      // detail and action list use the published pond-level lab guidance.
      const { labContext } = normalizePondData(
        { ...pond, samplings: [], mortalityRecords: [] },
        { timeZone, now },
      );
      const reports = [labContext.latest, ...labContext.byType];
      const seen = new Set();
      for (const report of reports) {
        if (!report || !["warning", "critical"].includes(report.status))
          continue;
        if (
          !evaluateMeasurementFreshness(
            { date: report.sampleDate, measuredAt: report.measuredAt },
            now,
            { domain: "lab", timeZone },
          ).isFresh
        )
          continue;
        const type = {
          water_quality: "Water quality",
          plankton: "Plankton",
          microbiology: "Microbiology",
        }[report.reportType];
        const title = typeof type === "string" ? type + " lab" : "Lab report";
        const key = report.labReportId || title + report.sampleDate;
        if (seen.has(key)) continue;
        seen.add(key);
        alerts.push({
          code: item.code,
          title,
          severity: report.status,
          date: report.sampleDate,
          detail: includeLabGuidance
            ? [
                ...new Set(
                  [report.mainIssue, ...report.keyRisks.slice(0, 2)].filter(
                    Boolean,
                  ),
                ),
              ]
                .join(" · ")
                .slice(0, 600)
            : "",
          action:
            (includeLabGuidance && report.recommendations[0]?.slice(0, 400)) ||
            "Review the " +
              title.toLowerCase() +
              (title === "Lab report" ? "" : " report") +
              " with the farm team and compare it with current pond readings.",
        });
      }
      continue;
    }
    alerts.push({
      code: item.code,
      title:
        titles[item.code] ||
        item.code.replace(/^cross_parameter_risk:/, "").replaceAll("_", " "),
      severity: status.performance.includes(item)
        ? "performance"
        : item.severity,
      date: item.observedAt || null,
      detail: item.label,
      // Reuse the regular pond translator’s measurement fields. Lab text stays in the branch above.
      ...(item.displayValues ? { displayValues: item.displayValues } : {}),
      ...(typeof item.value === "number" ? { value: item.value } : {}),
      action:
        item.recommendation ||
        "Verify the latest pond readings with the farm team.",
    });
  }
  // Date-only findings turn over at local midnight. Timed field readings can
  // expire partway through the next farm day, even without a new pond write.
  let nextCheck = Infinity;
  for (const row of Array.isArray(pond.samplings) ? pond.samplings : []) {
    for (const at of [
      row?.measuredAt ?? row?.observedAt ?? row?.date,
      ...Object.values(row?.observedAtByField || {}),
    ]) {
      const time =
        typeof at === "string" && at.includes("T")
          ? Date.parse(at)
          : typeof at?.toMillis === "function"
            ? at.toMillis()
            : NaN;
      if (!Number.isFinite(time)) continue;
      const boundary = time > +now ? time : time + 86400001;
      if (boundary > +now) nextCheck = Math.min(nextCheck, boundary);
    }
  }
  return {
    alerts,
    missing: status.missing,
    nextCheck: Number.isFinite(nextCheck) ? nextCheck : null,
  };
}
module.exports = { pondAlerts };
