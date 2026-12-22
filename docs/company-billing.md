# Company billing

Shrimply subscriptions belong to a company. Team-member count is never used for billing.

| Plan | Physical ponds | Orson per month | Chat per day | Projections | Price |
| --- | ---: | ---: | ---: | ---: | --- |
| Free | 10 | 60 | 3 | 1/week | Free |
| Plus | 30 | 300 | 10 | 2/day | Rp150,000 monthly, Rp500,000 per 4 months, Rp1,500,000 yearly |
| Pro | 100 | 750 | 20 | 5/day | Rp450,000 monthly, Rp1,500,000 per 4 months, Rp4,500,000 yearly |
| Enterprise | Custom | Custom | Custom | Custom | Contact Shrimply |

Only physical ponds count toward the pond allowance. New production cycles reuse the same physical pond and do not increase the count. A downgrade never deletes existing data; it only prevents creating ponds above the new allowance.

The current plans differ by pond capacity, Orson allowance, and support level. Existing farm tools remain controlled by staff permissions rather than by subscription tier.

## Midtrans setup

1. Store the Midtrans server key as the Firebase secret `MIDTRANS_SERVER_KEY`.
2. Keep `MIDTRANS_IS_PRODUCTION=false` for sandbox testing. Set it to `true` only with the production server key.
3. In Midtrans, set the payment notification URL to `https://us-central1-investashrimp-5d9e5.cloudfunctions.net/midtransBillingWebhook`.
4. Deploy the billing functions and Firestore rules together. The web checkout will remain unavailable until the secret and webhook are configured.

Payments are prepaid. Paid-plan renewal is started from Web Settings → Billing & Plans. The mobile app shows the company plan and usage. Its Upgrade button opens web billing.

## Subscription referrals

Signed-in users get a permanent code in Settings → Referrals on the app or web. Technicians can also invite their farm owner from Find Company before joining. The app shares the code and a personal link and shows earnings. Payout requests and bank details stay on the website. Balances refresh when the user returns to the app.

Share links point to `https://www.shrimplytech.com/auth/join?ref=CODE`. Open the link and sign up or sign in using the same browser. The browser holds the code until sign-in. The server saves the first valid invitation for that account, including while it awaits email verification. Setup and changing devices after the save do not lose the referral. Only the company owner can confirm the first paid order. The review fills the code automatically. The owner can change or remove it before paying. After the first verified production activation, the company cannot change or add a referrer. An abandoned checkout does not consume the offer.

The owner and referrer must have separate verified email accounts. Gmail and Googlemail dots and plus tags are treated as the same inbox. The server checks Firebase Auth identities and account status. A technician on the same team can earn, while the owner and other team members cannot. Review same-team entries in Admin → Referrals → Commissions. Open requests flag accounts with a history of same-team commissions. Check the paying owner and the referrer before approving. Separate inboxes alone do not prove that two accounts belong to different people.

A referred company gets 20% off its first four paid months, counted across Plus and Pro and plan changes. Each order discounts only the remaining eligible portion of its prepaid term, rounded to the nearest rupiah. Plus costs Rp120,000 for each eligible monthly payment, Rp400,000 for a full eligible four-month cycle or Rp1,400,000 for a first annual payment. Renewals use the remaining months automatically. The server computes and checks the amount. Refunds do not refill the discount. If an overlapping payment would exceed the limit or a first discounted referral becomes ineligible before settlement, the order is marked `requiresRefundReview` with `activationSkipped: referral-conflict`. Review and refund manually. The conflicting order grants no access or commission. A disabled referrer earns no new commissions. An already linked company's remaining discount continues.

Each eligible Midtrans payment can earn up to three commissions. For example, A refers B, B refers C and C refers D. Each owner has paid using the previous person's code. When D pays Rp150,000 after any discounts, Shrimply keeps Rp93,750 before fees, taxes and costs.

| Badge | Recipient | Calculation | Commission |
| --- | --- | --- | ---: |
| Direct | C | 25% of D's payment | Rp37,500 |
| Second level | B | 10% of D's payment | Rp15,000 |
| Third level | A | 10% of C's direct commission, paid by Shrimply | Rp3,750 |

Round each commission down to whole rupiah. Signing up never pays a commission. An invitation opened before signup and saved in the original Firebase signup session establishes an upstream link once the account has a verified email. This works for technicians and consultants without a paid plan. The server checks the signed authentication time against the Auth account creation time, allowing five seconds of timestamp skew. This compares identity timestamps, not the time spent verifying email. Older invitations without signup evidence and later sign-ins remain checkout suggestions only.

The earliest confirmed direct referral for a paying owner takes precedence over the signup link, even if they own several companies. A fully reversed or disputed first payment needs another valid payment on the same link to qualify. It cannot fall back to a different inviter. The chain stops at a missing, ineligible or repeated recipient, including a repeated mailbox. A payer cannot earn on their own payment.

