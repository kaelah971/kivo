# Fiber wallet addresses & shop balance

Inspired by the reference profile screen (**name · Member since · “Your address on …” · network chip · short address like `0x9C71…525c` · Copy · QR code · Payments / People / Moved stats**).

> **Honest status, test addresses.** Every Kivo wallet and shop gets a **generated Fiber-style address** in compressed secp256k1 public-key format: `0x02…` / `0x03…` + 64 hex chars (33 bytes), shown short as `0x028b…cc16`. The reference's `0x` address format and the native Fiber node identity format match.
>
> In this hackathon build these addresses are **generated test addresses** for display/QR/copy on your wallet or shop, they are **not yet backed by per-user Fiber nodes/channels or spendable private keys**. Live Fiber payments still route through Kivo's local `fnn` nodes. Real per-user Fiber nodes, receiving and channels are coming soon. This is stated under the address card on Me and the shop page.

## Where addresses appear

| Surface | What it shows |
|---|---|
| **Me → You card** | Avatar initials + name, `Member since Dec 2026`, **Your address on Fiber** (label, `Fiber Testnet` chip, short `0x….…....`, **Copy** button), **QR code** of the full address, and 3 stat tiles: **Payments · Keys · Moved**. Below it: the Passkey & lock card as before. Dependent profiles on a shared ledger see **Household address on Fiber** and stats scoped to their own key; standalone invited wallets see their own address. |
| **Pay → Receive** | Below “Your Kivo Code”: **Your wallet address on Fiber** card with `Fiber Testnet` chip, short address, **Copy address** button and QR. |
| **Shop → Today** | **Shop address on Fiber** card (owner + helper): `Fiber Testnet` chip, short address, **Copy shop address** and QR; note that till/stall payments on this device credit the shop balance and real per-shop Fiber receiving is coming soon. Also listed in Shop → More → Shop status. |
| **Shop → More** | Shop address short form in status rows; shop balance + withdrawal destination rows. |

- **Copy** copies the **full** 0x address to the clipboard (tested in Playwright with clipboard permissions); the QR encodes the full address.
- **Every signup gets an address**: fresh onboarding (`createWallet`), demo wallet, and invited dependent wallets (`acceptInvite` standalone) all generate distinct addresses; shops generate a separate address when opened. Existing stored wallets normalise with a generated address on unlock.
- **Stats** (Me You card):
  - owner: **Payments** = settled payment transactions (`send`, `allowance_spend`, `agent_spend`, `card_spend`, `shop_sale`), **Keys** = number of spending keys, **Moved** = sum of their absolute settled amounts;
  - dependent: same but scoped to transactions on their own allowance key (Keys = 1).

## Shop balance & withdrawal to main Kivo balance

- Each shop has its **own balance** (`shop.balanceUsd`) separate from the main Kivo balance (`balanceUsd`).
- **Till sales credit the shop balance**, not the main Kivo balance (`shop_sale` settled; receipt: “Test shop sale, simulated customer payment credited to your shop balance in Test Dollars. Withdraw it to your main Kivo balance anytime.”).
- **Withdraw shop balance → main Kivo balance** (owner only):
  - Shop → Today → **Shop balance** card → **Withdraw to Kivo** (disabled while `$0.00`).
  - Sheet “Withdraw to Kivo balance”: Shop balance / Main Kivo balance tiles, amount input (defaults to full shop balance), live preview “Main Kivo balance after: $X”, **Use full balance**, and **Withdraw $X to Kivo balance**.
  - Checks: owner only (terminals/helpers and plain dependents are blocked in context and UI), shop exists, amount `> 0`, `amount ≤ shop.balanceUsd` (clear error otherwise).
  - Success: `shop.balanceUsd −= amount`, owner `balanceUsd += amount`, logs a `shop_withdraw` tx (`amountUsd: +amount`, `mode: 'test'`), receipt **Shop balance withdrawn** (“Test shop withdrawal, moved Test Dollars from your shop balance to your main Kivo balance. No real customer payment, real money or Fiber payment is involved…”).
