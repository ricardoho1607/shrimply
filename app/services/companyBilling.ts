import firebaseApp from '../../config/firebase';
import { callRegionalCallable } from './regionalCallable';

export interface CompanyPlanSummary {
  entitlements: {
    planId: string;
    planName: string;
    pondLimit: number | null;
    orson: { monthlyTotal: number | null };
    complimentaryAccess?: { planId: string; expiresAt: string } | null;
  };
  usage: { physicalPonds: number; orsonMonthly: number };
}

export async function getCompanyPlanSummary(companyId: string): Promise<CompanyPlanSummary> {
  const result = await callRegionalCallable<{ companyId: string }, CompanyPlanSummary>(
    firebaseApp,
    'getCompanyBillingSummary',
    { companyId },
  );
  return result.data;
}
