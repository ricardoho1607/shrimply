import type { EnterpriseWarning } from './enterpriseBlocks';
import { localizeAlert } from './enterpriseHealthCopy';
import { dedupeOrsonNotifications, getOrsonNotificationSourceDate } from './orsonNotification';
import { evaluateMeasurementFreshness, type OrsonEvidenceDomain } from './orsonEvidence';
import { hasFarmPermission, isFarmStaffRole } from './permissions';
import { makeUiText } from './sop/waterReadingCopy';

const text = makeUiText(`
Critical|Kritis|Nguy cấp|วิกฤต|危急
Warning|Peringatan|Cảnh báo|คำเตือน|警告
`);

type Viewer = { uid: string; companyId?: string; role?: string; permissionOverrides?: unknown; founderAccessSuspended?: boolean };
type Farm = { id: string; ownerId: string; businessSize: string; farmType: string; teamMembers: string[] };

export function pondInboxScope(user?: Viewer | null, company?: Farm | null) {
  if (!company?.id || !user?.uid || user.companyId !== company.id || user.founderAccessSuspended
    || company.businessSize === 'enterprise' || company.farmType === 'buyer'
    || (user.role !== 'owner' && !isFarmStaffRole(user.role))
    || (company.ownerId !== user.uid && !company.teamMembers?.includes(user.uid))
    || !hasFarmPermission(user, 'viewFarm', company.ownerId)) return null;
  return JSON.stringify([user.uid, company.id]);
}

export type PondReceipt = 'read' | 'dismissed';
type Issue = {
  active: boolean; timestamp: number; codes: string[]; sourceDate: string;
  domain: OrsonEvidenceDomain; warning: EnterpriseWarning;
};
export type InboxDocument = {
  pondName: string; cycleId: string; timeZone: string;
  items: Record<string, Issue>; receipts: Record<string, Record<string, PondReceipt>>;
};
export type PondAlert = {
  id: string; pondId: string; itemId: string; cycleId: string; sourceDate: string;
  codes: string[]; read: boolean; dismissed: boolean; timestamp: number;
  type: 'pond_alert'; title: string; message: string; priority: 'medium' | 'high';
};
export type PondSnapshot = {
  metadata: { fromCache: boolean };
  docs: { id: string; data(): Record<string, unknown> }[];
};

export function pondAlerts(snapshot: PondSnapshot, uid: string, language: string, now: Date): PondAlert[] {
  // Never hydrate private alerts from the SDK disk cache before membership is verified.
  if (snapshot.metadata.fromCache) return [];
  return snapshot.docs.flatMap(document => {
    const { items, receipts, pondName, cycleId, timeZone } = document.data() as InboxDocument;
    return Object.entries(items).flatMap(([itemId, item]): PondAlert[] => {
      if (!item.active || !evaluateMeasurementFreshness(item.warning.observedAt, now, {
        domain: item.domain, timeZone,
      }).isFresh) return [];
      const warning = localizeAlert(item.warning, language);
      const critical = warning.severity === 'critical';
      const receipt = receipts[uid]?.[itemId];
      return [{
        // A slash is impossible in a Firestore document id. Company-wide
        // notifications therefore cannot forge a privileged pond link.
        id: 'pond-alert/' + itemId, itemId, pondId: document.id, cycleId,
        sourceDate: item.sourceDate, codes: item.codes,
        type: 'pond_alert', timestamp: item.timestamp,
        title: text(critical ? 'Critical' : 'Warning', language) + ' · ' + pondName,
        message: [warning.label, warning.recommendation].filter(Boolean).join(' '),
        priority: critical ? 'high' : 'medium', read: !!receipt, dismissed: receipt === 'dismissed',
      }];
    });
  });
}

type LegacyItem = {
  id: string; timestamp?: unknown; type: string; message: string;
  data?: { pondId?: unknown; cycleId?: unknown; riskId?: unknown; status?: unknown };
};
const timestamp = (item: { timestamp?: unknown }) => {
  const value = item.timestamp;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') return Date.parse(value) || 0;
  const stored = value as { seconds?: number; toDate?: () => Date } | null;
  return stored?.toDate?.().getTime() || (stored?.seconds ?? 0) * 1000;
};

// Collapse only the consultant's matching *active* event. Keep historical
// reports, other cycles, other ponds and unrelated notifications unchanged.
export function mergePondInbox<T extends LegacyItem>(legacy: T[], alerts: PondAlert[]) {
  const covered = new Set<string>();
  for (const alert of alerts) {
    for (const code of alert.codes) {
      const risk = code === 'mortality' ? 'mortality_spike' : code === 'ph_swing' ? 'ph_instability' : code;
      covered.add(JSON.stringify([alert.pondId, alert.cycleId, alert.sourceDate, risk]));
    }
  }
  const remaining = legacy.filter(item => {
    if (item.type !== 'orson_risk' || item.data?.status !== 'active') return true;
    const { pondId, cycleId, riskId } = item.data;
    return !covered.has(JSON.stringify([pondId, cycleId, getOrsonNotificationSourceDate(item), riskId]));
  });
  const standard = dedupeOrsonNotifications(remaining);
  if (!alerts.length) return standard;
  return [...alerts.filter(item => !item.dismissed), ...standard].sort((a, b) => timestamp(b) - timestamp(a));
}

export const pondAppRoute = (alert: PondAlert) => ({
  pathname: '/ponddetails' as const, params: { pondId: alert.pondId },
});
export const pondWebRoute = (alert: PondAlert) => '/dashboard/ponds/detail?id=' + encodeURIComponent(alert.pondId);
