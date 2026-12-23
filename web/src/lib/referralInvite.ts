import { app } from './firebaseApp';
import { auth } from './firebaseAuth';

const key = 'shrimply.pendingReferral';
let memory = '';
let signupCode = '';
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
  // The join page runs again when authentication finishes. Preserve the
  // original visit, but don't treat an already signed-in visit as signup.
  if (auth.currentUser && (memory || get(key) || get(key + '.' + auth.currentUser.uid)) === code) return;
  signupCode = auth.currentUser ? '' : code;
  memory = code;
  put(key, code);
  put(key + '.signup', signupCode);
}

// Bind the pending link to one sign-in before starting the network request.
// Retry temporary failures on the next page or before loading billing.
export async function syncInvite() {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const bound = key + '.' + uid;
  const pending = memory || get(key);
  const code = pending || get(bound);
  if (!code) return;
  const signup = pending ? (signupCode || get(key + '.signup')) === code : get(bound + '.signup') === code;
  put(bound, code);
  put(bound + '.signup', signup ? code : '');
  signupCode = '';
  put(key + '.signup', '');
  memory = '';
  put(key, '');
  try {
    const { getFunctions, httpsCallable } = await import('firebase/functions');
    await httpsCallable(getFunctions(app), 'saveReferralInvite')({ code, recipient: uid, signup });
  } catch (error) {
    if ((error as { code?: string }).code !== 'functions/invalid-argument') throw error;
  }
  if (get(bound) === code) {
    put(bound, '');
    put(bound + '.signup', '');
  }
}
