# Kivo Dollar Card (test) & subscriptions

A virtual **Dollar Card for subscriptions** (DSTV, Netflix, Spotify and more) inspired by the reference concept, **Top up from Kivo**, **Up to $150 a day**, **Freeze in one tap**, **One ID check**, **Get my card**, *Kivo covers the card fee*, *your main balance stays in your Kivo wallet*.

> **Honest status, coming soon.** Kivo has **no card issuer or card network partner yet**. The Dollar Card is therefore an explicit **TEST CARD in both the demo wallet and the live app**:
> - Top-ups and card payments are **simulated Test Dollar ledger entries**. They are **not** real card charges and are **never** Fiber payments.
> - Real virtual card issuing with a licensed partner is **coming soon**, stated on the landing page, the issued card, the receipts and the top-up/subscription sheets.
> - Automatic background renewals and real merchant billing are also **coming soon**. Today a subscription is paid in one tap per cycle with the test card.

## Feature map (reference → Kivo)

| Reference feature | Kivo implementation |
|---|---|
| Card hero / "dollars anywhere" | Butter-yellow **Kivo Dollar Card** visual (`DollarCardVisual`) marked **Test card**, hidden card number (`•••• •••• •••• ••••` before issue) and "Issuer coming soon" |
| **Top up from Kova/Kivo** | **Top up from Kivo** sheet: moves Test Dollars from Kivo balance to the card ledger with quick presets ($10/$25/$50/$100) or custom amount; refuses cleanly if Kivo balance is too low |
| **Up to $150 a day** | Card daily limit `$150.00`; meter shows spent today / left today; a charge that would exceed the day's limit is refused |
| **Freeze in one tap** | **Freeze card / Unfreeze card** button; frozen card shows a FROZEN overlay and every subscription charge is refused until unfrozen |
| **One ID check** | **One ID check** sheet: name on card + simulated one-tap test check ("no documents, no real KYC, no issuer") → issues the test card |
| **Get my card** | Landing CTA → ID check → test card issued (`last4`, expiry, CVV `123` test only, `idVerified: true`, `balanceUsd: 0`, `dailyLimitUsd: 150`) |
| "Virtual card with our partner Nuvion / Kova covers the card fee / main balance stays in your wallet" | Replaced honestly with: **no issuer partner yet, real card issuing with a licensed partner is coming soon**; card fee `$0.00` on the test card; Kivo balance stays in the Kivo wallet until you top up |
| Subscriptions like DSTV | Subscription catalog + **My subscriptions** list (see below) |

## Subscription catalog (sample monthly Test Dollar prices)

Not live merchant tariffs, illustrative Test Dollar amounts for the test card.

| Plan | Provider | Monthly | Category |
|---|---|---|---|
| DSTV Compact | DSTV | $24.99 | TV |
| DSTV Premium | DSTV | $44.99 | TV |
| GOtv Max | GOtv | $12.99 | TV |
| Netflix Standard | Netflix | $15.49 | Streaming |
| Showmax Entertainment | Showmax | $8.99 | Streaming |
| YouTube Premium | YouTube | $13.99 | Streaming |
| Spotify Family | Spotify | $16.99 | Music |
| Apple Music Family | Apple Music | $10.99 | Music |

Flow: tap a plan → **Pay with test card** sheet (plan, price, pay-from card, card balance, daily limit left, next due date) → **Pay $X with test card** → receipt opens. On success the plan is saved in **My subscriptions** with the next due date (+1 month) and the card balance is reduced. **Pay now with card** charges an existing subscription again; **Remove** deletes the plan. Plans can be added and paid in both demo and real/live wallets.

## Card checks (before a simulated charge)

Run in `WalletContext.paySubscription`:

1. Card exists and the simulated ID check is complete.
2. Card is **not frozen** → otherwise `Blocked: Kivo Dollar Card is frozen, unfreeze it in one tap.`
3. `spentToday + amount ≤ $150.00` → otherwise `Blocked: Exceeds your $150.00 daily card limit ($X left today).`
4. `card.balanceUsd ≥ amount` → otherwise `Blocked: Card balance is too low ($X available), top up from Kivo balance.`

Refusals move `$0.00`, are logged as `card_spend` receipts with `status: 'refused'`, and appear under Activity → Refused. Settled charges are logged as `card_spend` with `mode: 'test'`; top-ups are logged as `card_topup` with `mode: 'test'`.

