'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Gift, RefreshCw, Share2 } from 'lucide-react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '@/lib/firebase';
import { getUserErrorMessage } from '@/lib/userError';
import styles from './ReferralPanel.module.css';

type View = 'earnings' | 'payouts' | 'accounts' | 'open';
type Summary = {
  code?: string; companies: number; earned: number; reserved: number; paid: number;
  available?: number; held?: number; uid?: string;
};
type RecordBase = { id: string; code: string; createdAt: number; uid?: string };
type Earning = RecordBase & {
  tier?: 1 | 2 | 3; orderId?: string;
  alias: string; companyName?: string; companyId?: string; amount: number; commission: number;
  planId: string; interval: string; availableAt: number; refunded: number; first: boolean;
  adjustment?: string; review?: boolean; discount?: number; sameTeam?: boolean; ownerId?: string;
};
type Payout = RecordBase & {
  amount: number; bank: string; last4: string; status: 'requested' | 'approved' | 'paid' | 'rejected';
  approvedAt?: number; closedAt?: number; note?: string; hasTeamEarnings?: boolean;
};
type Bank = { bank: string; holder: string; number: string };
type Row = Earning | Payout | (RecordBase & Summary);
type Dashboard = { rows: Row[]; summary: Summary; next: string | null; minimum: number; now: number };
type Action = 'approve' | 'details' | 'paid' | 'reject';
const money = (value: number) => 'Rp' + value.toLocaleString('id-ID');
const date = (value: number) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const labels: Record<View, string> = { earnings: 'Commissions', payouts: 'Payout history', accounts: 'Referrers', open: 'Open requests' };
const statusText = { requested: 'Requested', approved: 'Approved', paid: 'Paid', rejected: 'Rejected' };

async function call<T>(name: string, data: object) {
  return (await httpsCallable<object, T>(getFunctions(app), name)(data)).data;
}

function message(error: unknown) {
  const e = error as { code?: string; message?: string };
  if (e?.message && ['functions/failed-precondition', 'functions/invalid-argument'].includes(e.code || '')) return e.message;
  return getUserErrorMessage(error, 'Could not update referrals. Refresh and try again.');
}

function CommissionBadge({ tier = 1 }: Pick<Earning, 'tier'>) {
  const labels = {
    1: 'Direct · 25%',
    2: 'Second level · 10%',
    3: 'Third level · 10% of direct commission',
  };
  return <span className={styles.badge} data-tier={tier}>{labels[tier]}</span>;
}

