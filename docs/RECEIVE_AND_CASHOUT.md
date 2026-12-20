# Add money (receive on Fiber) & Cash out (roadmap · demo mode)

Inspired by the Ren “Add money, send USD to your address” screen and the Kova “Cash out → Where to?” screen, Kivo now shows both ends of the money rail on Home:

- **Add money**, every wallet has its own unique Fiber-style address (QR + Copy), and in live mode you can create a **real one-time Fiber invoice** on Kivo’s recipient node. When another Fiber wallet pays it on testnet, the node reports the invoice `Paid` and your Kivo balance is credited automatically.
- **Cash out**, a Kova-style sheet with a **Demo mode** banner on top, your Kivo dollar balance, and a **“Where to?” roadmap list of countries** (planned rails + currency + Soon chips). Nothing is sent and no money leaves your balance.

> **Honest status.**
> - **Every signup gets a unique address**, generated Fiber-style public key (`0x02…`/`0x03…` + 64 hex) with QR + Copy on the teal card. It is a generated test address for this build, not a static deposit address: Fiber has no reusable “paste into an exchange” address here, and exchanges do not support Fiber testnet.
> - **Receiving is real only in live mode** (local `fnn` nodes reachable, `mode: live`). Kivo creates a real single-use invoice on its recipient node (amount-specific, 15-minute expiry, real payment hash) and polls `get_invoice` until the node reports `Paid`. The credit is logged as a settled **`receive`** transaction with `mode: 'live'` and the real payment hash; one payment hash can only ever be credited once.
> - **Hosted demo (Vercel) / Interactive Sandbox:** no local node is reachable, so the Add money sheet shows a **Demo mode** banner at the top and offers **Add Test Dollars** instead, nothing pretends to be live and nothing can arrive at the address from outside.
> - **Not built yet (coming soon):** card, bank and exchange top-ups; a permanent reusable deposit address (needs per-user Fiber nodes/channels); receiving from arbitrary remote peers without a channel/route to Kivo’s recipient node; and any real cash out (needs licensed payout partners, one-time ID checks and local limits).
> - **Testnet only:** Test Dollars are demo USD units. In the local live setup 1 Test Dollar maps to 1 CKB base unit ($0.50 invoice = 50,000,000 base units = 0.5 CKB).

## Entry points

- **Home (owner only)**: the action pills row under the big balance has **Add money** (orange pill) and **Cash out** (light pill with a Soon chip):
  - **Add money** opens the Add money sheet.
  - **Cash out** opens the Cash out roadmap sheet.
- (The old teal balance card `BalanceCard` is no longer rendered on Home, the playful hero replaced it, but it still accepts `onAddMoney`.)
- Dependent profiles don’t see the tiles (no owner balance to top up or cash out); the `/faucet` page keeps its existing dependent guard.

## Add money sheet

1. **Mode banner at the top**
   - `Live Fiber Testnet` (mint chip): “Connected to Kivo’s local Fiber node. Create a one-time invoice below, when another Fiber wallet pays it on testnet, your Kivo balance is credited.”
   - `Demo mode` (warn chip): “Card, bank and live Fiber top-ups aren’t connected on this hosted demo. Nothing can arrive at your address from outside, add Test Dollars to try the wallet.”
2. **Headline:** “Send USD on Fiber to your address” + honest copy (“Card and bank top-ups are coming to Kivo. For now, receive from another Fiber wallet on testnet, pick an amount to create a one-time invoice.”).
3. **Teal address card** (shared `TealCard` design): label “Your address on Fiber”, `Fiber Testnet` chip, short address (`0x027e…9623`), **Copy** (`aria-label="Copy wallet address"`, copies the full 66-hex address), QR of the address. Note: *“Unique to your wallet, every Kivo signup gets one. Fiber payments arrive as one-time invoices to Kivo’s recipient node rather than by sending to this address directly; per-user Fiber nodes are coming soon.”*
4. **Receive on Fiber** (live mode only):
   - Amount input `#add-money-amount` (Test Dollars, `$` prefix, decimal filter) → **Create receive invoice** (`POST /api/fiber/receive`).
   - Validation: `Enter an amount greater than $0.00.` / `Keep receive invoices at $10,000.00 or less.` inline alert.
   - On success: QR of the invoice (`level="L"`, white box), amount, **“Expires in mm:ss”** countdown (15 minutes), **“Waiting for payment on Fiber…”** with spinner, the full invoice string in a scrollable mono box (`data-testid="receive-invoice"`), **Copy invoice**.
   - Polls `GET /api/fiber/receive?paymentHash=…` every 2 s. When `paid: true` (node status `Paid`) → `creditFiberReceive(...)` → balance credited, tx logged, success panel **“Received on Fiber”** `+$X.XX` “Paid on Fiber Testnet and credited to your Kivo balance.” + payment hash + **New invoice** / **Done**.
   - Expired → “This invoice expired before it was paid. Create a new one to receive.” + **Create new invoice** (stops polling).
   - **New invoice** resets to the amount form; closing and reopening the sheet always starts fresh (no stale invoice).
