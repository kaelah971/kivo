# Cross-border corridor flow, two currencies, Test Dollars underneath

Inspired by a remittance-style flow (sender thinks in USD/GBP/EUR/SGD, recipient receives in NGN/KES/IDR), Kivo now shows a **corridor** around the existing P2P send and payment-request flows, without rebuilding them:

- **Saved contacts (real wallets):** the owner saves their own recipients, name, payout method (**Bank account** or **Mobile money**), bank / provider, account or mobile money number, destination currency, optional city & country. Saved contacts live in the wallet ledger, appear on the Send screen (and Home “Send again”), and can be edited or deleted via **Manage**. **Real wallets start with zero contacts, no seeded demo people.**
- **Demo wallet only (the judge’s “Try the demo” playground):** seeded demo contacts `Sam`, `Ada`, `Budi`, `Wanjiku` come with the demo ledger (tagged “Demo wallet · sample contacts seeded for the tour” in Manage). They are never written to a real wallet.
- **Flow 1, Send across a corridor:** pick a saved contact (tagged `Lagos · NGN`, `Jakarta · IDR`, `Nairobi · KES`) or type any recipient, choose a destination currency, enter **You send** in your currency, see **They receive** flip live at the Kivo reference rate, compare Fiber vs a traditional remittance, confirm with passkey above the Wallet Rules threshold, settle over Fiber and get a **dual-currency receipt** (`USD → NGN`, `Sent $30.00 → Ada receives ₦48,000`, masked payout details of the saved contact, measured latency, actual routing fee, Fiber payment hash, Live/Sandbox badge).
- **Flow 2, Request across a corridor:** in **Pay → Receive**, type what you need in your local currency (e.g. **₦16,000 NGN for “Textbooks”**) → Kivo shows the USD equivalent (**≈ $10.00 Test Dollars**), builds the Kivo Code QR/link, and the sender sees **“Sam requested ₦16,000 for “Textbooks” ≈ $10.00”** → pays → both sides get the dual-currency receipt.

> **Honest status, display + quote only, Test Dollars settle.**
> - **No currency conversion, FX execution or local payout happens.** Every payment settles in **Test Dollars (demo USD units)** over Fiber (live testnet channel locally, Interactive Sandbox on the hosted demo). Local-currency amounts are shown at **Kivo reference rates** and labelled: *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”* (live) / *“… · Simulated in Interactive Sandbox”* (sandbox).
> - **Reference rates (demo, indicative only):** 1 USD = ₦1,600 NGN · KSh 129.50 KES · Rp 16,200 IDR · €0.92 EUR · £0.79 GBP · S$1.34 SGD. They are fixed illustrative rates, not live market quotes.
> - **The traditional-remittance comparison is illustrative**, not a live quote: it assumes a ~6% fee and 1–3 day delivery, and says so in the strip. Fiber’s actual routing fee is returned by the node on settlement and shown on the receipt (`$0.00 (measured)` on the test channel).
> - **Not built:** real fiat on/off-ramps, FX conversion, cash-out to local banks/mobile money (see [RECEIVE_AND_CASHOUT.md](RECEIVE_AND_CASHOUT.md) for the Demo-mode roadmap), or sending to an external exchange. Saved bank / mobile money numbers are kept on the contact for the coming payout rail, **no bank or mobile money transfer is dispatched**; receipts only keep the last 4 digits and say “payout rail coming soon”.
> - **Single configured recipient node in live mode:** every live-mode payment settles to the single configured recipient node (`FIBER_RECIPIENT_RPC_URL`, here `kivo-recipient`). The saved contact or typed payee is a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap. Settled API responses state `recipientMode: "single_configured_demo_node"`.

## Flow 1, Sending money cross-border (sender → recipient abroad)

**Where:** `Pay → Send` (`/pay?tab=send`). Owner wallet only (dependents keep Scan-only).

