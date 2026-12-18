# Cross-border corridor flow — two currencies, Test Dollars underneath

Inspired by a remittance-style flow (sender thinks in USD/GBP/EUR/SGD, recipient receives in NGN/KES/IDR), Kivo now shows a **corridor** around the existing P2P send and payment-request flows — without rebuilding them:

- **Flow 1 — Send across a corridor:** pick a corridor contact (tagged `Lagos · NGN`, `Jakarta · IDR`, `Nairobi · KES`) or type a recipient, choose a destination currency, enter **You send** in your currency, see **They receive** flip live at the Kivo reference rate, compare Fiber vs a traditional remittance, confirm with passkey above the Wallet Rules threshold, settle over Fiber and get a **dual-currency receipt** (`USD → NGN`, `Sent $30.00 → Ada receives ₦48,000`, measured latency, actual routing fee, Fiber payment hash, Live/Sandbox badge).
- **Flow 2 — Request across a corridor:** in **Pay → Receive**, type what you need in your local currency (e.g. **₦16,000 NGN for “Textbooks”**) → Kivo shows the USD equivalent (**≈ $10.00 Test Dollars**), builds the Kivo Code QR/link, and the sender sees **“Sam requested ₦16,000 for “Textbooks” ≈ $10.00”** → pays → both sides get the dual-currency receipt.

> **Honest status — display + quote only, Test Dollars settle.**
> - **No currency conversion, FX execution or local payout happens.** Every payment settles in **Test Dollars (demo USD units)** over Fiber (live testnet channel locally, Interactive Sandbox on the hosted demo). Local-currency amounts are shown at **Kivo reference rates** and labelled: *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”* (live) / *“… · Simulated in Interactive Sandbox”* (sandbox).
> - **Reference rates (demo, indicative only):** 1 USD = ₦1,600 NGN · KSh 129.50 KES · Rp 16,200 IDR · €0.92 EUR · £0.79 GBP · S$1.34 SGD. They are fixed illustrative rates, not live market quotes.
> - **The traditional-remittance comparison is illustrative**, not a live quote: it assumes a ~6% fee and 1–3 day delivery, and says so in the strip. Fiber’s actual routing fee is returned by the node on settlement and shown on the receipt (`$0.00 (measured)` on the test channel).
> - **Not built:** real fiat on/off-ramps, FX conversion, cash-out to local banks/mobile money (see [RECEIVE_AND_CASHOUT.md](RECEIVE_AND_CASHOUT.md) for the Demo-mode roadmap), or sending to an external exchange.

## Flow 1 — Sending money cross-border (sender → recipient abroad)

**Where:** `Pay → Send` (`/pay?tab=send`). Owner wallet only (dependents keep Scan-only).

1. **Pick a corridor contact** — four saved contacts, each with an avatar, name and a small `city · currency` tag:
   | Contact | Tag | Selecting sets payee + receive currency |
   |---|---|---|
   | Sam | `Lagos · NGN` | Sam · NGN |
   | Ada | `Lagos · NGN` | Ada · NGN |
   | Budi | `Jakarta · IDR` | Budi · IDR |
   | Wanjiku | `Nairobi · KES` | Wanjiku · KES |
   Typing any other name in **To** also works — pick the destination currency manually.
2. **Corridor selector (“Switch view”)** — chips that set *both* sides so a judge can watch the recipient currency flip live: `US → Nigeria (USD → NGN)`, `UK → Kenya (GBP → KES)`, `SG → Indonesia (SGD → IDR)`, `EU → Nigeria (EUR → NGN)`. The active chip is highlighted (`aria-pressed`).
3. **Dual-currency amount screen**
   - **You send** — send-currency pills `USD · GBP · EUR · SGD` (defaults to your display currency if supported, else USD), symbol-prefixed input, quick amounts in that currency.
   - **They receive** (live conversion box right underneath) — big `≈ ₦40,000`, a `USD → NGN` chip, destination pills `NGN · KES · IDR · GBP · EUR · USD`, and a muted footnote: `1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`.
   - **Fee & speed comparison strip** (compact, before Confirm):
     - **Fiber Network** — `$0.00 fee · instant` · “Est. fee $0.00 — the actual routing fee is returned by the node on settlement (shown on the receipt) · Est. arrival: instant off-chain channel.”
     - **Traditional remittance (~6%, illustrative)** — `~6% · 1–3 days` · e.g. `Would lose ≈ $1.50 and take 1–3 days — your contact would get ≈ ₦37,600 instead of ≈ ₦40,000.`
     - Footnote: “Traditional remittance is an illustrative estimate (~6% fee, 1–3 days), not a live quote. Rates shown are Kivo reference rates for display; nothing is converted.”