function ShareCode({ code }: { code: string }) {
  const [notice, setNotice] = useState('');
  const link = 'https://www.shrimplytech.com/auth/join?ref=' + code;
  async function share(action: 'code' | 'link' | 'share') {
    const text = 'Get 20% off your company’s first 4 paid months on Shrimply. My code is ' + code + '. I earn 25% of each payment.\n' + link;
    try {
      if (action === 'share' && navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(action === 'code' ? code : action === 'link' ? link : text);
        setNotice(action === 'code' ? 'Code copied' : action === 'link' ? 'Link copied' : 'Message copied');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNotice('Select the code above to copy it.');
    }
  }
  return <section className={styles.share}>
    <div className={styles.line}><Gift size={19} /><strong>Your referral code</strong></div>
    <div className={styles.line}>
      <strong className={styles.code}>{code}</strong>
      <button onClick={() => void share('code')}><Copy size={15} /> Copy code</button>
      <button onClick={() => void share('link')}><Copy size={15} /> Copy link</button>
      <button className={styles.primary} onClick={() => void share('share')}><Share2 size={15} /> Share</button>
      <small role="status">{notice}</small>
    </div>
    <p>Share your link with an owner for <strong>20% off their first 4 paid months</strong>. Technicians can refer their own farm. Owners cannot refer themselves.</p>
    <div className={styles.line}>
      <CommissionBadge tier={1} />
      <CommissionBadge tier={2} />
      <CommissionBadge tier={3} />
    </div>
    <p>Earn 25% when an owner pays with your code. Anyone who signs up through your link and verifies their email can refer others without subscribing. You earn 10% when their referral pays, then 10% of the direct commission one level further. Renewals count too.</p>
  </section>;
}

function RequestForm({ amount, busy, onCancel, onRequest }: {
  amount: number; busy: boolean; onCancel: () => void; onRequest: (bank: Bank) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onRequest({ bank: String(data.get('bank')), holder: String(data.get('holder')), number: String(data.get('number')) });
  }
  return <form className={styles.card} onSubmit={submit} autoComplete="off">
    <h3>Request {money(amount)}</h3>
    <p>Check the details before sending. Shrimply reviews each request and transfers the money manually.</p>
    <div className={styles.fields}>
      <label>Bank name<input required name="bank" maxLength={80} /></label>
      <label>Account holder<input required name="holder" maxLength={120} /></label>
      <label>Account number<input required name="number" inputMode="numeric" pattern="[0-9]{6,30}" maxLength={30} title="Enter 6 to 30 digits" /></label>
    </div>
    <small>Only the founder can view full bank details after approval. Once closed, the record keeps the bank name and last four digits.</small>
    <div className={styles.line}>
      <button className={styles.primary} disabled={busy}>Send request</button>
      <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function PayoutActions({ row, reload }: { row: Payout; reload: () => void }) {
  const [bank, setBank] = useState<Bank | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!bank) return;
    const hide = () => { setBank(null); setAction(null); };
    const timer = setTimeout(hide, 120000);
    document.addEventListener('visibilitychange', hide);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', hide); };
  }, [bank]);

  async function run(next: Action, note?: string) {
    setBusy(true);
    setError('');
    try {
      const result = await call<Bank>('manageReferralPayout', { id: row.id, action: next, note: note || '' });
      if (next === 'details') setBank(result);
      else reload();
    } catch (error) { setError(message(error)); }
    finally { setBusy(false); }
  }

  return <>
    {bank && <div className={styles.private}>
      <strong>{bank.bank} · {bank.holder}</strong>
      <div>{bank.number}</div>
      <small>Transfer {money(row.amount)} manually. Check your bank for any earlier transfer before paying.</small>
    </div>}
    {action ? <form key={action} className={styles.line} onSubmit={event => {
      event.preventDefault();
      void run(action, String(new FormData(event.currentTarget).get('note') || ''));
    }}>
      {action === 'approve' ? <strong>Approve {money(row.amount)} for manual transfer?</strong> :
        <label>{action === 'reject' ? 'Reason for the referrer' : 'Transfer reference visible to the referrer'}
          <input name="note" maxLength={120} required autoComplete="off" />
        </label>}
      <button disabled={busy} className={styles.primary}>{action === 'approve' ? 'Confirm approval' : action === 'paid' ? 'Confirm money sent' : 'Confirm rejection'}</button>
      <button type="button" disabled={busy} onClick={() => setAction(null)}>Cancel</button>
    </form> : <div className={styles.line}>
      {row.status === 'requested' ? <button className={styles.primary} disabled={busy} onClick={() => setAction('approve')}>Approve</button>
        : <>
          <button disabled={busy} onClick={() => bank ? setBank(null) : void run('details')}>{bank ? 'Hide details' : 'View bank details'}</button>
          <button disabled={busy} className={styles.primary} onClick={() => setAction('paid')}>Record transfer</button>
        </>}
      <button disabled={busy} onClick={() => setAction('reject')}>Reject</button>
    </div>}
    {error && <p role="alert">{error}</p>}
  </>;
}