1. **Pick a saved contact**, the **Saved contacts** row shows the owner’s own contacts (each with avatar, name and a `city · currency` tag) plus an **Add** tile. Selecting one fills **To**, sets the destination currency, and shows a **Payout details on file** block: e.g. `Bank account · GTBank · •••• 6789` (or `Mobile money · GoPay · •••• 7890`) with “Saved contact · Lagos, Nigeria · bank / mobile money payout rail is coming soon, this send settles in Test Dollars over Fiber.”
   - **Empty state (fresh real wallet):** “No saved contacts yet, Save someone with their bank account or mobile money details once…” + **Add contact**. Typing any other name in **To** also works, pick the destination currency manually.
   - **Add / edit contact form** (`Add contact` → sheet): **Name** (required), **Payout method** `Bank account | Mobile money`, **Bank name / Mobile money provider** (optional), **Account number / Mobile money number** (required, ≥ 4 chars, letters/digits/spaces/+/-), **They receive in** (`NGN · KES · IDR · GBP · EUR · USD · SGD`), **City** + **Country** (optional). Validations: “Add the contact’s name.” / “Add the bank account number (at least 4 digits).” / “Account number can use letters, digits, spaces, + and -.”
   - **Manage** (sheet): lists saved contacts with `Bank account · GTBank · •••• 6789` / `Mobile money · GoPay · •••• 7890` (masked, full numbers never shown in the list), **Edit** (same form prefilled → **Save changes**) and **Delete**. Saved contacts also power Home’s **Send again** row (empty real wallet → “Add a saved contact to send again” link that opens the form via `/pay?tab=send&add=1`).
   - **Demo wallet only:** the “Try the demo” wallet starts with the seeded demo contacts `Sam · Lagos (NGN)` (OPay mobile money), `Ada · Lagos (NGN)` (GTBank bank), `Budi · Jakarta (IDR)` (BCA), `Wanjiku · Nairobi (KES)` (M-Pesa) and Manage says “Demo wallet · sample contacts seeded for the tour”. Real wallets never receive these.
   - Editing the payee text away from the contact’s name drops the selection (free-form send); typing a name that matches a saved contact when arriving from `/pay?to=Name` (Home “Send again” link) selects that contact and its currency.
2. **Corridor selector (“Switch view”)**, feature chips (present in both real and demo wallets) that set *both* sides so a judge can watch the recipient currency flip live: `US → Nigeria (USD → NGN)`, `UK → Kenya (GBP → KES)`, `SG → Indonesia (SGD → IDR)`, `EU → Nigeria (EUR → NGN)`. The active chip is highlighted (`aria-pressed`).
3. **Dual-currency amount screen**
   - **You send**, send-currency pills `USD · GBP · EUR · SGD` (defaults to your display currency if supported, else USD), symbol-prefixed input, quick amounts in that currency.
   - **They receive** (live conversion box right underneath), big `≈ ₦40,000`, a `USD → NGN` chip, destination pills `NGN · KES · IDR · GBP · EUR · USD`, and a muted footnote: `1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`.
   - **Fee & speed comparison strip** (compact, before Confirm):
     - **Fiber Network**, `$0.00 fee · instant` · “Est. fee $0.00, the actual routing fee is returned by the node on settlement (shown on the receipt) · Est. arrival: instant off-chain channel.”
     - **Traditional remittance (~6%, illustrative)**, `~6% · 1–3 days` · e.g. `Would lose ≈ $1.50 and take 1–3 days, your contact would get ≈ ₦37,600 instead of ≈ ₦40,000.`
     - Footnote: “Traditional remittance is an illustrative estimate (~6% fee, 1–3 days), not a live quote. Rates shown are Kivo reference rates for display; nothing is converted.”