4. **Confirm & rule check** — the passkey threshold (`rules.requirePasskeyAboveUsd`, default $25) is compared against the **USD settlement amount**, so `£20` (≈ $25.32) also triggers it. Above the threshold a passkey sheet opens: **“Confirm $30.00 to Ada”** + **“Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.”** → **Confirm with Passkey** (WebAuthn virtual authenticator / real passkey) → `POST /api/fiber/pay` → live `new_invoice` + `send_payment` + `get_payment`, or the labelled sandbox.
5. **Dual-currency receipt** — on the settled receipt, right under the amount/title:
   - **Cross-border corridor** band with chip `USD → NGN`, **You send** `$30.00` → **Ada receives** `₦48,000`, then `≈ $30.00 Test Dollars · 1 USD = ₦1,600 · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`.
   - Type **Cross-border send**; Payee `Ada`; Mode **Live Fiber Testnet** (or **Interactive Sandbox**); Settlement = measured latency; Routing fee `$0.00 (measured)`; real Fiber payment hash + Copy; **Done**.
   - The receipt reopens from **Activity** after reload with the same corridor band (metadata persisted on the ledger tx).

### Quote math (`src/lib/corridor.ts`)

```
usdAmount    = round2(sendAmount / rate(sendCurrency))      // Test Dollars that settle
receiveAmount = roundToLocal(usdAmount * rate(receiveCurrency), receiveCurrency)
rate         = rate(receiveCurrency) / rate(sendCurrency)   // e.g. 1 GBP = KSh 163.92
remittanceFee = roundToLocal(sendAmount * 0.06, sendCurrency)
remittanceReceive = roundToLocal(usdAmount * rate(receive) * 0.94, receiveCurrency)
```

Worked examples: `$25 → ₦40,000` · `£25 → KSh 4,099` (1 GBP = KSh 163.92) · `S$25 → Rp 302,292` (1 SGD = Rp 12,089.55) · `$30 → ₦48,000` · `$10 → ₦16,000`. Same-currency sends (`USD → USD`) show “Same currency”, no conversion and no corridor band.

## Flow 2 — Requesting a cross-border payment (recipient → sender)

**Where:** `Pay → Receive` (`/pay?tab=receive`).

1. **Recipient builds the request:** Show as `Sam`, **Request amount** in the chosen **They pay in** currency (`USD · Test Dollars`, `NGN`, `KES`, `IDR`, `GBP`, `EUR`), optional **What’s it for?** (`Textbooks`). Typing `16000` with `NGN` selected shows live: *“Requested in NGN · ₦16,000 ≈ $10.00 Test Dollars at the Kivo reference rate. Settles in Test Dollars over Fiber.”* → **Update Kivo Code**.
2. **The card + QR + link:** headline **₦16,000**, `≈ $10.00 Test Dollars · for Sam · “Textbooks”`, “Requested in NGN at the Kivo reference rate · Settles in Test Dollars over Fiber.” The link carries `amount=10.00` (Test Dollars, always what settles) plus optional display context `cur=NGN&local=16000`:
   `https://…/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000`
   The existing raw Fiber invoice section still creates the live/sandbox invoice for the USD amount ($10.00).
3. **Sender scans the QR or opens the link** (works via camera scan, paste, or direct link):
   - The Kivo Code sheet shows **“Sam requested ₦16,000 for “Textbooks””**, `≈ $10.00`, and a corridor band: **Cross-border corridor · USD → NGN** — You send `≈ $10.00` → Sam receives `₦16,000` — *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”*.
   - Pick **Pay from** (Wallet or an allowance key) → **Pay $10.00 from Wallet** (button labels stay in Test Dollars) → settles over Fiber live/sandbox.
4. **Receipt:** `You → Sam`, memo “Textbooks”, corridor band **USD → NGN · You send $10.00 → Sam receives ₦16,000** with the same honest footnote, measured latency, routing fee, payment hash, mode badge.