5. **Demo mode body:** “In demo mode you can still try the wallet with Test Dollars, demo USD units, not real money.” + **Add Test Dollars** (links to `/faucet`, closes the sheet).
6. **Footnote:** live → “Live Fiber Testnet only. A payment counts once the recipient node reports the invoice as Paid; the same payment hash can never be credited twice. Card, bank and exchange top-ups are coming soon.” / demo → “Interactive Sandbox · no testnet funds move and nothing can be sent to this address from outside in demo mode.”

## Cash out sheet

1. **Demo mode banner at the top** (warn chip): “Cash out to a bank or mobile money isn’t connected yet. No payout is started and nothing leaves your Kivo balance.”
2. **“From your Kivo dollars”** + large balance (`formatMoney(balanceUsd, currency)`).
3. **“Where to?”**, chip `Roadmap`, sub “Roadmap countries · payout partners coming soon”, search field `aria-label="Search a country or currency"` (filters by country name, currency code or planned rails), and a 12-country roadmap list. Each row: currency-code medallion (tinted), country name, `Planned · {rails}`, currency code, **Soon** chip, chevron.
   - United Kingdom, Bank account, GBP
   - Ghana, Mobile money · Bank account, GHS
   - Kenya, M-Pesa · Bank account, KES
   - Nigeria, Bank transfer · Mobile money, NGN
   - South Africa, Bank account, ZAR
   - Indonesia, Bank transfer · E-wallet, IDR
   - Canada, Interac · Bank account, CAD
   - Europe, SEPA · Bank account, EUR
   - United States, Bank account, USD
   - Australia, Bank account, AUD
   - Hong Kong, Bank account, HKD
   - China, Bank account, CNY
4. **Country detail** (tap a row): **All countries** back link, medallion, country name, “Cash out · {currency}”, **Soon** chip; detail rows **Planned rails**, **Currency**, **Status, On the roadmap · coming soon**; warn box “Cash out to {country} is on Kivo’s roadmap. It needs a licensed payout partner and a one-time ID check first, until then, demo mode starts no payout and no money leaves your Kivo balance.”; **Back to countries**.
5. **No money moves:** the sheet never creates a transaction, never calls any payout API and never touches balances. Empty search → “No roadmap country matches “…”.”

## API & data

### `POST /api/fiber/receive`

Body `{ amountUsd, description? }` → rate limit 20 requests/min per IP; validates `0 < amountUsd ≤ 10000`; requires an owner-authorized wallet session (`kivo_session` with `liveAuthorized: true`, set only when `/api/wallet/session` received the owner live token); then probes `node_info` on the recipient node and calls `new_invoice` (15-minute expiry, currency/UDT from config, description `Kivo receive · Fiber wallet` by default); returns:

```json
{
  "mode": "live",
  "invoice": "fibt500000001peq…",
  "paymentHash": "0x…64 hex",
  "amountUsd": 0.5,
  "description": "Kivo receive · Fiber wallet",
  "expirySeconds": 900,
  "expiresAt": "2026-12-18T…Z"
}
```

Guards (post-audit): without a session cookie the route returns **401 `SESSION_REQUIRED`**; with a session that is not live-authorized it returns **403 `LIVE_AUTH_REQUIRED`**; neither makes any RPC call. In production, a missing `KIVO_SESSION_SECRET` returns **503 `SESSION_SECRET_MISSING`**. If the recipient node is unreachable for a live-authorized session → `503 { error: "Live Fiber receive needs the connected recipient node (…). Use Add Test Dollars in demo mode meanwhile." }`. There is no sandbox invoice in this route, the hosted demo never fabricates a payable Fiber invoice.

### `GET /api/fiber/receive?paymentHash=0x…`

Rate limit 120 requests/min per IP. Invalid hash → 400 before any auth or RPC. Then requires a live-authorized session (401 `SESSION_REQUIRED` / 403 `LIVE_AUTH_REQUIRED`, no RPC) and calls `get_invoice` on the recipient node → `{ mode: "live", status, paid }`, where `paid` is true only when the node status is **`Paid`** (observed status flow: `Open` → `Received` → `Paid`). Node error → 502.

### Wallet ledger

`WalletContext.creditFiberReceive({ amountUsd, paymentHash, description? })` (owner only):

- Rejects dependents, invalid amounts and malformed hashes.
- **Idempotent:** if a settled transaction with the same `paymentHash` already exists, returns it without crediting again.
- Adds the amount to `balanceUsd` and prepends a settled transaction:

```ts
{
  type: 'receive', status: 'settled', title: 'Received on Fiber',
  memo: 'Paid on Fiber Testnet', amountUsd: +amount, routingFeeUsd: 0,
  latencyMs: 0, paymentHash, mode: 'live', timestamp
}
```

### Ledger / UI behaviour for `receive`

