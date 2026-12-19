import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth } from './firebase';

const key = 'shrimply.pendingReferral';
let memory = '';
function get(key: string) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}
function put(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch { /* The current page can still carry the code in memory. */ }
}

export function rememberInvite(value: string | null) {
  const code = value?.trim().toUpperCase();
  if (!code || !/^[A-F0-9]{10}$/.test(code)) return;
  memory = code;
  put(key, code);
}

// Bind the pending link to one sign-in before starting the network request.
// Retry temporary failures on the next page or before loading billing.
export async function syncInvite() {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const bound = key + '.' + uid;
  const code = memory || get(key) || get(bound);
  if (!code) return;
  put(bound, code);
  memory = '';
  put(key, '');
  try {
    await httpsCallable(getFunctions(app), 'saveReferralInvite')({ code, recipient: uid });
  } catch (error) {
    if ((error as { code?: string }).code !== 'functions/invalid-argument') throw error;
  }
  if (get(bound) === code) put(bound, '');
}
