import type { ConsultantDetail } from "./consultants";
const cell = (value: unknown) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\s]*[=+@-]/.test(text) && typeof value !== "number") text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};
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
  return "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