4. **Confirm & rule check**, the passkey threshold (`rules.requirePasskeyAboveUsd`, default $25) is compared against the **USD settlement amount**, so `£20` (≈ $25.32) also triggers it. Above the threshold a passkey sheet opens: **“Confirm $30.00 to Ada”** + **“Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.”** → **Confirm with Passkey** (WebAuthn virtual authenticator / real passkey) → owner snapshot synced to `POST /api/wallet/session`, then intent-only `POST /api/fiber/pay` (`amountUsd`, `payee`, `memo`) → live `new_invoice` on the single configured recipient node + `send_payment` + `get_payment`, or the labelled sandbox when no node answers. Policy fields are never sent in the pay body; the server enforces them from the sealed session.
5. **Dual-currency receipt**, on the settled receipt, right under the amount/title:
   - **Cross-border corridor** band with chip `USD → NGN`, **You send** `$30.00` → **Ada receives** `₦48,000`, then `≈ $30.00 Test Dollars · 1 USD = ₦1,600 · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`.
   - Type **Cross-border send**; Payee `Ada`; Mode **Live Fiber Testnet** (or **Interactive Sandbox**); Settlement = measured latency; Routing fee `$0.00 (measured)`; real Fiber payment hash + Copy; **Done**.
   - The receipt reopens from **Activity** after reload with the same corridor band (metadata persisted on the ledger tx).
   - When the send went to a saved contact, the receipt also has a **Payout details** row: `Bank account · GTBank · •••• 6789` + “Saved contact · bank / mobile money payout rail coming soon” (masked snapshot only, see data model).

### Quote math (`src/lib/corridor.ts`)

```
usdAmount    = round2(sendAmount / rate(sendCurrency))      // Test Dollars that settle
receiveAmount = roundToLocal(usdAmount * rate(receiveCurrency), receiveCurrency)
rate         = rate(receiveCurrency) / rate(sendCurrency)   // e.g. 1 GBP = KSh 163.92
remittanceFee = roundToLocal(sendAmount * 0.06, sendCurrency)
remittanceReceive = roundToLocal(usdAmount * rate(receive) * 0.94, receiveCurrency)
```

Worked examples: `$25 → ₦40,000` · `£25 → KSh 4,099` (1 GBP = KSh 163.92) · `S$25 → Rp 302,292` (1 SGD = Rp 12,089.55) · `$30 → ₦48,000` · `$10 → ₦16,000`. Same-currency sends (`USD → USD`) show “Same currency”, no conversion and no corridor band.

## Flow 2, Requesting a cross-border payment (recipient → sender)

**Where:** `Pay → Receive` (`/pay?tab=receive`).

1. **Recipient builds the request:** Show as `Sam`, **Request amount** in the chosen **They pay in** currency (`USD · Test Dollars`, `NGN`, `KES`, `IDR`, `GBP`, `EUR`), optional **What’s it for?** (`Textbooks`). Typing `16000` with `NGN` selected shows live: *“Requested in NGN · ₦16,000 ≈ $10.00 Test Dollars at the Kivo reference rate. Settles in Test Dollars over Fiber.”* → **Update Kivo Code**.
2. **The card + QR + link:** headline **₦16,000**, `≈ $10.00 Test Dollars · for Sam · “Textbooks”`, “Requested in NGN at the Kivo reference rate · Settles in Test Dollars over Fiber.” The link carries `amount=10.00` (Test Dollars, always what settles) plus optional display context `cur=NGN&local=16000`:
   `https://…/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000`
   The existing raw Fiber invoice section still creates the live/sandbox invoice for the USD amount ($10.00).
3. **Sender scans the QR or opens the link** (works via camera scan, paste, or direct link):
   - The Kivo Code sheet shows **“Sam requested ₦16,000 for “Textbooks””**, `≈ $10.00`, and a corridor band: **Cross-border corridor · USD → NGN**, You send `≈ $10.00` → Sam receives `₦16,000`, *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”*.
   - Pick **Pay from** (Wallet or an allowance key) → **Pay $10.00 from Wallet** (button labels stay in Test Dollars) → settles over Fiber live/sandbox.
4. **Receipt:** `You → Sam`, memo “Textbooks”, corridor band **USD → NGN · You send $10.00 → Sam receives ₦16,000** with the same honest footnote, measured latency, routing fee, payment hash, mode badge.

### Kivo Code payload additions (`src/lib/kivo-code.ts`)

- `buildKivoCodeLink`: when `localCurrency` (non-USD) + `localAmount` are present → adds `cur=…&local=…`; backward compatible with every existing code/link.
- `parseKivoCode`: reads `cur` + `local` only when `cur` is a known currency, not `USD`, and `local` is a finite number `> 0` (≤ 1e12); otherwise ignored.

