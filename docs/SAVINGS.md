# Savings, Personal + Family (test yield)

Inspired by the reference Savings screen (**In savings · `$0.00` · `+$0.00 earned on $0.00` · “About 1.2% a year lately” · “What it paid over the last 7 days. It changes, and isn’t a promise.” · Save / Withdraw toggle · big amount input**) and extended with a **Family** pot that pays out to the Kivo wallet on a chosen amount, day and time.

> **Honest status, simulated test yield.** Yield is a test rate (about **1.2% a year lately**), it changes, and it is **not a promise**. No real interest, deposit insurance, investment product or real money is involved. Everything moves **Test Dollars** inside the Kivo wallet ledger. Background payouts while Kivo is closed are **coming soon**; while Kivo is open, a due payout releases automatically on the next tick, or you can tap the clearly-marked **test payout** button.

## Two pots

| Pot | Who can use it | How money moves |
|---|---|---|
| **Personal savings** | Owner wallet only | **Save** from Kivo balance; **Withdraw** any amount back to Kivo balance at any time; earns simulated test yield |
| **Family savings** | Owner saves; family/dependent profiles can **view read-only** | **Save** from Kivo balance; withdrawals happen through the monthly **Family payout plan** into the Kivo wallet to use; earns simulated test yield |

- Owner `/savings` has a **Personal | Family** tab switch, a teal pot card (`In personal savings` / `In family savings`) showing balance, `+$X earned on $Y`, the “About 1.2% a year lately” pill, and a **Test yield · simulated** chip, followed by the caption *“What it paid over the last 7 days. It changes, and isn’t a promise. Test yield only.”* and a 7-day equivalent hint at today’s test rate.
- **Save | Withdraw** big pill toggle (matches the reference) with a large amount input:
  - Save: “Save from your balance · $Kivo balance”, preview “Earn about $X a month at today’s test rate, simulated yield, not a promise.”; refuses amounts above Kivo balance; logs a `savings_deposit` receipt.
  - Personal → Withdraw: “Withdraw to Kivo balance · $X available” + **Use max**; refuses amounts above the pot; logs a `savings_withdraw` receipt.
  - Family → Withdraw: the **Family payout plan** (below).

## Family payout plan (how much, which day/month, what time)

Owner sets:

- **How much each month** (Test Dollars), e.g. `$20.00`
- **Day of each month**, 1st–28th (dropdown)
- **Time**, e.g. `9:00 AM` (time input)

Kivo computes the **next payout** date/time (month, day, year and time shown, e.g. *Dec 25, 2026 · 9:00 AM*) and shows the plan summary. Once set:

- On each payout, up to the plan amount, **capped by the Family savings balance at payout time**, moves from Family savings into the Kivo wallet to use; the rest keeps earning test yield. `Family savings → Kivo wallet` is logged as a `savings_payout` receipt (`mode: 'test'`).
- **Auto payout:** a provider tick (on unlock and every 30s while Kivo is open) accrues yield and, if `now >= nextRunAt` and Family savings has a balance, releases the payout, advances `nextRunAt` to the next month and notifies. If Family savings is empty at the due time, nothing is released and the plan stays due until there is a balance.
- **Release payout now (test):** a clearly-labelled test button that simulates the scheduled payout firing immediately (useful for demos/tests).
- **Edit plan / Remove payout plan.**
- Empty-family release shows: *“Family savings is empty, save something first.”*
- **Coming soon:** background payouts/renewals while Kivo is closed need a backend scheduler; the UI states this plainly.

## Simulated test yield

- Indicative test APY: **1.2% a year lately** (`SAVINGS_TEST_APY_PCT = 1.2` in `src/lib/savings.ts`), variable and not a promise.
- Yield accrues on both pots from elapsed time (`balance × rate × elapsed / year`) whenever Kivo is unlocked and on each savings action/tick.
- **Simulate 30 days** test control: fast-forwards 30 days of simulated yield on the selected pot at today’s indicative rate (e.g. +$0.04 on $40; +$0.02 on $25), clearly labelled as a test control / not real interest.
- Savings receipts show **Mode: Savings · test (simulated)**, a mint note explaining test savings + simulated yield, `$0.00 (test savings, no fee)`, and never claim Fiber settlement.

## Activity & summary

- Transaction types added: `savings_deposit` (−amount), `savings_withdraw` (+amount), `savings_payout` (+amount); all use `mode: 'test'`.
- Activity rows are labelled **SAVINGS** (mint piggy-bank icon) and appear under **All / My Spend**.
- The monthly summary **excludes all savings moves** (plus card top-ups) as internal transfers so deposits/withdrawals/payouts are not double-counted as income or spending.
- Receipt headings: `Moved to savings`, `Withdrawn to Kivo wallet`, `Family payout released`.