export default function ReferralPanel({ founder = false }: { founder?: boolean }) {
  const [view, setView] = useState<View>(founder ? 'open' : 'earnings');
  const [filter, setFilter] = useState('');
  const [pages, setPages] = useState<string[]>([]);
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const cursor = pages.at(-1) || null;
  const reload = useCallback(() => {
    setData(null);
    setPages([]);
    setRefresh(value => value + 1);
  }, []);
  function navigate(next: View, code = filter) {
    setFilter(code);
    setView(next);
    setNotice('');
    setRequesting(false);
    reload();
  }
  useEffect(() => {
    let current = true;
    call<Dashboard>('getReferralDashboard', { founder, view, code: filter, cursor })
      .then(result => { if (current) { setData(result); setError(''); } })
      .catch(error => { if (current) setError(message(error)); });
    return () => { current = false; };
  }, [founder, view, filter, cursor, refresh]);

  async function request(bank: Bank, amount: number) {
    setSending(true);
    try {
      await call('requestReferralPayout', { ...bank, amount });
      navigate('payouts');
      setNotice('Payout requested. You can follow its progress below.');
    } catch (error) { setError(message(error)); }
    finally { setSending(false); }
  }
  const summary = data?.summary;
  const available = summary?.available ?? 0;
  const views: View[] = founder && !filter ? ['open', 'earnings', 'payouts', 'accounts'] : ['earnings', 'payouts'];
  return <div className={founder ? styles.admin : undefined}>
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2>{founder ? filter || 'Referral overview' : 'Referrals'}</h2>
        <div className={styles.line}>
          {filter && <button onClick={() => navigate('open', '')}>All referrals</button>}
          {founder && !filter && <form className={styles.line} onSubmit={e => {
            e.preventDefault();
            navigate('earnings', String(new FormData(e.currentTarget).get('code')).trim().toUpperCase());
          }}>
            <input name="code" placeholder="Find a code" aria-label="Find a code" required maxLength={10} />
            <button>Search</button>
          </form>}
          <button disabled={sending} onClick={() => navigate(view)}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status" className={styles.line}><Check size={16} />{notice}</p>}
      {!data && !error && <p role="status">Loading referrals…</p>}
      {data && summary && <>
        {!founder && summary.code && <ShareCode code={summary.code} />}
        {founder && summary.uid && <a href={'/admin?view=user&user=' + encodeURIComponent(summary.uid)}>View referrer account</a>}
        <div className={styles.metrics}>
          <div>Direct referrals<strong>{summary.companies}</strong></div>
          <div>Earned<strong>{money(summary.earned)}</strong></div>
          {summary.held !== undefined && <div>On hold<strong>{money(summary.held)}</strong></div>}
          {summary.available !== undefined && <div className={styles.available}>Available<strong>{money(available)}</strong></div>}
          <div>In review or approved<strong>{money(summary.reserved)}</strong></div>
          <div>Paid out<strong>{money(summary.paid)}</strong></div>
        </div>
        {!founder && <>
          <div className={styles.header}>
            <p>30-day hold per payment · {money(data.minimum)} minimum payout</p>
            {!requesting && <button className={styles.primary} disabled={available < data.minimum || !!summary.reserved}
              onClick={() => setRequesting(true)}>{summary.reserved ? 'Payout in progress' : 'Request payout'}</button>}
          </div>
          {available < 0 && <p>Refunds reduced your balance. Future commissions will cover the difference.</p>}
          {requesting && <RequestForm amount={available} busy={sending} onCancel={() => setRequesting(false)} onRequest={bank => void request(bank, available)} />}
        </>}
        <div>
          <div className={styles.tabs}>{views.map(key => <button key={key} disabled={sending} aria-pressed={key === view} onClick={() => navigate(key)}>{labels[key]}</button>)}</div>
          {!data.rows.length && <p className={styles.empty}>{view === 'earnings' ? 'Confirmed subscription payments will appear here.' : view === 'accounts' ? 'No referral codes yet.' : view === 'open' ? 'No payouts waiting for review or transfer.' : 'No payout requests yet.'}</p>}
          {data.rows.map(row => <article className={styles.row} key={row.id}>
            <div className={styles.header}>
              <div className={styles.line}>
                {founder && <button className={styles.link} onClick={() => navigate('earnings', row.code)}>{row.code}</button>}
                {'commission' in row ? <strong>{row.companyName || 'Company ' + row.alias}</strong>
                  : 'status' in row ? <strong>{row.bank} · •••• {row.last4}</strong>
                    : <strong>{row.companies} direct referrals</strong>}
                {'commission' in row && <CommissionBadge tier={row.tier} />}
                <small>{date(row.createdAt)}</small>
              </div>
              {'commission' in row ? <strong>{money(row.commission)}</strong> :
                'status' in row ? <div className={styles.line}><span className={styles.badge}>{statusText[row.status]}</span><strong>{money(row.amount)}</strong></div>
                  : <strong>{money(row.earned)} earned</strong>}
            </div>
            {'commission' in row ? <>
              <div className={styles.header}>
                <p>{row.first ? 'First payment' : 'Repeat payment'} · {row.planId === 'plus' ? 'Plus' : 'Pro'} · {row.interval === 'cycle' ? '4 months' : row.interval === 'annual' ? 'Annual' : 'Monthly'} · {money(row.amount)}</p>
                <small>{row.review ? 'Refund under review' : row.commission === 0 ? 'Reversed' : row.availableAt > data.now ? 'Available ' + date(row.availableAt) : 'Cleared'}</small>
              </div>
              {!!row.discount && <small>Referral discount {money(row.discount)}</small>}
              {founder && row.sameTeam && <strong>Same-team technician</strong>}
              {founder && row.ownerId && <a href={'/admin?view=user&user=' + encodeURIComponent(row.ownerId)}>View paying owner</a>}
              {!!row.refunded && <small>Reversed payment amount {money(row.refunded)}</small>}
              {founder && <small>Order {row.orderId || row.id} · Company {row.companyId}</small>}
            </> : 'status' in row ? <>
              {founder && row.hasTeamEarnings && <p>This referrer has earned from their own team. Check the owner and technician accounts before approval.</p>}
              <small>Request {row.id}{row.approvedAt && ' · Approved ' + date(row.approvedAt)}{row.closedAt && ' · Closed ' + date(row.closedAt)}</small>
              {row.note && <p>{row.status === 'paid' ? 'Transfer reference' : 'Reason'} · {row.note}</p>}
              {founder && (row.status === 'requested' || row.status === 'approved') && <PayoutActions row={row} reload={reload} />}
            </> : <p>{money(row.reserved)} in progress · {money(row.paid)} paid out</p>}
            {founder && row.uid && <a href={'/admin?view=user&user=' + encodeURIComponent(row.uid)}>View referrer account</a>}
          </article>)}
        </div>
        <div className={styles.line}>
          {cursor && <button onClick={() => { setData(null); setPages(pages.slice(0, -1)); }}>Newer</button>}
          {data.next && <button onClick={() => { setData(null); setPages([...pages, data.next!]); }}>Older</button>}
        </div>
      </>}
    </div>
  </div>;
}
