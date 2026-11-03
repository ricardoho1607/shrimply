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
export type ConsultantPond = {
  id: string;
  companyId: string;
  name: string;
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
export function consultantIssues(pond: ConsultantPond): string[] {
  if (!pond.active) return [];
  const issues: string[] = [];
  const age = (date: string | null) =>
    date
      ? Math.floor(
          (Date.parse(pond.farmDate + "T00:00:00Z") -
            Date.parse(date.slice(0, 10) + "T00:00:00Z")) /
            86400000,
        )
      : Infinity;
  const oxygenFresh = age(pond.oxygen.date) <= pond.targets.overdueDays;
  const phFresh = age(pond.ph.date) <= pond.targets.overdueDays;
  if (
    oxygenFresh &&
    pond.oxygen.value !== null &&
    pond.targets.oxygenMin !== null &&
    pond.oxygen.value < pond.targets.oxygenMin
  )
    issues.push("Oxygen below farm target");
  if (
    phFresh &&
    pond.ph.value !== null &&
    ((pond.targets.phMin !== null && pond.ph.value < pond.targets.phMin) ||
      (pond.targets.phMax !== null && pond.ph.value > pond.targets.phMax))
  )
    issues.push("pH outside farm target");
  if (
    pond.feedingResponse === "weak" &&
    age(pond.feedingResponseDate) <= pond.targets.overdueDays
  )
    issues.push("Weak feeding response");
  return issues;
}
export function consultantOverdue(pond: ConsultantPond): boolean {
  if (!pond.active) return false;
  return [pond.oxygen, pond.ph, pond.feed].some(
    (reading) =>
      reading.date === null ||
      Date.parse(pond.farmDate + "T00:00:00Z") -
        Date.parse(reading.date.slice(0, 10) + "T00:00:00Z") >
        pond.targets.overdueDays * 86400000,
  );
}
export const consultantNumber = (value: number | null, unit = "") =>
  value === null || !Number.isFinite(value)
    ? "Missing"
    : `${Number(value.toFixed(2))}${unit}`;