## Dependents / household

- Dependent profiles get a **read-only** `/savings` view: Family savings pot card, the family payout plan (if set) with next payout date/time, “Who can move money” note, and a Back to Home button, **no** Personal pot save/withdraw controls, no plan editing, no yield simulation.
- Dependent Home shows a compact **Family savings · read-only** card (`$X saved · +$Y earned (test)`, next payout) linking to `/savings`.
- Context guards block `saveToSavings`, `withdrawFromSavings`, `setFamilyPayoutPlan`, `clearFamilyPayoutPlan`, `releaseFamilyPayoutNow` and `simulateSavingsYield` for dependent profiles (which includes standalone invite wallets).
- Owner Home shows a **Savings · test yield** promo/manage card (`Personal $X · Family $Y`, or the family payout plan summary) linking to `/savings`; owner Me has a **Savings** shortcut.

## Data model & storage

Stored inside the wallet ledger (`kivo.wallet.v3` real / `kivo.wallet.demo.v3` demo; synced across tabs by `storage` events):

```ts
interface SavingsBucket { balanceUsd: number; earnedUsd: number; lastAccruedAt: string; }
interface FamilyPayoutPlan {
  amountUsd: number; dayOfMonth: number; time: string; // "HH:MM" local
  nextRunAt: string; lastRunAt?: string; createdAt: string;
}
interface SavingsState { personal: SavingsBucket; family: SavingsBucket; familyPlan: FamilyPayoutPlan | null; }
```

`WalletData.savings` is normalised for existing wallets (missing savings → empty pots, `familyPlan: null`).

## Code map

- `src/lib/savings.ts`, constants, types, `emptySavings`, `ordinal`, `formatPayoutTime`, `formatPayoutDate/Time`, `nextPayoutAt`, `accrueSavings`, `projectedYield`, `sevenDayEquivalent`.
- `src/context/WalletContext.tsx`, `savings`, `saveToSavings`, `withdrawFromSavings`, `setFamilyPayoutPlan`, `clearFamilyPayoutPlan`, `releaseFamilyPayoutNow`, `simulateSavingsYield`, `tickSavings` + 30s automation effect, normalisation/persistence.
- `src/app/savings/page.tsx`, owner Personal/Family savings UI, teal pot card + sleeping coin, Save/Withdraw toggle, payout plan form/summary, test yield control, savings activity; dependent read-only view.
- `src/components/DependentHome.tsx`, `src/app/page.tsx`, `src/app/me/page.tsx`, family savings read-only entry, owner Home promo + Me shortcut.
- `src/components/ReceiptModal.tsx`, `src/components/TxRow.tsx`, `src/app/activity/page.tsx`, test-savings receipts, SAVINGS labels, summary exclusions.

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

Playwright (`savings-test.mjs`), local live-mode app + demo, **all 12 sections passed with zero page/console errors** and **zero `/api/fiber/pay` calls**:

- Savings landing: teal pot card ($0.00 / +$0.00 earned), ~1.2% pill, disclaimer, Personal/Family + Save/Withdraw controls.
- Faucet $100 → personal Save $150 refused (not enough Kivo balance) → Save $40 → receipt “Moved to savings” labelled `Savings · test (simulated)` (not Fiber); storage Kivo $60 / Personal $40.
- **Simulate 30 days** → +$0.04 test yield on $40.04 (storage earned ≈ $0.0395).
- Personal Withdraw $15 → receipt “Withdrawn to Kivo wallet”; Kivo $75 / Personal ≈ $25.04.
- Family Save $30 → Kivo $45 / Family $30.
- Family payout plan: $20, 25th, 09:00 → next payout **Dec 25, 2026 · 9:00 AM** saved.
- **Release payout now (test)** → receipt “Family payout released”; Kivo $65 / Family ≈ $10; next payout advanced; then remaining ≈$10 released → Kivo $75 / Family $0; next attempt shows *“Family savings is empty, save something first.”*; plan removed → form returns.
- Activity: savings rows labelled SAVINGS; summary net **+$100.00** and money out **−$0.00** (internal moves excluded, not +$75 / −$70 / $145).
- Dependent: read-only view (no Personal controls, no Simulate 30 days, no amount input); Family savings card on dependent home; zero Fiber pay calls.
- Demo: save $25 from $45 → Simulate 30 days (+$0.02) → save $10 Family → plan $5/25th/09:00 → force due time in demo storage & reload → auto tick released **$5 to Kivo** (Kivo $15, Family ≈$5), logged `savings_payout` with `lastRunAt`; demo storage only.