- **Terminals/helpers cannot withdraw** the shop balance or see the Withdraw button / Shop balance card (context guard returns “Only the shop owner can withdraw the shop balance.”).
- **Activity:** `shop_withdraw` rows labelled **SHOP** (title `Shop balance → Kivo wallet`). Settled `shop_sale` counts as money in; `shop_withdraw` is excluded from the summary as an internal move so withdrawals are not double-counted. Refused sales remain excluded.
- **Zero `/api/fiber/pay` calls** for shop sales, withdrawals and addresses.

## Data model

```ts
// WalletData
address: string;        // "0x02…"/"0x03…" (66 hex chars), generated per wallet
createdAt: string;      // ISO timestamp for "Member since …"

// ShopState
balanceUsd: number;     // shop balance (Test Dollars)
address: string;        // generated per shop (separate from wallet address)
```

Normalisation: `isValidFiberAddress` checks `/^0x0[23][0-9a-f]{64}$/`; missing/invalid addresses generate a new one (persisted on next unlock/write). `src/lib/address.ts` exposes `generateFiberAddress`, `isValidFiberAddress`, `shortAddress` (`0x9C71…525c`), `memberSinceLabel`.

## Code map

- `src/lib/address.ts`, address generation/validation/short form/member-since label.
- `src/context/WalletContext.tsx`, `address` + `createdAt` on `WalletData`, `walletAddress`/`walletCreatedAt`, `withdrawShopBalance`, shop balance credit on `recordShopSale`, normalisation.
- `src/app/me/page.tsx`, You card (name, member since, address, Copy, QR, stats) + Passkey & lock card.
- `src/app/pay/page.tsx`, Receive tab Fiber address card.
- `src/app/shop/page.tsx`, Today Shop balance card + Withdraw sheet, Shop address card, More status rows.
Teal card system: `src/components/TealCard.tsx` used by `SavingsPotCard`, `DollarCardVisual`, Me You card, Receive address card, Shop balance + Shop address cards (Home now uses the light playful hero instead of `BalanceCard`).

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

- **`address-test.mjs` (local):** fresh signup creates address matching `^0x0[23][0-9a-f]{64}$` + createdAt; Me You card shows name, “Member since Dec 2026”, “Fiber Testnet” chip, short address `0x….…....`, QR svg, Payments/Keys/Moved stats, and Copy copies the full address; Receive tab shows address + QR + copy; invited standalone dependent gets a distinct address (Keys 1); demo wallet gets its own distinct address; zero `/api/fiber/pay` calls; zero page errors.
- **`shop-test.mjs` (local live + demo, 14 sections):** shop has its own distinct address and shop balance; first sale $12.50 → shop balance $12.50, main Kivo balance $0; shop address copy copies full address + short shown; per-sale/daily/pause refusals; limits edit; stall onboarding → products/customer page; pair a phone (6-char code + QR, tighter limits $20/$25) → Sam redeems code → terminal sales $15 + $10 → shop balance $125 (main $0; $25 refused over its $20 per-sale cap, $15 refused over its $25 daily cap); remove terminal in one tap; owner withdraws $50 then full $75 → main Kivo balance $125, shop balance $0 (`shop_withdraw` txs, receipts labelled Shop · test); Activity net +$125.00 (withdrawals not double-counted, not +$250.00), money out $0.00; demo sale $10 → demo shop balance $10, main demo balance $45 untouched; zero Fiber calls.
- **Regressions:** savings, card and onboarding/household suites pass on final build.
- **Production (`prod-shop-check.mjs`):** Me teal You card address + Copy (full 0x); shop own address + shop balance; stall onboarding → Open my stall → product + public `/stall` page + Pay with Kivo link; **Terminals → Pair a phone** → 6-char code + countdown + QR ($20/$25); Sam (Me → Shop terminal) redeems code → terminal workspace (no More tab, no Withdraw) → $15 sale → shop balance $27.50 / main $0; owner removes terminal → No terminals yet; shop short address shown; withdraw $27.50 → main Kivo balance $27.50 / shop balance $0; demo sale $10 → demo shop balance $10 / main $45; zero errors, zero Fiber calls.