## Three touches that sell “cross-border”

1. **Corridor tag on contacts & receipts**, contacts show `city · currency` pills; every corridor receipt has the `USD → NGN` (or `GBP → IDR`, …) corridor band at the top; request sheets show the corridor band too.
2. **Reference-rate footnote**, under the conversion box and on the receipt: *“Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”* (live) or *“… · Simulated in Interactive Sandbox”* (sandbox).
3. **Switch view**, corridor chips (`US → Nigeria`, `UK → Kenya`, `SG → Indonesia`, `EU → Nigeria`) plus separate **You send in** / **They receive in** currency pills flip the conversion instantly before sending.

## Data model

```ts
// src/lib/fiber/types.ts
export type PayoutMethod = 'bank' | 'mobile_money';

/** Owner-saved recipient with the payout details they entered (stored in the wallet ledger). */
export interface SavedContact {
  id: string;
  name: string;
  city?: string;
  country?: string;
  currency: CurrencyCode;   // destination currency, e.g. NGN
  method: PayoutMethod;     // 'bank' | 'mobile_money'
  provider?: string;        // bank name or mobile money provider, e.g. GTBank / GoPay
  accountNumber: string;    // bank account number or mobile money number (saved by the owner)
  createdAt: string;
}

/** Masked snapshot stored on a settled send, last 4 characters only. */
export interface PayoutSnapshot {
  method: PayoutMethod;
  provider?: string;
  last4: string;
}

export interface CorridorTransfer {
  sendCurrency: CurrencyCode;    // USD | GBP | EUR | SGD | …
  receiveCurrency: CurrencyCode; // NGN | KES | IDR | GBP | EUR | USD
  sendAmount: number;            // in sendCurrency units, e.g. 30
  receiveAmount: number;         // in receiveCurrency units, e.g. 48000
}
// WalletData.contacts: SavedContact[]           , [] for fresh/invited real wallets; demo seed ONLY in the demo wallet
// WalletTransaction.corridor?: CorridorTransfer , optional display metadata
// WalletTransaction.payout?: PayoutSnapshot     , optional masked payout snapshot (last 4 only)
```

- `CurrencyCode` gains `'SGD'` (rate 1.34; appears in the display-currency picker too).
- `WalletData.contacts` is normalized on load (`normalizeContacts`: ≤ 40 contacts, known currency, account ≥ 4 alphanumeric chars, method defaults to `bank`). Legacy wallets without contacts load with `contacts: []`.
- **Contact context API:** `contacts`, `addContact(input)`, `updateContact(id, input)`, `removeContact(id)` (owner-only; dependents get an error). `sanitizeContactInput` trims name/city/country/provider/account number and validates the account number.
- **Real vs demo:** `createFreshWalletData` / `createInvitedWalletData` → `contacts: []`. `createDemoData` (and `resetDemo`) → 4 seeded demo contacts from `DEMO_SEED_CONTACTS` (`contact_demo_1…4`). Demo contacts are never copied into the real wallet; the demo wallet never writes to the real storage key.
- `ownerSend(amountUsd, payee, memo?, corridor?, payout?)` / `spendWithKey(keyId, amountUsd, payee, memo?, corridor?, payout?)` sanitize the corridor and the payout snapshot and attach them only to **settled** transactions. `sanitizePayout` keeps `{ method, provider?, last4 }` only, the full account number stays in `contacts` and is never copied onto transactions or receipts. Settlement always uses `amountUsd` (Test Dollars); `/api/fiber/pay` is unchanged.
- Corridor + payout metadata survive localStorage reload and are shown by `ReceiptModal` from any entry point (immediate receipt or Activity).
- `buildKivoCodeLink` / `parseKivoCode`: optional `cur` + `local` (local-currency request context, display only).

## Honesty rules

