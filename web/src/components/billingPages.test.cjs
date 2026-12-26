const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { publicPlanCatalog } = require('../../../functions/shared/companyPlans');

function component(name, mocks = {}) {
  const filename = path.join(__dirname, name);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const source = new Module(filename, module);
  source.filename = filename;
  source.paths = Module._nodeModulePaths(__dirname);
  const requireOriginal = source.require.bind(source);
  source.require = specifier => {
    if (specifier === '@/lib/appDialogs') return require('../lib/appDialogs.ts');
    if (specifier === '@/lib/userError') return require('../lib/userError.ts');
    if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
    if (specifier.endsWith('.css')) return new Proxy({}, { get: (_, key) => String(key) });
    if (specifier === './landing/publicRoutes') return require('./landing/publicRoutes.ts');
    if (specifier === '@/config/site') return { GOOGLE_PLAY_URL: 'https://play.google.com/store/apps/details?id=com.shrimply.tech.investashrimp' };
    if (specifier === 'next/link') return ({ prefetch, children, ...props }) => React.createElement('a', props, children);
    return requireOriginal(specifier);
  };
  source._compile(compiled, filename);
  return source.exports.default;
}

test('lifetime companies see unlimited usage and no purchase, renewal or downgrade choices', () => {
  const summary = { companyName: 'Lifetime company', entitlements: { planId: 'lifetime', planName: 'Lifetime free', pondLimit: null, orson: { monthlyTotal: null } },
    usage: { physicalPonds: 101, orsonMonthly: 9000 }, plans: publicPlanCatalog(), intervals: [], canManageBilling: true, payments: [] };
  let stateIndex = 0;
  const Billing = component('CompanyBillingPanel.tsx', {
    react: { ...React, useEffect: () => {}, useCallback: fn => fn, useState: initial => [stateIndex++ === 0 ? summary : initial === true ? false : initial, () => {}] },
    '@/lib/referralInvite': { syncInvite() {} }, '@/lib/firebase': { app: {} }, '@/lib/regionalCallable': {}, 'firebase/functions': {}, './BillingOrderReview': () => null,
  });
  const html = renderToStaticMarkup(React.createElement(Billing, { companyId: 'company' }));
  assert.match(html, /Lifetime free/);
  assert.match(html, /101 \/ Unlimited/);
  assert.match(html, /9000 \/ Unlimited/);
  assert.match(html, /No payment or renewal is required/);
  assert.doesNotMatch(html, /Review subscription|Review renewal|Move to Free|Current access ends|Enterprise/);
});

test('public prices render the backend catalogue in both languages without company data', () => {
  const Pricing = component('PricingPage.tsx', {
    './Navbar': () => React.createElement('nav', { lang: 'en' }),
    './NavbarID': () => React.createElement('nav', { lang: 'id' }),
  });
  for (const locale of ['en', 'id']) {
    const html = renderToStaticMarkup(React.createElement(Pricing, { locale }));
    for (const plan of publicPlanCatalog()) {
      assert.ok(html.includes(`>${plan.name}<`));
      assert.ok(html.includes(String(plan.pondLimit)));
      assert.ok(html.includes(new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(plan.prices.monthly)));
    }
    assert.match(html, locale === 'en' ? /Up to 10 physical ponds/ : /Hingga 10 kolam fisik/);
    assert.match(html, locale === 'en' ? /Built to grow with your farm/ : /Dibuat untuk tumbuh bersama tambak Anda/);
    assert.match(html, new RegExp(`<nav lang="${locale}"`));
    assert.match(html, locale === 'en' ? /New companies start on Free/ : /Perusahaan baru mulai dengan paket Free/);
    assert.equal((html.match(new RegExp(`href="/auth/join\\?lang=${locale}"`, 'g')) || []).length, 1);
    for (const plan of ['Plus', 'Pro']) {
      assert.match(html, new RegExp(`href="#payment">${locale === 'en' ? 'How to upgrade to' : 'Cara beralih ke'} ${plan}</a>`));
    }
    assert.match(html, /shrimply\.tech@gmail\.com/);
    assert.match(html, /subscription-terms/);
    assert.match(html, /href="\/privacy"/);
    assert.doesNotMatch(html, /Mid-server-|Mid-client-/);
  }
});

test('order review explicitly shows the company, full price, period and subscription scope', () => {
  const Review = component('BillingOrderReview.tsx');
  const html = renderToStaticMarkup(React.createElement(Review, { companyName: 'Test Farm', selection: { planId: 'plus', planName: 'Plus', amount: 500000, interval: 'cycle', pondLimit: 30, monthlyRequests: 300 }, busy: false, onCancel() {}, onConfirm() {} }));
  assert.match(html, /Test Farm/);
  assert.match(html, /4 months/);
  assert.match(html, /500\.000/);
  assert.match(html, /prepaid in full/);
  assert.match(html, /not a marketplace purchase/);
  assert.match(html, /No automatic debit/);
  assert.match(html, /Back to plans/);
  assert.match(html, /Continue to Midtrans checkout/);
});

