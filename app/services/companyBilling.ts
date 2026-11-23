import { getFunctions, httpsCallable } from 'firebase/functions';
import firebaseApp from '../../config/firebase';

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
  const getSummary = httpsCallable<{ companyId: string }, CompanyPlanSummary>(
    getFunctions(firebaseApp),
    'getCompanyBillingSummary',
  );
  const result = await getSummary({ companyId });
  return result.data;
}