- Local amounts are prefixed `≈` and always paired with the Test Dollar amount that actually moves.
- Rates are fixed Kivo reference rates, labelled “reference rate (demo)” / “for display”.
- The remittance comparison is labelled illustrative (~6%, 1–3 days, not a live quote).
- No conversion/FX/payout claim anywhere; cash-out remains a Demo-mode roadmap screen.
- Saved bank / mobile money details are stored on the contact only; the Send screen and receipt show a masked summary (`•••• 6789`) with “payout rail coming soon”. No bank or mobile money transfer is dispatched and no receipt claims one was.
- The payment itself is a normal Fiber-settled Test Dollar send (`/api/fiber/pay`), never a claim of cross-border fiat settlement.
- Seeded demo contacts (`Sam`, `Ada`, `Budi`, `Wanjiku`) exist **only in the demo wallet**; real wallets start with zero saved contacts.

## Code map

- `src/lib/corridor.ts`, presets, `DEMO_SEED_CONTACTS`, `PAYOUT_METHOD_LABEL`, `accountLast4`, `maskAccount`, `contactTag`, `payoutSummary`, `buildCorridorQuote`, `corridorFromQuote`, `corridorFromUsd`, `corridorRateText`, `settleNote`, `sanitizeCorridor`, `senderCurrencyFor`.
- `src/lib/currency.ts`, `formatLocal`, `formatMoney` (now via `formatLocal`), SGD reference rate.
- `src/lib/fiber/types.ts`, `CorridorTransfer`, `SavedContact`, `PayoutMethod`, `PayoutSnapshot`, `WalletTransaction.corridor` / `.payout`, `CurrencyCode` + SGD.
- `src/lib/kivo-code.ts`, `localCurrency` / `localAmount` build + parse (`cur`, `local`).
- `src/context/WalletContext.tsx`, `WalletData.contacts` (normalize + fresh/invited `[]` + demo seed), `addContact` / `updateContact` / `removeContact`, `ownerSend` / `spendWithKey` optional corridor + payout params (sanitized, settled tx only); `CURRENCY_CODES` + SGD.
- `src/app/pay/page.tsx`, Send tab (saved contacts row + empty state + Add tile + Manage, payout details on file block, chips, You send / They receive conversion box, footnote, fee & speed strip, passkey confirm line, ContactFormSheet/ContactsSheet wiring, `?add=1` / `?to=Name` handling); Receive tab (request currency pills, note field, USD equivalent, local-currency Kivo Code card); Send subtitle.
- `src/components/ContactFormSheet.tsx`, Add/Edit contact sheet (name, payout method, bank / provider, account / mobile money number, currency, city, country, validation).
- `src/components/ContactsSheet.tsx`, Manage saved contacts (masked payout summaries, Edit, Delete, Add; demo note only in demo wallet).
- `src/components/SendAgainRow.tsx`, Home “Send again” now lists saved contacts (empty real wallet → “Add a saved contact to send again” link to `/pay?tab=send&add=1`).
- `src/components/ScannedPaySheet.tsx`, local-currency request header, corridor band + footnote, corridor attached to wallet/key payments.
- `src/components/ReceiptModal.tsx`, “Cross-border corridor” band + footnote, Payout details row (masked snapshot + “payout rail coming soon”), Type “Cross-border send”.

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

Playwright (`corridor-test.mjs`, local live-mode app with both `fnn` nodes; fresh owner wallet, USD display), **all 11 sections passed, zero page/console errors, exactly 2 live `/api/fiber/pay` calls**:

1. Fresh owner wallet funded with **$100** Test Dollars; ledger asserts **zero saved contacts** (no demo seed in real wallets).
2. Home “Send again” shows no demo contacts and an **“Add a saved contact to send again”** link → opens `/pay?tab=send&add=1` with the Add contact sheet. Empty save → “Add the contact’s name.”; name only → “Add the bank account number (at least 4 digits).”; then saved **Ada**, Bank account, GTBank, `0123456789`, NGN, Lagos, Nigeria → contact tagged **Ada · Lagos (NGN)**, selected, payee = Ada, **Payout details on file** block shows `Bank account · GTBank · •••• 6789` + “bank / mobile money payout rail is coming soon, this send settles in Test Dollars over Fiber”; contact stored in the ledger with its full details.
3. **Add** tile → **Budi**, Mobile money, GoPay, `0812 3456 7890`, IDR, Jakarta, Indonesia → selected, payout `Mobile money · GoPay · •••• 7890`, receive currency follows IDR. **Manage** sheet lists both masked summaries (never the full numbers) → **Delete Budi** leaves only Ada. Re-selecting Ada restores the block; typing a different payee clears it.
4. Corridor chips present + default `US → Nigeria` active; `$25` → **≈ ₦40,000** with `1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`; fee strip `Fiber Network · $0.00 fee · instant` vs `Traditional remittance · ~6% · 1–3 days` (“Would lose ≈ $1.50 … ≈ ₦37,600 instead of ≈ ₦40,000”, labelled not a live quote / nothing converted); payout details stay visible while quoting.
5. Switch view: `UK → Kenya` → `£25 ≈ KSh4,099` (1 GBP = KSh 163.92); `SG → Indonesia` → `S$25 ≈ Rp302,292` (1 SGD = Rp 12,089.55).
6. Back to `US → Nigeria`; `$30 → ≈ ₦48,000`; passkey banner + `Send $30.00 → ₦48,000` → confirm sheet “Confirm $30.00 to Ada” + “Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.” → **Confirm with Passkey**.
7. Receipt: corridor band `USD → NGN · You send $30.00 → Ada receives ₦48,000` with the live footnote, **Payout details** `Bank account · GTBank · •••• 6789` + “Saved contact · bank / mobile money payout rail coming soon”, Type **Cross-border send**, Mode **Live Fiber Testnet**, measured settlement (343 ms), routing fee `$0.00 (measured)`, real payment hash; `0123456789` never appears on the receipt or the tx; ledger tx `corridor {USD→NGN, 30, 48000}` + `payout {bank, GTBank, 6789}` + real hash; balance $100 → $70; the contact keeps the full account number in `contacts`; **channel moved 30 CKB**.
8. Activity → `You → Ada` reopens the corridor band + payout details after reload.
9. Receive tab: `Sam` / `Textbooks` / **NGN** / `16000` → `≈ $10.00 Test Dollars`; card **₦16,000**, link `/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000`.
10. Opening the link → “Sam requested ₦16,000 for “Textbooks”” + corridor band → **Pay $10.00 from Wallet** → corridor receipt `$10.00 → Sam receives ₦16,000`; tx `You → Sam` `-10` `corridor {USD→NGN, 10, 16000}`; balance $70 → $60; **channel moved 10 CKB**.
11. Demo wallet (`Try the demo`): Pay → Send shows the **4 seeded demo contacts** (Sam, Ada, Budi, Wanjiku) with masked payout details for Ada; Manage says “Demo wallet · sample contacts seeded for the tour”; real storage stays untouched (`kivo.wallet.v3` null) and the demo ledger holds 4 contacts.

In the passing run the live channel moved **40 CKB**: owner local **205.65 → 165.65 CKB**, remote **194.35 → 234.35 CKB**. After later regression runs (light UI redesign pass, then the CKB & Fiber channel pass: corridor 40 CKB + money 0.5 CKB + household 4.5 CKB + a $1 CKB send) the channel reads **owner local 69.65 CKB / remote 330.35 CKB**.

Production (`prod-corridor-check.mjs`, hosted Vercel = Interactive Sandbox): fresh real wallet shows the empty saved-contacts state; saves **Ada** (GTBank `0123456789`, NGN, Lagos) via the Add contact sheet → contact + payout details on file → `$25 ≈ ₦40,000` with the footnote ending “Simulated in Interactive Sandbox”; chips flip live (`KSh4,099`, `Rp302,292`); passkey-confirmed `$30 → ₦48,000` sandbox send → corridor receipt with **Payout details** row, **Interactive Sandbox** mode + simulated footnote; local-currency request `₦16,000` → `≈ $10.00` link → sender sheet → `$10.00` sandbox receipt; no page errors, zero live Fiber calls.
