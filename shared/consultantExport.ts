import type { ConsultantDetail, ConsultantSamplingReport } from "./consultants";
const cell = (value: unknown) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\s]*[=+@-]/.test(text) && typeof value !== "number") text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};
function csv(rows: unknown[][]) {
  return "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

export function consultantSamplingCsv(
  report: ConsultantSamplingReport,
  translate: (key: string) => string = (key) => key,
) {
  const metric = (value: number) =>
    Number.isFinite(value) ? Number(value.toFixed(3)) : null;
  return csv([
    [
      translate("Company"),
      translate("Pond"),
      translate("Record date"),
      translate("Culture day"),
      translate("Weight (g)"),
      translate("ADG (g/day)"),
      translate("Est. survival") + " (%)",
      translate("Est. biomass") + " (kg)",
      translate("Cumulative feed (kg)"),
      translate("Est. FCR"),
    ],
    ...report.ponds.flatMap((pond) =>
      pond.samplingHistory.map((sample) => [
        report.companyName,
        pond.pondNumber,
        sample.samplingDate,
        sample.doc,
        metric(sample.mbw),
        metric(sample.adg),
        metric(sample.sr),
        metric(sample.biomass),
        metric(sample.feedCumulative),
        metric(sample.fcr),
      ]),
    ),
  ]);
}

export function consultantCsv(
  companyName: string,
  detail: ConsultantDetail,
  translate: (key: string) => string = (key) => key,
): string {
  const rows: unknown[][] = [
    [
      "Company",
      "Pond",
      "Record date",
      "Culture day",
      "Weight (g)",
      "Feed (kg)",
      "Lowest recorded oxygen (mg/L)",
      "Latest recorded pH",
      "Temperature (°C)",
      "Salinity (ppt)",
      "Feeding response",
    ].map((key) => translate(key)),
    ...detail.history.map((h) => [
      companyName,
      detail.pond.name,
      h.date,
      h.cultureDay,
      h.weight,
      h.feed,
      h.oxygen,
      h.ph,
      h.temperature,
      h.salinity,
      h.feedingResponse && translate(h.feedingResponse),
    ]),
  ];
  return csv(rows);
}