Renewals, plan changes and later returns to a paid plan use the same company link. Each payment checks the eligible chain at settlement. Existing direct referrals count for future payments. Past payments keep their original recipients. Only direct referrals count toward the number of companies. The direct earning uses the order ID. Indirect earnings append `-tier2` or `-tier3` to that ID. Older entries without a tier are direct.

Refunds and chargebacks recalculate the commissions for the original recipients from the remaining payment. A partial reversal without a usable cumulative amount puts the earning under review with zero available commission until a verified update supplies the amount. A refund after payout offsets future commissions.

Each payment clears after 30 days. From Rp100,000, a user with a verified email can request the full available balance with bank name, account holder and account number. Only one request can be open. Company names are hidden from referrers.

In Admin → Referrals, search by code or open the referrer account. Approve a request, reveal the bank details and check the amount and transfer history before paying manually. Record the transfer reference after sending the money. Rejection requires a reason and releases the balance. The user sees the reference or reason. Approval, viewing bank details and closing the request create audit entries. Closing deletes the separate bank details document and keeps only the bank name and final four digits in payout history.

All referral data is server-managed. The existing Firestore catch-all denies direct client access. For release, the three referral indexes in `firestore.indexes.json` must be ready. The affected functions are `saveReferralInvite`, `getReferralDashboard`, `requestReferralPayout`, `manageReferralPayout`, `getCompanyBillingSummary`, `createMidtransPlanPayment` and `midtransBillingWebhook`. Update the backend before publishing the web client. No production accounts need backfilling.

Run local payment and permission tests with simulated Midtrans responses using the Firestore emulator.

```sh
npx firebase emulators:exec --project demo-shrimply-referrals --config firebase.orson-agent-test.json --only firestore "node --test functions/referrals.emulator.test.cjs"
```

## Lifetime promises to existing companies

The owner confirmed lifetime free access, unlimited physical ponds, unlimited team members and unlimited Orson requests for **every company already present**. This is a private complimentary entitlement, not a fourth public paid plan.

- Fixed cohort cutoff: **2026-09-09 14:28:43 UTC** (September 10 in Melbourne), using Firestore's immutable document `createTime`, not the editable `createdAt` field.
- **20 company grants were saved** in production under `companies/{companyId}/subscriptionGrants/current`. Each records the cutoff, original company creation time, source, status and server grant timestamp. No expiry is set.
- New companies created after the cutoff start on Free. Additional staff joining a grandfathered company share that company's lifetime benefits; creating another company does not inherit the grant.
- The server resolves this grant before paid-plan expiry or legacy fallback. Midtrans checkout and downgrades are disabled for lifetime companies. A previously opened checkout settling after a grant is recorded with `requiresRefundReview: true`; refund handling is manual, never automatic.
- Orson daily, weekly and monthly subscription quotas are unlimited, with usage/cost tracking retained. Provider, security and technical safeguards remain; this is not a hidden Pro quota.
- Companies without a lifetime grant retain the previous temporary Early access behavior (where eligible) through November 5, 2026. The 20 granted companies **do not fall back to Free** on that date.

The grants are separate from `entitlements/current`, so delayed payment webhooks, renewal processing and expiry jobs cannot overwrite them. Client writes to grants are denied, including company owners. Grant/revocation changes require a deliberate server-side administrative operation.

## Pond integrity and rollout

All new production cycles must reference a registered physical pond in the same company, using its name and block, with its active-cycle pointer saved atomically. An active physical pond cannot be deleted or reassigned to a second active cycle. Starting another cycle reuses the slot; it does not consume another pond allowance. Firestore deletion events are deduplicated so retries cannot free extra slots.

Mobile normal/enterprise cycle starts, detail-screen restarts, offline create retries and both web cycle-start paths now preserve the canonical physical ID. Legacy observation edits remain available. Invalid/ambiguous links fail with a repair message instead of silently inventing a physical pond.

**36 unambiguous legacy links were repaired in production**, changing only `physicalPondId`; observations, harvests and financial history were not rewritten. Two ended records belonging to deleted physical ponds remain archived and unchanged. To restart those deleted ponds, register the physical pond first.

Administrative scripts (dry-run by default; `--apply` performs the writes):

```sh
node scripts/company-billing-admin.cjs --project=investashrimp-5d9e5 --before=2026-09-09T14:28:43Z
node scripts/backfill-physical-pond-links.cjs --project=investashrimp-5d9e5 --before=2026-09-09T14:28:43Z
```

Use the existing Firebase CLI operator login. Never change the cutoff on a rerun. Grant writes are create-only; repairs reject ambiguity and use transactions to protect live edits. Neither script deploys code or changes payment credentials.

The data preparation above is complete, but **the new enforcement and lifetime UI are not live until deployment**. Deploy the updated backend (billing and Orson grant resolution), publish the updated web/mobile cycle writers, then enable the matching rules. Firebase deployment requires separate explicit authorization; SHIPALL alone does not cover it. Older app versions that omit physical IDs must update before the strict rules go live.