Top-up checks: owner only, card exists, amount `> 0`, amount `≤ Kivo balance`. A successful top-up subtracts from `balanceUsd` (Kivo wallet) and adds to `card.balanceUsd`, logging `card_topup` (−amount) with `mode: 'test'`.

## Receipts & Activity

- Receipts for card top-ups and card payments show **Test card · simulated**, card last-4, `$0.00 (test card, no fee)`, and the disclosure: *"No real card network, no real charge, and not a Fiber payment. Real card issuing with a licensed partner is coming soon."*
- A card receipt **never** shows *Live Fiber Testnet, settled over Fiber channels*, even when the app is running in live Fiber mode. In live mode, card operations make **zero `/api/fiber/pay` requests**.
- Activity rows are labelled **TEST CARD**; the monthly summary counts settled `card_spend` as money out and **excludes `card_topup`** (an internal move from Kivo balance to the card ledger) so top-ups are not double-counted.
- Owner **My Spend** filter includes card activity; dependent Activity remains scoped to the dependent's allowance key and never shows owner card activity.

## Access control

- `/card` is owner-only. Dependent profiles see a guard card ("Kivo Dollar Card is managed by {ownerName}") and no top-up, freeze, ID-check or subscribe actions. Standalone invited wallets see a guard card too.
- Context guards also refuse card operations when the active profile is dependent or standalone (which is always dependent).
- Home shows a Dollar Card promo/manage entry for owners; Me shows a **Kivo Dollar Card** shortcut for owners.

## Data model & storage

All card state lives inside the existing wallet ledger (`WalletData`, persisted to `kivo.wallet.v3` for real wallets / `kivo.wallet.demo.v3` for demo, synced across tabs by the `storage` event listener):

```ts
interface DollarCard {
  id: string; last4: string; expiry: string; cvv: string; holderName: string;
  balanceUsd: number; dailyLimitUsd: number; frozen: boolean; idVerified: boolean; createdAt: string;
}
interface CardSubscription {
  id: string; serviceId: string; provider: string; name: string;
  amountUsd: number; cadence: 'monthly'; nextDueAt: string; lastPaidAt?: string; createdAt: string;
}
```

- `WalletTransaction.type` adds `card_topup | card_spend`; `WalletTransaction.mode` is now `'live' | 'sandbox' | 'test'`.
- `docs/DOLLAR_CARD.md` is the reference for reviewers/judges.

## Code map

- `src/lib/card.ts`, card/subscription types, catalog, `CARD_DAILY_LIMIT_USD = 150`, `addOneMonth`, provider marks.
- `src/context/WalletContext.tsx`, `card`, `subscriptions`, `cardSpentTodayUsd`, `cardRemainingTodayUsd`, `issueCard`, `topUpCard`, `setCardFrozen`, `paySubscription`, `removeSubscription`, normalisation/persistence.
- `src/components/DollarCardVisual.tsx`, the butter-yellow test card visual (issued/unissued/frozen).
- `src/app/card/page.tsx`, landing, ID check sheet, issued card, top-up sheet, subscription sheet, My subscriptions, catalog, owner guard.
- `src/components/ReceiptModal.tsx`, `src/components/TxRow.tsx`, `src/app/activity/page.tsx`, test-card receipts, labels, summary handling.
- `src/app/page.tsx`, `src/app/me/page.tsx`, owner entry points.

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

Playwright script (local live-mode app + demo): all 14 steps passed with zero page/console errors:

- Live-mode onboarding → Home card promo → landing feature pills + coming-soon disclaimers → simulated ID check issues test card.
- Top-up with $0 Kivo balance refused with clear message → faucet +$25 → top up $25 → receipt "Card topped up" labelled **Test card · simulated** (not Fiber).
- DSTV Compact $24.99 paid with test card → receipt "Paid with test card" + coming-soon note; subscription saved; card balance $0.01.
- "Pay now with card" with $0.01 balance refused (`Card balance is too low`), logged, $0.00 moved.
- Top up again → freeze card in one tap → pay refused (`Kivo Dollar Card is frozen`), logged, $0.00 moved → unfreeze restores.
- Remove subscription; Activity shows card receipts labelled TEST CARD, summary money out $24.99 (not $74.99), top-ups excluded.
- Reload persistence; live Fiber badge still shown; **zero `/api/fiber/pay` requests**.
- Dependent `/card` guard verified.
- Demo mode: same card flow works in `kivo.wallet.demo.v3` only; $150/day limit enforced (after $24.99 + 2 × $44.99 = $114.97 settled today, the next $44.99 is refused over the daily limit).