test('web checkout requires an order review and does not infer paid status from URL parameters', () => {
  const source = fs.readFileSync(path.join(__dirname, 'CompanyBillingPanel.tsx'), 'utf8');
  assert.match(source, /setSelectedPlan\(plan\)/);
  assert.match(source, /onConfirm=\{\(\) => void changePlan\(selectedPlan\)\}/);
  assert.match(source, /summary\.canManageBilling/);
  assert.doesNotMatch(source, /transaction_status|status_code|URLSearchParams/);
});

test('a first referral shows the full price, discount and amount due. Annual renewals only discount remaining months', () => {
  const Review = component('BillingOrderReview.tsx');
  const props = {
    companyName: 'Demo Farm', busy: false, onCancel() {}, onConfirm() {},
    selection: { planId: 'plus', planName: 'Plus', amount: 150000, interval: 'monthly', pondLimit: 30, monthlyRequests: 300 },
  };
  const eligible = renderToStaticMarkup(React.createElement(Review, { ...props, referralCode: 'A01B23C45D', discountMonths: 4, onReferralChange() {} }));
  assert.match(eligible, /Referral code \(optional\)/);
  assert.match(eligible, /A01B23C45D/);
  assert.match(eligible, /150\.000/);
  assert.match(eligible, /25%/);
  assert.match(eligible, /30\.000/);
  assert.match(eligible, /120\.000/);
  const renewal = renderToStaticMarkup(React.createElement(Review, { ...props, discountMonths: 3,
    selection: { ...props.selection, amount: 1500000, interval: 'annual' } }));
  assert.match(renewal, /20% off 3 months/);
  assert.match(renewal, /1\.425\.000/);
  assert.doesNotMatch(renewal, /Referral code/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Review, props)), /Referral code/);
});

test('commission history labels older direct payments and distinguishes both indirect rates', () => {
  const data = {
    summary: { code: 'A123BC45EF', companies: 1, earned: 56250, held: 56250, paid: 0, reserved: 0 },
    rows: [undefined, 2, 3].map((tier, i) => ({
      id: 'item-' + i, tier, alias: 'ABC' + i, planId: 'plus', interval: 'monthly', amount: 150000,
      createdAt: 1, availableAt: 100, commission: [37500, 15000, 3750][i],
    })),
    minimum: 100000, now: 5,
  };
  let stateIndex = 0;
  const Panel = component('ReferralPanel.tsx', {
    react: { ...React, useEffect: () => {}, useState: initial => [stateIndex++ === 3 ? data : initial, () => {}] },
    '@/lib/firebase': { app: {} }, 'firebase/functions': {},
  });
  const html = renderToStaticMarkup(React.createElement(Panel));
  const rows = html.match(/<article[\s\S]*?<\/article>/g);
  assert.equal(rows.length, 3);
  assert.match(rows[0], /Direct · 25%.*Rp37\.500/);
  assert.match(rows[1], /Second level · 10%.*Rp15\.000/);
  assert.match(rows[2], /Third level · 10% of direct commission.*Rp3\.750/);
  assert.match(html, /Direct referrals/);
});

test('a signup referral survives a retry and a signed-in visit only offers a checkout discount', async () => {
  const { loadModule } = require('../../../scripts/test-module.cjs');
  const auth = { currentUser: null };
  const saved = new Map();
  const calls = [];
  const open = () => loadModule('web/src/lib/referralInvite.ts', {
    './firebaseApp': { app: {} },
    './firebaseAuth': { auth },
    'firebase/functions': {
      getFunctions() {},
      httpsCallable: () => async data => {
        calls.push({ ...data });
        if (calls.length === 1) throw new Error('offline');
      },
    },
  }, { localStorage: {
    getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key),
  } });
  const invite = open();
  const code = '012345ABCD';
  invite.rememberInvite(code);
  auth.currentUser = { uid: 'tech' };
  invite.rememberInvite(code);
  await assert.rejects(invite.syncInvite(), /offline/);
  auth.currentUser = { uid: 'other' };
  await open().syncInvite();
  assert.equal(calls.length, 1);
  auth.currentUser = { uid: 'tech' };
  const retry = open();
  retry.rememberInvite(code);
  await retry.syncInvite();
  assert.deepEqual(calls, Array(2).fill({ recipient: 'tech', code, signup: true }));
  assert.equal(saved.size, 0);
  auth.currentUser = { uid: 'existing' };
  invite.rememberInvite(code);
  await invite.syncInvite();
  assert.deepEqual(calls[2], { recipient: 'existing', code, signup: false });
  assert.equal(saved.size, 0);
});
