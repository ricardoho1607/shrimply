import {
  consultantIssues,
  consultantAlerts,
  recordGaps,
  overdueReadings,
} from "../functions/shared/consultantReview";
export { consultantIssues, consultantAlerts, overdueReadings, recordGaps };

export type ConsultantPermissions = {
  viewFinance: boolean;
  exportReports: boolean;
  useOrson: boolean;
};
export type ConsultantScope = { allPonds: boolean; pondIds: string[] };
export type ConsultantTargets = {
  oxygenMin: number | null;
  phMin: number | null;
  phMax: number | null;
  overdueDays: number;
};
export type ConsultantGrant = ConsultantScope & {
  id: string;
  companyId: string;
  companyName: string;
  consultantId: string;
  consultantName: string;
  status: "active" | "revoked";
  permissions: ConsultantPermissions;
  updatedAt: number;
};
export type ConsultantInvitation = ConsultantScope & {
  id: string;
  companyId: string;
  companyName: string;
  email: string;
  status: "invited" | "requested" | "accepted" | "declined";
  permissions: ConsultantPermissions;
  expiresAt: number;
};
export type ConsultantReading = { value: number | null; date: string | null };
export type ConsultantHistory = {
  date: string;
  cultureDay: number | null;
  weight: number | null;
  feed: number | null;
  oxygen: number | null;
  ph: number | null;
  temperature: number | null;
  salinity: number | null;
  feedingResponse: string | null;
};
export type ConsultantAlert = {
  code: string;
  displayValues?: import("./enterpriseBlocks").EnterpriseWarning["displayValues"];
  value?: number;
  title: string;
  detail: string;
  severity: "critical" | "warning" | "performance";
  date: string | null;
  action: string;
};
export type ConsultantAction = {
  severity: ConsultantAlert["severity"] | "records";
  ponds: string[];
  action: string;
};
export type ConsultantPond = {
  alerts: ConsultantAlert[];
  missing: string[];
  id: string;
  companyId: string;
  name: string;
  blockKey: string | null;
  blockName: string | null;
  active: boolean;
  cycleId: string | null;
  docStart: string | null;
  cultureDay: number | null;
  density: number | null;
  weight: ConsultantReading;
  oxygen: ConsultantReading;
  ph: ConsultantReading;
  temperature: ConsultantReading;
  salinity: ConsultantReading;
  feed: ConsultantReading;
  growth: number | null;
  survival: number | null;
  biomass: number | null;
  fcr: number | null;
  feedingResponse: string | null;
  feedingResponseDate: string | null;
  updatedAt: number;
  farmDate: string;
  targets: ConsultantTargets;
};
export type ConsultantNote = {
  id: string;
  companyId: string;
  companyName: string;
  pondId: string | null;
  pondName: string | null;
  authorId: string;
  authorName: string;
  observation: string;
  recommendation: string;
  followUpDate: string | null;
  visibility: "draft" | "shared";
  status: "open" | "acknowledged" | "completed";
  outcome: string;
  updatedAt: number;
  createdAt: number;
  version: number;
};
export type ConsultantClient = {
  companyId: string;
  companyName: string;
  farmType: string | null;
  timeZone: string;
  permissions: ConsultantPermissions;
  scope: ConsultantScope;
  ponds: ConsultantPond[];
  notes: ConsultantNote[];
  error?: string;
};
export type ConsultantWorkspace = {
  clients: ConsultantClient[];
  invitations: ConsultantInvitation[];
  nextCursor: string | null;
  pins: string[];
  fetchedAt: number;
};
export type ConsultantDetail = {
  pond: ConsultantPond;
  history: ConsultantHistory[];
  nextOffset: number | null;
  notes: ConsultantNote[];
  finance?: {
    currency: string | null;
    entries: {
      date: string;
      description: string;
      amount: number;
      kind: string;
    }[];
    truncated: boolean;
  };
};
export type ConsultantManagement = {
  companyId: string;
  companyName: string;
  grants: ConsultantGrant[];
  invitations: ConsultantInvitation[];
  ponds: { id: string; name: string }[];
  targets: ConsultantTargets;
  notes: ConsultantNote[];
};
export const consultantPondKey = (companyId: string, pondId: string) =>
  JSON.stringify([companyId, pondId]);
export const consultantOverdue = (pond: ConsultantPond) =>
  overdueReadings(pond).length > 0;
export const reviewCount = (ponds: ConsultantPond[]) =>
  ponds.filter((p) => consultantIssues(p).length).length;

export function consultantBlocks<T extends ConsultantPond>(ponds: T[]) {
  const groups = new Map<
    string | null,
    { key: string | null; name: string; ponds: T[] }
  >();
  for (const pond of ponds) {
    if (!pond.active) continue;
    const key = pond.blockKey;
    const group = groups.get(key) ?? {
      key,
      name: pond.blockName || (key ? key.slice(3) : "Unassigned"),
      ponds: [] as T[],
    };
    group.ponds.push(pond);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) =>
      Number(!a.key) - Number(!b.key) ||
      a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
}
export const attentionOrder = (a: ConsultantPond, b: ConsultantPond) =>
  Number(consultantAlerts(b)[0]?.severity === "critical") -
    Number(consultantAlerts(a)[0]?.severity === "critical") ||
  consultantIssues(b).length - consultantIssues(a).length ||
  Number(consultantOverdue(b)) - Number(consultantOverdue(a)) ||
  a.name.localeCompare(b.name, undefined, { numeric: true });

export const consultantNumber = (value: number | null, unit = "") =>
  value === null || !Number.isFinite(value)
    ? "Missing"
    : `${Number(value.toFixed(2))}${unit}`;

export const alertLabel = (severity: ConsultantAction["severity"]) =>
  ({
    critical: "Critical",
    warning: "Warning",
    performance: "Performance",
    records: "Records",
  })[severity];

export function pondBadges(pond: ConsultantPond) {
  // Link the threshold and trend only for the same oxygen observation.
  // Keep the original alerts for translations, actions, and Orson evidence.
  const source = consultantAlerts(pond);
  const low = source.find(
    (a) => a.code === "low_do" && a.title === "Low oxygen",
  );
  const trend =
    low?.date &&
    source.find((a) => a.code === "do_decline" && a.date === low.date);
  const alerts = source.flatMap((alert) => {
    if (low && trend && (alert === low || alert === trend)) {
      // The source is severity-sorted. Keep the highest severity and its position.
      const first = source.indexOf(low) < source.indexOf(trend) ? low : trend;
      return alert === first
        ? [
            {
              ...alert,
              title: "Low and falling oxygen",
              findings: [low, trend],
            },
          ]
        : [];
    }
    return [{ ...alert, findings: [alert] }];
  });
  const lab = alerts.find((a) => a.code === "lab_report_risk");
  const visible = alerts.slice(0, 2);
  if (lab && !visible.includes(lab)) visible[1] = lab;
  return { all: alerts, visible, more: alerts.length - visible.length };
}

export type ConsultantSamplingReport = {
  farmName: string;
  companyName: string;
  technician: string;
  preparedByConsultant: true;
  reportDate: string;
  reportPeriod: string;
  block: string;
  ponds: {
    pondNumber: string;
    supplier: string;
    stockingDate: string;
    area: number;
    initialStock: number;
    density: number;
    samplingHistory: {
      samplingNumber: number;
      samplingDate: string;
      doc: number;
      mbw: number;
      adg: number;
      size: number;
      sr: number;
      biomass: number;
      feedCumulative: number;
      fcr: number;
      mortality: number;
      mortalityPercentage: number;
    }[];
  }[];
};
