export type LabLevel = "critical" | "warning" | "watch";
export type LabReading = {
  key: string;
  label: string;
  value: number | string;
  unit: string;
  basis: string;
  severity: LabLevel | null;
};
export type ConsultantLabSample = {
  sampleDate: string;
  type: "Water quality" | "Plankton";
  status: LabLevel | "good" | "unknown";
  alerts: { title: string; severity: LabLevel; action: string }[];
  readings: LabReading[];
};
export type ConsultantLabPage = {
  samples: ConsultantLabSample[];
  nextCursor: { date: string; id: string } | null;
};

export const labStatus = {
  critical: "Critical",
  warning: "Warning",
  watch: "Watch",
  good: "No flags",
  unknown: "Unrated",
};

export function labDate(date: string, language = "en") {
  return new Date(date + "T00:00:00Z").toLocaleDateString(
    language === "en" ? "en-GB" : language,
    {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  );
}

export function labUnit(reading: LabReading) {
  const { unit, basis } = reading;
  if (unit === "%" || (unit === "pH" && basis === "pH")) return "";
  if (!basis || basis === unit || basis === "salinity") return unit;
  return basis === "Basis unknown"
    ? unit + " · basis unknown"
    : unit + " as " + basis;
}

export function labValue(
  value: LabReading["value"],
  unit = "",
  language = "en",
) {
  if (typeof value === "string") return value;
  return (
    value.toLocaleString(language, { maximumSignificantDigits: 17 }) +
    (unit === "%" ? "%" : "")
  );
}

// Compare the same test from the preceding sample of this report type.
// A change of units or measurement basis can make two numbers misleading.
export function labComparison(
  samples: ConsultantLabSample[],
  index: number,
  language = "en",
) {
  const sample = samples[index];
  const previous = samples
    .slice(index + 1)
    .find((p) => p.type === sample.type && p.sampleDate < sample.sampleDate);
  const rows = sample.readings.map((reading) => {
    const prior = previous?.readings.find((r) => r.key === reading.key);
    const comparable =
      prior &&
      prior.unit === reading.unit &&
      prior.basis === reading.basis &&
      reading.unit !== "Unit unknown" &&
      reading.basis !== "Basis unknown";
    return {
      ...reading,
      display: labValue(reading.value, reading.unit, language),
      unitLabel: labUnit(reading),
      prior: comparable ? labValue(prior.value, prior.unit, language) : null,
    };
  });
  return { rows, previous: previous?.sampleDate };
}
