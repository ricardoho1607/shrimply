import Link from 'next/link';

export interface BillingOrderSelection {
  planId: string;
  planName: string;
  amount: number;
  interval: 'monthly' | 'cycle' | 'annual';
  pondLimit: number;
  monthlyRequests: number;
}

export function reviewPrice(price: number, interval: BillingOrderSelection['interval'], remaining: number) {
  const months = interval === 'annual' ? 12 : interval === 'cycle' ? 4 : 1;
  const discounted = Math.min(remaining, months);
  const discount = Math.round(price * discounted / (5 * months));
  return { discounted, discount, total: price - discount };
}

export default function BillingOrderReview({ companyName, selection, busy, onCancel, onConfirm, referralCode, onReferralChange, discountMonths = 0 }: {
  companyName: string;
  selection: BillingOrderSelection;
  busy: boolean;
  referralCode?: string;
  discountMonths?: number;
  onReferralChange?: (code: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const duration = selection.interval === 'annual' ? '12 months' : selection.interval === 'cycle' ? '4 months' : '1 month';
  const { total, discount, discounted } = reviewPrice(selection.amount, selection.interval, discountMonths);
  const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format;
  return <section aria-labelledby="order-review-title" style={{ border: '2px solid #3282B8', borderRadius: 18, padding: 26, background: '#fff', color: '#163449', maxWidth: 760 }}>
    <p style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.1em', color: '#3282B8', margin: '0 0 8px' }}>COMPANY SUBSCRIPTION · ORDER REVIEW</p>
    <h2 id="order-review-title" style={{ fontSize: 26, margin: '0 0 22px' }}>Review your subscription</h2>
    <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 1fr) 2fr', gap: '12px 18px', fontSize: 15, lineHeight: 1.6, margin: 0 }}>
      <dt>Company</dt><dd style={{ margin: 0, fontWeight: 700, overflowWrap: 'anywhere' }}>{companyName}</dd>
      <dt>Product</dt><dd style={{ margin: 0 }}>Shrimply {selection.planName} (software subscription)</dd>
      <dt>Access period</dt><dd style={{ margin: 0 }}>{duration}, prepaid in full</dd>
      <dt>Includes</dt><dd style={{ margin: 0 }}>{selection.pondLimit} physical ponds · Unlimited team members · {selection.monthlyRequests} total Orson requests/month (daily/weekly limits also apply)</dd>
      {discount > 0 && <>
        <dt>Plan price</dt><dd style={{ margin: 0 }}>{money(selection.amount)}</dd>
        <dt>Referral discount</dt><dd style={{ margin: 0, color: '#126447', fontWeight: 700 }}>−{money(discount)} · 20% off {discounted} {discounted === 1 ? 'month' : 'months'}</dd>
      </>}
      <dt style={{ borderTop: '1px solid #dbe4ea', paddingTop: 16, fontWeight: 800 }}>Total payment</dt><dd style={{ borderTop: '1px solid #dbe4ea', paddingTop: 16, margin: 0, fontWeight: 800, fontSize: 24 }}>{money(total)} <span style={{ fontSize: 12 }}>IDR</span></dd>
    </dl>
    {onReferralChange && (
      <div style={{ display: 'grid', gap: 6, marginTop: 20 }}>
        <label htmlFor="referral-code" style={{ fontSize: 14, fontWeight: 700 }}>Referral code (optional)</label>
        <input id="referral-code" value={referralCode} maxLength={10} disabled={busy} placeholder="Enter a code" autoComplete="off"
          onChange={event => onReferralChange(event.target.value.trim().toUpperCase())}
          aria-describedby="referral-help" style={{ font: 'inherit', color: 'inherit', width: '100%', maxWidth: 280, boxSizing: 'border-box', border: '1px solid #97aeba', borderRadius: 9, padding: '10px 12px' }} />
        <small id="referral-help" style={{ lineHeight: 1.5, color: '#526979' }}>Get 20% off your first 4 paid months. We verify the code before checkout. Your direct referrer earns 25% of each payment, including renewals. Shrimply may also pay two earlier referrers at no extra cost to you.</small>
      </div>
    )}
    <p style={{ background: '#e7f1f8', padding: 16, borderRadius: 10, fontSize: 14, lineHeight: 1.7, margin: '22px 0 16px' }}>This payment is only for your company’s Shrimply subscription. It is not a marketplace purchase, escrow payment or seller payout. Access activates after Midtrans payment confirmation is verified.</p>
    <p style={{ fontSize: 13, lineHeight: 1.7, color: '#526979' }}>No automatic debit. Renewing the same plan extends its active period. Switching paid plans starts a new period, without automatic proration or refund. Review the <Link href="/pricing#subscription-terms" target="_blank" rel="noopener noreferrer">subscription details and support information</Link> before paying.</p>
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
      <button type="button" disabled={busy} onClick={onConfirm} className="btn-primary" style={{ padding: '13px 20px', borderRadius: 10, background: '#0F4C75', color: 'white', border: 0, fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Opening secure checkout…' : 'Continue to Midtrans checkout'}</button>
      <button type="button" disabled={busy} onClick={onCancel} style={{ padding: '13px 20px', borderRadius: 10, background: '#fff', color: '#0F4C75', border: '1px solid #d1dfe8', fontWeight: 700, cursor: 'pointer' }}>Back to plans</button>
    </div>
    <p style={{ fontSize: 12, color: '#526979', margin: '18px 0 0' }}>You will choose an available payment method on Midtrans. No payment is taken by this button.</p>
  </section>;
}