### Kivo Code payload additions (`src/lib/kivo-code.ts`)

- `buildKivoCodeLink`: when `localCurrency` (non-USD) + `localAmount` are present → adds `cur=…&local=…`; backward compatible with every existing code/link.
- `parseKivoCode`: reads `cur` + `local` only when `cur` is a known currency, not `USD`, and `local` is a finite number `> 0` (≤ 1e12); otherwise ignored.

## Three touches that sell “cross-border”

1. **Corridor tag on contacts & receipts** — contacts show `city · currency` pills; every corridor receipt has the `USD → NGN` (or `GBP → IDR`, …) corridor band at the top; request sheets show the corridor band too.
2. **Reference-rate footnote** — under the conversion box and on the receipt: *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”* (live) or *“… · Simulated in Interactive Sandbox”* (sandbox).
3. **Switch view** — corridor chips (`US → Nigeria`, `UK → Kenya`, `SG → Indonesia`, `EU → Nigeria`) plus separate **You send in** / **They receive in** currency pills flip the conversion instantly before sending.

## Data model

```ts
// src/lib/fiber/types.ts
export interface CorridorTransfer {
  sendCurrency: CurrencyCode;    // USD | GBP | EUR | SGD | …
  receiveCurrency: CurrencyCode; // NGN | KES | IDR | GBP | EUR | USD
  sendAmount: number;            // in sendCurrency units, e.g. 30
  receiveAmount: number;         // in receiveCurrency units, e.g. 48000
}
// WalletTransaction.corridor?: CorridorTransfer  (optional, display metadata only)
```

- `CurrencyCode` gains `'SGD'` (rate 1.34; appears in the display-currency picker too).
- `ownerSend(amountUsd, payee, memo?, corridor?)` and `spendWithKey(keyId, amountUsd, payee, memo?, corridor?)` sanitize the corridor (`sanitizeCorridor`: known currencies, positive finite amounts, same-currency pairs dropped) and attach it only to **settled** transactions. Settlement always uses `amountUsd` (Test Dollars); `/api/fiber/pay` is unchanged.
- Corridor metadata survives localStorage reload and is shown by `ReceiptModal` from any entry point (immediate receipt or Activity).

## Honesty rules

- Local amounts are prefixed `≈` and always paired with the Test Dollar amount that actually moves.
- Rates are fixed Kivo reference rates — labelled “reference rate (demo)” / “for display”.
- The remittance comparison is labelled illustrative (~6%, 1–3 days, not a live quote).
- No conversion/FX/payout claim anywhere; cash-out remains a Demo-mode roadmap screen.
- The payment itself is a normal Fiber-settled Test Dollar send (`/api/fiber/pay`), never a claim of cross-border fiat settlement.

## Code map

- `src/lib/corridor.ts` — presets, contacts, `buildCorridorQuote`, `corridorFromQuote`, `corridorFromUsd`, `corridorRateText`, `settleNote`, `sanitizeCorridor`, `senderCurrencyFor`.
- `src/lib/currency.ts` — `formatLocal`, `formatMoney` (now via `formatLocal`), SGD reference rate.
- `src/lib/fiber/types.ts` — `CorridorTransfer`, `WalletTransaction.corridor`, `CurrencyCode` + SGD.
- `src/lib/kivo-code.ts` — `localCurrency` / `localAmount` build + parse (`cur`, `local`).
- `src/context/WalletContext.tsx` — `ownerSend` / `spendWithKey` optional corridor param, sanitize + persist on settled tx; `CURRENCY_CODES` + SGD.
- `src/app/pay/page.tsx` — Send tab (corridor contacts, chips, You send / They receive conversion box, footnote, fee & speed strip, passkey confirm line); Receive tab (request currency pills, note field, USD equivalent, local-currency Kivo Code card); Send subtitle.
- `src/components/ScannedPaySheet.tsx` — local-currency request header, corridor band + footnote, corridor attached to wallet/key payments.
- `src/components/ReceiptModal.tsx` — “Cross-border corridor” band + footnote, Type “Cross-border send”.

## Verification

Playwright (`corridor-test.mjs`, local live-mode app with both `fnn` nodes; fresh owner wallet, USD display) — **all 9 sections passed, zero page/console errors, exactly 2 live `/api/fiber/pay` calls**:

1. Fresh owner wallet funded with **$100** Test Dollars via the faucet.
2. Send screen shows corridor contact tags (`Sam · Lagos (NGN)`, `Ada · Lagos (NGN)`, `Budi · Jakarta (IDR)`, `Wanjiku · Nairobi (KES)`) + four chips; `US → Nigeria (USD → NGN)` active by default.
3. Tapping **Ada · Lagos (NGN)** fills payee `Ada`; `$25` → **≈ ₦40,000**; footnote `1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`; strip shows `Fiber Network · $0.00 fee · instant` vs `Traditional remittance · ~6% · 1–3 days`, “Would lose ≈ $1.50 … ≈ ₦37,600 instead of ≈ ₦40,000”, labelled “not a live quote / nothing is converted”.
4. Switch view: `UK → Kenya` flips to GBP/KES → `£25 ≈ KSh4,099` (1 GBP = KSh 163.92); `SG → Indonesia` flips to SGD/IDR → `S$25 ≈ Rp302,292` (1 SGD = Rp 12,089.55).
5. Back on `US → Nigeria`, `$30` → **≈ ₦48,000** → passkey banner (“owner sends above $25”) → button `Send $30.00 → ₦48,000` → confirm sheet “Confirm $30.00 to Ada” + “Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.” → **Confirm with Passkey**.
6. Receipt: “Payment settled”, corridor band `USD → NGN`, `You send $30.00` → `Ada receives ₦48,000`, “≈ $30.00 Test Dollars · 1 USD = ₦1,600 · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”, Type **Cross-border send**, Mode **Live Fiber Testnet**, measured Settlement (`315 ms`), Routing fee `$0.00 (measured)`, real payment hash; ledger tx `send` `-30` `mode: 'live'` with `corridor {USD→NGN, 30, 48000}` and real hash; balance $100 → $70; **channel moved 30 CKB**.
7. Activity → `You → Ada` reopens the same corridor band after reload (persistence).
8. Receive tab: `Sam` / `Textbooks` / **NGN** / `16000` → “≈ $10.00 Test Dollars” note → **Update Kivo Code** → card shows **₦16,000**, “≈ $10.00 Test Dollars · for Sam · “Textbooks””, link `/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000`.
9. Opening that link shows **“Sam requested ₦16,000 for “Textbooks””**, `≈ $10.00`, corridor band `USD → NGN · You send ≈ $10.00 → Sam receives ₦16,000` + footnote → **Pay $10.00 from Wallet** → receipt corridor band `USD → NGN`, `$10.00` → `Sam receives ₦16,000`, memo “Textbooks”; ledger tx `You → Sam` `-10` `corridor {USD→NGN, 10, 16000}`; balance $70 → $60; **channel moved 10 CKB**.

In the passing run the live channel moved **40 CKB**: owner local **250.65 → 210.65 CKB**, remote **149.35 → 189.35 CKB**. After the regression suites (`address`, `shop`, `dollar-card`, `savings`, `money` 0.5 CKB, `onboarding-household` 4.5 CKB) the channel reads **owner local 205.65 CKB / remote 194.35 CKB**.

Screenshots: `shots/corridor-01-send-default.png`, `corridor-02-send-quote-25.png`, `corridor-03-send-uk-kenya.png`, `corridor-04-send-sg-indonesia.png`, `corridor-06-passkey-confirm.png`, `corridor-07-receipt.png`, `corridor-08-activity-receipt.png`, `corridor-09-receive-local-form.png`, `corridor-10-receive-code-local.png`, `corridor-11-request-sheet.png`, `corridor-12-request-receipt.png`.

Production (`prod-corridor-check.mjs`, hosted Vercel = Interactive Sandbox): send screen shows corridor contacts/chips + `$25 ≈ ₦40,000` with the footnote ending “Simulated in Interactive Sandbox”; `UK → Kenya` and `SG → Indonesia` flip live; passkey-confirmed `$30 → ₦48,000` sandbox send produces the corridor receipt with **Interactive Sandbox** mode; local-currency request `₦16,000` → `≈ $10.00` link → sender sheet → `$10.00` sandbox payment receipt with corridor band; no page errors, zero live Fiber calls.