- **Activity:** `receive` is already part of “My Spend” (`MINE_TYPES`) and counts as **money in** for the monthly summary (settled, positive). Refused rows are unaffected.
- **TxRow:** inbound mint arrow-down icon; mode `live` → **LIVE** label.
- **Receipt (`ReceiptModal`):** heading **“Received on Fiber”**; mint banner “Live Fiber Testnet, a one-time Fiber invoice for your wallet was paid and confirmed by the recipient node. The payment hash below is real.”; Type **Received**; From **Another Fiber wallet (testnet)**; Mode **Live Fiber Testnet**; **Paid** → “Paid on Fiber Testnet · confirmed by node”; Routing fee `$0.00` (no “(measured)” suffix); real payment hash + Copy.
- **Zero `/api/fiber/pay` calls** for any Add money / receive / cash-out operation.

### Fiber RPC helper changes (`src/lib/fiber/rpc.ts`)

- `newInvoice(...)` now also extracts `paymentHash` from `result.invoice.data.payment_hash` (`FiberNewInvoiceResult.paymentHash`).
- `getInvoiceStatus(url, paymentHash, timeoutMs)` → `get_invoice` RPC (`FiberInvoiceStatusResult`).

## Code map

- `src/app/api/fiber/receive/route.ts`, live receive invoice create + status polling endpoints.
- `src/lib/fiber/rpc.ts`, `src/lib/fiber/types.ts`, `paymentHash` extraction, `getInvoiceStatus`, `FiberReceiveInvoiceResponse`, `FiberReceiveStatusResponse`.
- `src/context/WalletContext.tsx`, `creditFiberReceive` (idempotent by payment hash).
- `src/components/AddMoneySheet.tsx`, Add money sheet (banners, teal address card, live invoice + QR + countdown + polling, demo fallback).
- `src/components/CashOutSheet.tsx`, Cash out sheet (Demo mode banner, balance, Where to? roadmap list, search, country detail).
- `src/components/BalanceCard.tsx`, optional `onAddMoney` so the teal balance card’s **Add** opens the sheet.
- `src/app/page.tsx`, Home owner-only **Add money** / **Cash out** tiles + sheets.
- `src/components/ReceiptModal.tsx`, honest receive-receipt copy.
- `src/lib/address.ts`, existing unique Fiber-style address generator/format (unchanged).

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

Playwright (`money-test.mjs`, local live-mode app with both `fnn` nodes running), **all 9 sections passed, zero page/console errors, zero `/api/fiber/pay` calls**:

1. Fresh signup gets a unique Fiber-style address; Home shows **Add money** + **Cash out** tiles; starting channel **owner local 315.65 / remote 84.35 CKB**.
2. Add money sheet (live): `Live Fiber Testnet` banner, heading, teal address card, **Copy** copies full address, Receive on Fiber form + per-user-node footnote.
3. Empty amount → inline alert “Enter an amount greater than $0.00.”
4. `$0.50` → **Create receive invoice**: `200`, invoice `fibt500000001peq…` (50,000,000 base units), real payment hash, live mode; invoice string shown, QR, Copy invoice, `Expires in mm:ss`, waiting state.
5. Owner Fiber node pays the invoice with `send_payment`: same payment hash returned; without reloading the sheet, polling sees `Paid` → **Received on Fiber +$0.50**, balance `$0.50`, tx `receive` settled/live with the real payment hash; channel actually moved **0.5 CKB** → **owner local 315.15 / remote 84.85 CKB**.
6. Closed sheet → Home balance `$0.50`; Activity **Received on Fiber** labelled Live with `+$0.50`; receipt: “Received on Fiber”, “Another Fiber wallet (testnet)”, “Paid on Fiber Testnet · confirmed by node”, real hash, no “(measured)” fee claim.
7. Cash out sheet: **Demo mode** banner is the first status block at the top, balance `$0.50`, “Where to?” list renders 12 roadmap countries incl. United Kingdom, Ghana, Kenya, Nigeria, Indonesia.
8. Search `nig` filters to Nigeria; detail shows **On the roadmap · coming soon**, licensed payout partner + one-time ID check note; **no transaction logged and balance unchanged**; Back to countries works.
9. Reopening Add money starts fresh (no stale invoice); zero `/api/fiber/pay` calls throughout.

Regressions after the change: `address-test.mjs`, `shop-test.mjs`, `dollar-card-test.mjs`, `savings-test.mjs`, `onboarding-household-test.mjs` (17 steps) all pass. After the receive runs (2 × 0.5 CKB) and the household regression, the live channel reads **owner local 310.65 CKB / remote 89.35 CKB** (see `docs/LIVE_FIBER_DEMO.md`).

Production (`prod-money-check.mjs`, hosted Vercel = Interactive Sandbox): Add money sheet shows the **Demo mode** banner at the top (no live invoice form), copies the wallet address, **Add Test Dollars** CTA; Cash out shows the Demo mode banner, balance, 12 roadmap countries and the Nigeria roadmap detail with no transaction created; zero page errors, zero Fiber calls.
