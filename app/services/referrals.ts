import { getFunctions, httpsCallable } from 'firebase/functions';
import firebaseApp from '../../config/firebase';

export const WEB_REFERRALS_URL = 'https://www.shrimplytech.com/dashboard/settings?tab=referrals';

export type ReferralSummary = {
  summary: {
    code: string;
    companies: number;
    earned: number;
    available: number;
    held: number;
    reserved: number;
    paid: number;
  };
  minimum: number;
};

export async function getReferralSummary(): Promise<ReferralSummary> {
  const load = httpsCallable<{ view: 'summary' }, ReferralSummary>(
    getFunctions(firebaseApp), 'getReferralDashboard',
  );
  return (await load({ view: 'summary' })).data;
}
