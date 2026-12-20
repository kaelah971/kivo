<div align="center">

# Kivo

### Give out a key, not your wallet.

**Passkey-secured family allowance wallet for Fiber Network testnet.** Keep your wallet; give family, an AI agent or a shop till a key with its own cap and end date. The server Policy Layer approves or refuses every payment before money moves; refusals move $0.00. Test Dollars only: no real money.

**Verified:** **9/9** hosted production HTTP probes and **61** hosted browser assertions pass (Interactive Sandbox) · a post-guard live Fiber Testnet UI run on **3 fresh test wallets** settled three **$1.50** payments in **213 / 216 / 208 ms** with **$0.00** measured fee · **240 tests in 9 files** pass · a **$12.00** spend on a $10.00 per-tap key returns HTTP **403 `KEY_TAP_LIMIT`** and moves **$0.00**.

[Hosted demo](https://kivo-ashen.vercel.app) · [4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · [Source](https://github.com/kaelah971/kivo)

<p>
  <a href="https://kivo-ashen.vercel.app"><img alt="Hosted demo: Interactive Sandbox" src="https://img.shields.io/badge/HOSTED%20DEMO-INTERACTIVE%20SANDBOX-0A8F68?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/releases/tag/demo-v2"><img alt="Live Fiber: local two-node Fiber Testnet" src="https://img.shields.io/badge/LIVE%20FIBER-LOCAL%20TWO--NODE%20TESTNET-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/actions/workflows/ci.yml"><img alt="CI: typecheck, test, build" src="https://github.com/kaelah971/kivo/actions/workflows/ci.yml/badge.svg"></a>
</p>

**Hosted demo:** Interactive Sandbox (deployed) | **Live Fiber:** local two-node Fiber Testnet (film + recorded receipts, not hosted) | **Testnet only, no real money**

<a href="https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4"><img src="docs/media/demo-poster.webp" alt="Kivo demo film poster: Give out a key, not your wallet." width="600"></a>

</div>

---

**For judges:** read [The whole app in 60 seconds](#the-whole-app-in-60-seconds) (real captures of every screen in demo mode) → [Try the demo](https://kivo-ashen.vercel.app) (no signup or passkey) → run the [60-second verify commands](#verify-in-60-seconds) → watch the [4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4).

## Verify in 60 seconds

```bash
npm ci
npm run verify   # tsc --noEmit + vitest run: 240 tests in 9 files
npm run build
python scripts/verify_claims.py --claims evidence/claims.json --run --markdown   # 10/10 claims pass
```

The curl sequence below targets the **deployed hosted site** (Interactive Sandbox; same sequence works locally with `BASE=http://localhost:3000` after `npm start`):

```bash
BASE=https://kivo-ashen.vercel.app

# 1. Mode: hosted returns sandbox, both local Fiber RPCs unreachable from Vercel
curl -s $BASE/api/fiber/status

# 2. Open an opaque sandbox session (cookie jar: cookies.txt)
curl -s -c cookies.txt -X POST $BASE/api/wallet/session -H 'content-type: application/json' \
  -d '{"walletId":"readme_demo","balanceUsd":45,"rules":{"globalMaxPerTapUsd":50,"defaultWeeklyAllowanceUsd":30,"requirePasskeyAboveUsd":25,"panicFreezeAll":false,"restrictToAllowlist":true,"allowedPayees":["Campus Cafe"]},"keys":[{"id":"key_sam","kind":"allowance","label":"Sam (Uni Brother)","period":"weekly","periodLimitUsd":30,"spentInPeriodUsd":1.5,"maxPerTapUsd":10,"expiresAt":"2027-12-31T23:59:59.000Z","frozen":false}]}'
# -> {"ok":true,"session":{...,"liveAuthorized":false}} + Set-Cookie: kivo_session=...; HttpOnly; SameSite=Lax; Secure

# 3. In-cap $1.50 spend -> 200 settled, mode "sandbox", recipientMode "single_configured_demo_node"
curl -s -b cookies.txt -c cookies.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' \
  -d '{"amountUsd":1.5,"payee":"Campus Cafe","keyId":"key_sam","memo":"Lunch"}'

# 4. Over-cap $12.00 on a $10.00 per-tap key -> 403 KEY_TAP_LIMIT, nothing dispatched
curl -s -i -b cookies.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' \
  -d '{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam"}'

# 5. Tampered body (injects key, rules, balance) -> 400 POLICY_STATE_NOT_ACCEPTED
curl -s -i -b cookies.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' \
  -d '{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam","key":{"maxPerTapUsd":1000},"rules":{"globalMaxPerTapUsd":1000},"ownerBalanceUsd":100000}'

# 6. Invalid expiry in a payment body -> 400 POLICY_STATE_NOT_ACCEPTED (field expiresAt)
curl -s -i -b cookies.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' \
  -d '{"amountUsd":1.5,"payee":"Campus Cafe","keyId":"key_sam","expiresAt":"not-a-date"}'

# 7. No session cookie -> 401 SESSION_REQUIRED
curl -s -i -X POST $BASE/api/fiber/pay -H 'content-type: application/json' \
  -d '{"amountUsd":1.5,"payee":"Campus Cafe","keyId":"key_sam"}'

# 8. Server session after step 3: spent 3.00, balance 43.5 (cookie re-sealed by the settled spend)
curl -s -b cookies.txt $BASE/api/wallet/session
```

Every result above is **hosted Interactive Sandbox**; no real funds move. Automated evidence: `node scripts/http-evidence.mjs --check all` (local build, 6 checks), `node scripts/hosted-evidence.mjs --check all` (deployed, 9 checks, C9), `node scripts/hosted-browser-check.mjs --write-receipts` (deployed headless Chromium at 1440x900, 430x932 and 390x844; 61 assertions, C10; finds Chromium via `CHROME_PATH`, installed Chrome/Edge or Playwright cache). The post-guard live Fiber UI run (C7/C8) is automated by `node scripts/live-testnet-check.mjs` beside two local `fnn` nodes (spends 4.5 test CKB per run). Committed automated suite: Vitest (240 tests in 9 files) plus these browser evidence scripts.

## What it proves

| Number | What it means | Receipt |
| --- | --- | --- |
| **403 KEY_TAP_LIMIT on $12.00 vs $10.00 cap** | Kivo's payment API refuses a $12.00 spend on a $10.00 per-tap key with HTTP 403 KEY_TAP_LIMIT and moves $0.00 (local production build). | [receipt](evidence/receipts/http-over-cap.txt) |
| **$1.50 settled; spent $1.50 -> $3.00** | Kivo's payment API settles the $1.50 in-cap spend in Interactive Sandbox and updates server spent 1.50 -> 3.00 and balance 45.00 -> 43.50. | [receipt](evidence/receipts/http-in-cap.txt) |
| **400 POLICY_STATE_NOT_ACCEPTED** | Tampered policy fields in a payment body (key, rules, ownerBalanceUsd) return HTTP 400 POLICY_STATE_NOT_ACCEPTED; no settlement. | [receipt](evidence/receipts/http-tamper.txt) |
| **240 tests in 9 files** | Vitest suite passes: policy, session crypto, snapshot validation, rate limiter, recovery crypto and API route tests. | [receipt](evidence/receipts/npm-test.txt) |
| **205 ms, $0.00 measured fee, hash 0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e** | Earlier pre-guard local two-node Fiber Testnet run (18 Dec 2026): $1.50 allowance spend settled in 205 ms with $0.00 measured fee (not hosted). | [receipt](evidence/live-runs.md) |
| **A small group of real testnet users (owner-reported; exact external count not recorded)** | Owner reports a small group of real testnet users (external; exact count and dates not in repo; testnet only, no real funds). | [receipt](evidence/testnet-pilot.md) |
| **3 fresh wallets, 3 live payments: 213 / 216 / 208 ms, $0.00 fee, hash 0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3** | Post-guard Live Fiber Testnet UI run (2026-12-19, local fnn v0.10.1): 3 fresh synthetic verification wallets each settled $1.50 live in 213, 216 and 208 ms with $0.00 fee; 4 UI refusals (3 KEY_TAP_LIMIT, 1 KEY_FROZEN) moved $0.00; channel owner local 172.15 -> 167.65 CKB / recipient remote 227.85 -> 232.35 CKB. Three distinct full hashes are in evidence/live-runs-2026-12-19/payments.json. | [receipt](evidence/live-runs-2026-12-19/run-receipt.txt) |
| **3 fresh testnet wallets (synthetic verification personas; not external customers)** | Separate from owner-reported external users, 3 fresh testnet wallets were created and used through the app UI on 2026-12-19 (Audit Owner NGN owner, Audit Teen USD invited dependent, Audit Carer IDR owner); synthetic verification personas, not external customers. | [receipt](evidence/testnet-pilot.md) |
| **Hosted HTTP probes 9/9 PASS (sandbox; 401/400/403 enforced)** | Deployed https://kivo-ashen.vercel.app passes 9/9 hosted HTTP probes: landing 200 updated metadata; status sandbox; HttpOnly/SameSite=Lax/Secure session liveAuthorized=false; $1.50 settles sandbox (spent 1.50 -> 3.00, balance 45 -> 43.50); $12 -> 403 KEY_TAP_LIMIT; tampered body -> 400 POLICY_STATE_NOT_ACCEPTED; no session -> 401 SESSION_REQUIRED; invalid expiry -> 400; owner sync keeps spent 3.00. | [receipt](evidence/receipts/hosted/hosted-summary.txt) |
| **Hosted browser check: 61 assertions PASS ($1.50 sandbox settled; $12 and frozen 403)** | Deployed https://kivo-ashen.vercel.app in headless Chromium (1440/430/390 widths): 61 assertions pass; pill says Testnet build + Hosted demo runs in Interactive Sandbox; film links resolve; Try the demo settles $1.50 sandbox, refuses $12 (403 KEY_TAP_LIMIT) and frozen spend (403 KEY_FROZEN); no unexpected console errors. | [receipt](evidence/receipts/hosted/hosted-playwright.txt) |

**Measured** claims are real HTTP or headless-Chromium checks against the deployed hosted site or a local production build, or the committed test runner. **Testnet** claims are recorded local two-node Fiber Testnet runs, verified test wallets from the post-guard UI run, or owner-reported external users; their commands check the committed receipts and JSON, not re-run the nodes or the UI.

## The whole app in 60 seconds

Judges: you do not need to click through every tab. These are real captures of the app in demo mode. Try the demo for the live flow.

Captured from the hosted production app (`kivo-ashen.vercel.app`, Interactive Sandbox) at 390x844 (Chromium DPR 2, 660x1428 WebP) with `scripts/capture-readme-screens.mjs`: every screenshot shows the seeded demo wallet (or the throwaway synthetic "Demo Restore" wallet for the restore preview), real numbers from the recorded runs, and no secrets, real phrases, passkeys or personal data. Mode labels: *Interactive Sandbox* = hosted demo, simulated Test Dollars only; *Test preview* = test-mode shop/terminal ledger; *Simulated preview* = test card, savings yield, FX/payout; *Local Fiber Testnet (film/recorded)* = recorded local two-node testnet run, not hosted.

| Demo-mode screen | Demo-mode screen |
| --- | --- |
| <img src="docs/media/screens/home.webp" width="300" alt="Kivo Home screen in Interactive Sandbox: $45.00 Test Dollars balance, Add money, Send, Receive, Cash out, savings pots at $0.00 and Sam's allowance key"><br>**Home** · *Interactive Sandbox*<br>$45.00 in Test Dollars with the Interactive Sandbox badge, quick actions (Add money, Send, Receive, Cash out · Soon), savings at $0.00, Sam’s weekly allowance and the Wallet Rules shortcut. | <img src="docs/media/screens/keys.webp" width="300" alt="Keys screen: Sam (Uni Brother) family allowance key, $1.50 spent of $30.00 a week, $10.00 max per tap, Freeze key switch, Spend $1.50 and Try $12.00"><br>**Keys & limits** · *Interactive Sandbox*<br>Sam’s Family allowance key: $1.50 spent of $30.00 a week, $10.00 max per tap, ends Dec 20, 2027, a one-tap Freeze switch and the Spend $1.50 / Try $12.00 test buttons. |
| <img src="docs/media/screens/allowance-form.webp" width="300" alt="Give an Allowance sheet: recipient Demo Niece, Weekly period, end date, $30 weekly cap, $10 max per tap, preview with $50 global ceiling and allowlist"><br>**Give an Allowance** · *Interactive Sandbox*<br>Recipient, weekly or daily period, end date, cap ($30/week) and max per tap ($10), with a live preview of the $50 global ceiling and the allowance allowlist. | <img src="docs/media/screens/keys-settled.webp" width="300" alt="Receipt: Payment settled -$1.50 for Sam (Uni Brother) to Campus Cafe, Interactive Sandbox receipt, mode Interactive Sandbox, routing fee $0.00"><br>**Allowed $1.50 receipt** · *Interactive Sandbox*<br>“Payment settled −$1.50” (Sam → Campus Cafe): “Interactive Sandbox receipt, simulated for this demo. No testnet funds moved.”, mode Interactive Sandbox, $0.00 routing fee and the sandbox settlement time. |
| <img src="docs/media/screens/keys-refused.webp" width="300" alt="Keys card after Try $12.00: Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap; $3.00 spent of $30.00 a week"><br>**Refused $12.00 tap** · *Interactive Sandbox*<br>After Try $12.00: “Blocked: Exceeds Sam (Uni Brother)’s $10.00 max per tap.” The server Policy Layer refuses it before dispatch and $0.00 moves; spent stays $3.00 of $30.00. | <img src="docs/media/screens/rules.webp" width="300" alt="Wallet Rules: global max per tap $50, default weekly allowance $30, passkey confirmation above $25, allowlist with Campus Cafe, Mia's Bakery, Transit, Bookshop"><br>**Wallet Rules** · *Interactive Sandbox*<br>Owner guardrails: global max per tap $50, default weekly allowance $30, passkey confirmation above $25 and the allowance allowlist (Campus Cafe, Mia’s Bakery, Transit, Bookshop). |
| <img src="docs/media/screens/rules-frozen.webp" width="300" alt="Wallet Rules with Panic Switch: Freeze All Keys on and the red alert All keys are blocked right now, every key spend returns PANIC_FREEZE"><br>**Panic Switch on** · *Interactive Sandbox*<br>Panic Switch: Freeze All Keys is on: “All keys are blocked right now, every key spend returns PANIC_FREEZE.” | <img src="docs/media/screens/frozen-refusal.webp" width="300" alt="Keys card with Panic Freeze on: Blocked: Panic Freeze is active in Wallet Rules"><br>**Frozen refusal** · *Interactive Sandbox*<br>With Panic Freeze on, Spend $1.50 is refused: “Blocked: Panic Freeze is active in Wallet Rules.” $0.00 moved. |
| <img src="docs/media/screens/pay-scan.webp" width="300" alt="Pay Scan tab: camera unavailable fallback, paste a Kivo payment link, Show my code instead, demo Kivo Codes including Campus Cafe $1.50"><br>**Pay · Scan** · *Interactive Sandbox*<br>Camera scan (no camera in the capture browser), paste-a-link, upload QR, “Show my code instead” and demo Kivo Codes such as Campus Cafe $1.50. | <img src="docs/media/screens/corridor.webp" width="300" alt="Pay Send tab: $25.00 to Ada shows They receive about ₦40,000 at 1 USD = ₦1,600, Simulated in Interactive Sandbox"><br>**Corridor quote** · *Simulated preview*<br>Pay → Send to saved contact Ada: $25.00 shows “They receive ≈ ₦40,000” at 1 USD = ₦1,600, marked Simulated in Interactive Sandbox. Sends settle in Test Dollars; FX and payout are roadmap. |
| <img src="docs/media/screens/receipt-corridor.webp" width="300" alt="Corridor receipt: Payment settled -$5.00, USD to NGN, You send $5.00, Ada receives ₦8,000, Simulated in Interactive Sandbox, Interactive Sandbox receipt"><br>**Corridor receipt** · *Simulated preview*<br>A $5.00 send to Ada: the corridor band shows $5.00 → ₦8,000 at the Kivo reference rate, “Simulated in Interactive Sandbox”, plus the Sandbox receipt notice; payout details on file say the rail is coming soon and nothing is paid out. | <img src="docs/media/screens/pay-receive.webp" width="300" alt="Pay Receive tab: Your Kivo Code $10.00 for Kivo Owner with QR code, Kivo Code link, Share code and Copy link"><br>**Receive · Kivo Code** · *Interactive Sandbox*<br>Your Kivo Code for a $10.00 request: QR, Kivo Code link and share/copy. Another Kivo wallet scans or pastes it and settles in Interactive Sandbox here. |
| <img src="docs/media/screens/receive-invoice.webp" width="300" alt="Receive tab showing an Interactive Sandbox invoice badge, raw invoice and the notice Sandbox invoice for demo only, not payable on Fiber Testnet"><br>**Receive on Fiber** · *Interactive Sandbox*<br>The wallet address (test format) and invoice card are stamped “Interactive Sandbox invoice”: “Sandbox invoice for demo only, not payable on Fiber Testnet.” Live invoices exist only in local live mode; per-user Fiber receiving is coming soon. | <img src="docs/media/screens/add-money.webp" width="300" alt="Add money sheet with Demo mode banner: card, bank and live Fiber top-ups are not connected on this hosted demo; Add Test Dollars button"><br>**Add money** · *Interactive Sandbox*<br>“Demo mode: Card, bank and live Fiber top-ups aren’t connected on this hosted demo.” The Fiber address is a placeholder and “Add Test Dollars” opens the faucet. |
| <img src="docs/media/screens/activity.webp" width="300" alt="Activity: December net +$38.50, You to Ada -$5.00 SANDBOX, refused $1.50 and $12.00 attempts tagged REFUSED with no funds moved"><br>**Activity & receipts** · *Interactive Sandbox*<br>December net +$38.50: the $5.00 send, the refused $12.00 tap and the refused frozen $1.50 are tagged SANDBOX or REFUSED, with “no funds moved” on refusals. | <img src="docs/media/screens/recovery.webp" width="300" alt="Recovery phrase screen in the demo wallet: Demo wallets don't need a backup"><br>**Recovery phrase** · *Interactive Sandbox*<br>In the demo wallet this screen says “Demo wallets don’t need a backup”. Real wallets get a 12-word BIP39 recovery phrase and an AES-256-GCM encrypted backup file. |
| <img src="docs/media/screens/restore.webp" width="300" alt="Restore wallet screen with empty 12-word recovery phrase and encrypted backup file fields"><br>**Restore wallet** · *Interactive Sandbox*<br>Works without opening a wallet: enter the 12-word recovery phrase and load the encrypted backup file (or paste a backup code); everything unlocks locally in the browser and nothing is sent anywhere. | <img src="docs/media/screens/restore-preview.webp" width="300" alt="Backup unlocked for the throwaway Demo Restore wallet: same address, $25.00 balance, 1 key, 1 receipt, Create my passkey and restore wallet"><br>**Restore preview** · *Interactive Sandbox*<br>A throwaway synthetic backup unlocked locally (the phrase is never shown): “Backup unlocked · Ready to restore”, $25.00 balance, 1 key, 1 receipt, before creating a new passkey. |
| <img src="docs/media/screens/shop.webp" width="300" alt="Shop landing: Open a shop with limits on every sale, phone pairing, shop balance and stall QR menu features"><br>**Shop** · *Test preview*<br>Before opening: “Open a shop” explains per-sale and daily limits, phone pairing, the shop balance and stall link. Till sales move simulated Test Dollars; real acquiring is coming soon. | <img src="docs/media/screens/shop-today.webp" width="300" alt="Shop Today for Demo Corner Shop: taken today $5.50, shop balance $5.50, fees $0.00, 2 of 4 set up, recent sale tagged SHOP"><br>**Shop Today** · *Test preview*<br>After opening “Demo Corner Shop” ($25.00 per sale · $100.00 per day limits) and one $5.50 till sale: taken today $5.50, shop balance $5.50, fees $0.00, checklist 2 of 4 and a recent sale tagged SHOP. |
| <img src="docs/media/screens/shop-till.webp" width="300" alt="Shop Charge tab till keypad: $5.50 with note Lunch, Customer pays $5.50 in Test Dollars, simulated"><br>**Till keypad** · *Test preview*<br>The Charge tab till: $5.50 with note “Lunch”, “Customer pays $5.50 in Test Dollars · simulated”. A test till records a simulated Test Dollar sale, with no real customer payment or Fiber dispatch. | <img src="docs/media/screens/shop-sale-receipt.webp" width="300" alt="Shop sale receipt: Shop sale recorded +$5.50, test shop sale, simulated customer payment, mode Shop test (simulated)"><br>**Shop sale receipt** · *Test preview*<br>“Test shop sale, simulated customer payment credited to your shop balance in Test Dollars… No real customer, real money or Fiber payment is involved.” Mode: Shop · test (simulated), $0.00 fee. |
| <img src="docs/media/screens/shop-stall.webp" width="300" alt="Shop Stall tab: Demo Corner Shop stall with QR code, shareable stall link, Share and Copy link buttons"><br>**Stall & QR** · *Test preview*<br>The stall is a shareable link + QR carrying the shop name, tagline and menu. External stall order sync is coming with a backend; till sales on this device record instantly. | <img src="docs/media/screens/shop-menu.webp" width="300" alt="Shop stall menu: Jollof rice $8.50, Grilled chicken $6.00, Fried plantain $3.00 with an Add to menu form"><br>**Stall menu** · *Test preview*<br>Menu items in Test Dollars: Jollof rice $8.50, Grilled chicken $6.00, Fried plantain $3.00, with the owner’s add/remove controls. Customers pick an item and pay from their own phones. |
| <img src="docs/media/screens/shop-terminal.webp" width="300" alt="Pair a phone form: family member's key Sam (Uni Brother), phone name Sam's phone, per-sale limit $25, daily limit $100, Create pairing code"><br>**Staff phone terminal** · *Test preview*<br>Pair a phone: pick a family member’s key, phone name and tighter per-sale/daily limits, then a one-time 6-character code + QR that makes that profile a till with payments only. Cross-device pairing is coming soon. | <img src="docs/media/screens/savings.webp" width="300" alt="Savings Personal tab: In personal savings $0.00, About 1.2% a year lately, TEST YIELD SIMULATED, save from balance $43.50"><br>**Savings** · *Simulated preview*<br>Personal pot $0.00 marked “TEST YIELD · SIMULATED”, “About 1.2% a year lately”, “It changes, and isn’t a promise”; $43.50 available to save. Test yield only. |
| <img src="docs/media/screens/savings-family.webp" width="300" alt="Savings Family tab: In family savings $0.00 with simulated test yield labels"><br>**Family savings** · *Simulated preview*<br>Family pot with the same simulated test yield labels and $0.00 balance. | <img src="docs/media/screens/savings-payout.webp" width="300" alt="Family payout plan: Withdraw to the Kivo wallet, $20 each month on the 20th at 09:00, next payout Jan 20, 2027, Save payout plan"><br>**Family payout plan** · *Simulated preview*<br>$20 monthly on the 20th at 09:00, next payout Jan 20, 2027: moves Test Dollars from Family savings to the Kivo wallet, capped by the balance. Background payouts while Kivo is closed are coming soon. |
| <img src="docs/media/screens/card.webp" width="300" alt="Dollar Card: Dollars for subscriptions, anywhere; TEST CARD visual, ISSUER COMING SOON, Get my card"><br>**Dollar Card** · *Simulated preview*<br>“Dollars for subscriptions, anywhere.” The card is stamped TEST CARD and ISSUER COMING SOON; Get my card starts a simulated one-tap ID check (no documents, no real KYC). | <img src="docs/media/screens/card-issued.webp" width="300" alt="Dollar Card issued: test card ending 6964, card balance $0.00, Kivo balance $43.50, ID check done (test), up to $150.00 a day, Top up and Freeze card"><br>**Dollar Card issued** · *Simulated preview*<br>After the test ID check: test card ···· 6964, card balance $0.00, “ID check done (test)”, up to $150.00 a day, top up from Kivo and freeze. Simulated Test Dollar ledger entries; no real card network or issuer. |
| <img src="docs/media/screens/ckb.webp" width="300" alt="CKB screen in Interactive Sandbox: no live CKB data; live CKB shows up when Fiber nodes are connected"><br>**CKB / Fiber** · *Interactive Sandbox*<br>“Interactive Sandbox · no live CKB data”: no testnet CKB moves in sandbox. Live mode on two local testnet nodes shows the real channel position and funding address. | <img src="docs/media/receipt-live.webp" width="300" alt="Recorded live Fiber Testnet receipt: $1.50 settled in 205 ms, $0.00 measured routing fee, live payment hash 0xb3ff...8eea3e"><br>**Local Fiber Testnet receipt** · *Local Fiber Testnet (film/recorded)*<br>Earlier recorded two-node testnet run on local `fnn` v0.10.1: $1.50 settled over Fiber channels in 205 ms, $0.00 measured routing fee, real hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e`. Every live payment settles to the single configured recipient node; the payee is a policy label. Hosted stays Interactive Sandbox. [Watch the 4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4). |
| <img src="docs/media/screens/keys-agent-form.webp" width="300" alt="New agent key form: A capped key for your AI agent, agent name Claude Research Agent, daily cap $10, max per request $2, end date"><br>**New agent key** · *Interactive Sandbox*<br>“A capped key for your AI agent.” Agent name, daily or weekly cap ($10/day), max per request ($2), end date and the $50 global ceiling; the agent holds only a scoped credential, never your wallet. | <img src="docs/media/screens/keys-agent.webp" width="300" alt="Agent keys section with Claude Research Agent: $0.00 spent of $10.00 a day, $2.00 max per tap, Spend $1.00 and Try $5.00 test buttons"><br>**Agent key** · *Interactive Sandbox*<br>Claude Research Agent under Agent keys: $0.00 spent of $10.00/day, $2.00 max per tap, ends Jan 3, 2027, one-tap Freeze, Spend $1.00 / Try $5.00 test buttons. A spending-key preview; API keys and webhooks are roadmap. |

## What is real vs simulated vs preview

| Layer | What it includes | Where it runs |
| --- | --- | --- |
| **Real in the hosted demo (Interactive Sandbox)** | Passkey UI, encrypted recovery backup/restore, server policy checks via sealed session, sandbox receipts and ledger, testnet faucet | Deployed [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app); verified by C9/C10 |
| **Live on local two-node Fiber Testnet (not hosted)** | Real `new_invoice`, `send_payment`, `get_payment`, hashes, measured latency/fee, channel view, receive invoice polling | Local app + two `fnn` v0.10.1 CKB testnet nodes + owner live token; post-guard 2026-12-19 UI run on 3 fresh test wallets (C7/C8); [evidence/live-runs.md](evidence/live-runs.md) |
| **Simulated previews (zero Fiber pay calls)** | Dollar Card, Savings/yield, Kivo Shop, stall, terminals, cash-out sheet | Local Test Dollar ledger; labelled test card, test yield, test shop, demo mode |
| **Display-only or roadmap** | Cross-border FX/payout, multi-payee routing, hosted Fiber node/LSP, cross-device sync, card issuing | Not built; labelled in app or roadmap |

## Testnet users

Kivo has been used on Fiber Testnet by a small group of real testnet users (owner-reported; exact external count, dates and corridors were not recorded in the repo) and, separately, in **3 verified fresh-wallet testnet sessions** on **19 Dec 2026** (synthetic verification personas, not external customers: 3 live settled payments at 213, 216 and 208 ms, $0.00 fee, 4 policy refusals). Testnet only; no real funds. Testnet is the hackathon's expected environment: the hosted demo stays in Interactive Sandbox because no public Fiber node or LSP is hosted, while live Fiber mode runs on two local testnet nodes. Details: [evidence/testnet-pilot.md](evidence/testnet-pilot.md), [run-receipt.txt](evidence/live-runs-2026-12-19/run-receipt.txt).

## What Kivo does

Kivo makes family money **one wallet, many keys**. Create a passkey wallet with a 12-word BIP39 recovery phrase and encrypted backup; hand out allowance keys with a weekly or daily cap, max per tap and end date; add Wallet Rules (allowlist up to 24, passkey threshold, Panic Freeze). `/api/fiber/pay` runs the Policy Layer on the server against sealed session state: approved spends settle over Fiber (or labelled sandbox) with latency, fee and hash; blocked spends return HTTP 403, dispatch nothing and move $0.00. The same model covers an AI agent budget and a shop staff phone; scoped family views, Kivo Codes, a cross-border corridor, Shop, Savings, Dollar Card and recovery round out the app. The phone or browser is always the client, never a node.

## The Policy Layer: rules checked before dispatch

Owner snapshot -> `POST /api/wallet/session` -> sealed `kivo_session` (AES-256-GCM, HttpOnly, `SameSite=Lax`, `Secure`, 12h) -> intent-only `POST /api/fiber/pay` -> `src/lib/policy.ts` -> dispatch or HTTP 403.

- **Intent only.** Pay accepts `amountUsd`, `payee`, optional `memo`, optional `keyId`. Policy fields (`key`, `rules`, `ownerBalanceUsd`, `spentInPeriodUsd`, `frozen`, `maxPerTapUsd`, `kind`, `expiresAt`, `liveAuthorized`, ...) return **400 `POLICY_STATE_NOT_ACCEPTED`**; bad boundary input returns 400 `INVALID_*`.
- **Sealed state.** The cookie holds wallet id, owner name, balance, rules, keys (server spent totals, `kind`) and `liveAuthorized`. A settled spend increments spent, decrements sandbox balance and re-seals; refusals and failed live payments do not. Missing or short (< 32 chars) `KIVO_SESSION_SECRET` in production returns **503 `SESSION_SECRET_MISSING`**.
- **Live auth and honesty.** `liveAuthorized` is set only when `/api/wallet/session` gets header `x-kivo-live-token` matching `KIVO_LIVE_API_TOKEN` (constant-time, never in a URL). Without it, a reachable local node makes `/api/fiber/pay` return **403 `LIVE_AUTH_REQUIRED`** before `new_invoice`/`send_payment`; live invoice and receive routes also need it (401/403, no RPC). No accounts exist: the owner's browser syncs key/rule edits into the sealed session and the server enforces payments against that session, never the request body. `kind` comes from the session only; agent keys skip the payee allowlist by design. Hosted has no live token and only settles in sandbox. Production needs authenticated accounts, server-side policy storage and client-side signing. Limits (in-memory per wallet/IP): pay 40/min, session 120/min, invoice 30/min, receive POST 20/min, GET 120/min (429 + `Retry-After`); use a shared store in production.

**Rules:** valid amount (finite, > 0, <= 100000), Panic Freeze off, key not frozen, expiry parses and is future (`INVALID_KEY_EXPIRY` otherwise), within `globalMaxPerTapUsd` ($50) and key `maxPerTapUsd`, `spent + amount <= periodLimitUsd`, payee on `allowedPayees` when `restrictToAllowlist` (max 24; allowance keys only), within balance and channel liquidity. Owner sends above `requirePasskeyAboveUsd` ($25) need a fresh passkey. Codes include `KEY_TAP_LIMIT`, `GLOBAL_TAP_LIMIT`, `PERIOD_LIMIT`, `KEY_FROZEN`, `PANIC_FREEZE`, `KEY_EXPIRED`, `INVALID_KEY_EXPIRY`, `PAYEE_NOT_ALLOWED`, `INSUFFICIENT_CHANNEL_BALANCE`, `INVALID_*`. Fiber bounds locked exposure, not these rules; the Policy Layer enforces them before dispatch.

## Fiber Network is the core infrastructure

Fiber supplies settlement and proof: `new_invoice` on the recipient, `send_payment` on `kivo-owner`, `get_payment` for the real hash, measured latency and fee. Off-chain speed and a $0.00 measured routing fee make $1.50 allowances viable; a funded 500 CKB testnet channel bounds exposure; one-time receive invoices cover Add money. Calls use the server-side JSON-RPC client `src/lib/fiber/rpc.ts`; the browser never talks to a node.

- **Live Fiber Testnet:** a local `fnn` v0.10.1 node answers `node_info` and the session is live-authorized -> policy -> `new_invoice` on the configured recipient -> `send_payment` on `kivo-owner` -> `get_payment` until `Success`/`Failed`; the receipt shows the real hash, fee and latency. Failures return HTTP 502, never a sandbox receipt.
- **Interactive Sandbox:** no node answers (hosted demo, or no local `fnn`) -> same Policy Layer, simulated dispatch, labelled everywhere.

**Post-guard Live Fiber Testnet UI run (2026-12-19; C7/C8):** local two-node testnet (`kivo-owner` RPC 8227 / P2P 8228, `kivo-recipient` RPC 8237 / P2P 8238, `fnn` v0.10.1, channel `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b` `ChannelReady`, keys outside this repo, 1 Test Dollar = 1 test CKB). Three fresh synthetic verification wallets acted as testnet users through the real app UI on the local production build with the owner live token.

| Wallet / persona / role | Live $1.50 payment to Campus Cafe | Refusals |
| --- | --- | --- |
| A: Audit Owner, owner, NGN, key `Audit Teen` | `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`, **213 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT`; frozen $1.50 -> 403 `KEY_FROZEN` |
| B: Audit Teen, invited standalone dependent, USD join default | `0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996`, **216 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |
| C: Audit Carer, owner, IDR, key `Audit Student` | `0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df`, **208 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |

All settled responses: `mode: "live"`, full 64-hex hash, measured latency, `routingFeeUsd: 0`, `recipientMode: "single_configured_demo_node"`; receipt modals read "Live Fiber Testnet, settled over Fiber channels in test CKB". Sessions: `liveAuthorized: true`; spent 0 -> 1.50; balance 25 -> 23.50 (Wallet B standalone snapshot 1000 -> 998.50); Wallet A `frozen: true` after toggle. Channel from `list_channels`: owner local **172.15 -> 167.65 CKB**, recipient remote **227.85 -> 232.35 CKB** (-4.5 / +4.5 CKB). Evidence: [evidence/live-runs-2026-12-19/](evidence/live-runs-2026-12-19/), timeline and retry note in [evidence/live-runs.md](evidence/live-runs.md); earlier pre-guard film run (205 ms, C5) is in the same file.

**Payee routing in this build.** Every live-mode payment settles to the single configured recipient node (`FIBER_RECIPIENT_RPC_URL`, here `kivo-recipient`). The payee is a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap. Settled responses state `recipientMode: "single_configured_demo_node"`.

## Demo film (4:15)

Recorded on the local two-node Fiber testnet: the gap, reveal, onboarding, keys, family, cross-border pay, Shop, recovery, Fiber, trust, close.

[Watch MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) (1920x1080) · [SRT](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt) · [voiceover MP3](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3) · [poster](demo/kivo-demo-poster.png) · [storyboard](demo/kivo-demo-storyboard.jpg) · [Release](https://github.com/kaelah971/kivo/releases/tag/demo-v2) · [script and honesty notes](docs/DEMO_VIDEO.md)

## Recovery: lose your phone, keep your wallet

Every new real wallet gets a **12-word BIP39 recovery phrase** and an **AES-256-GCM encrypted backup file**, processed locally in the browser; neither is sent to Kivo, and there is no account recovery or backend database. After **Create with my passkey**, the *"Lose your phone, keep your wallet."* gate shows 12 numbered words with **Download backup**, **Copy backup code instead**, **I've saved my recovery phrase** and **Do this later in Me**. **Me -> Recovery phrase (`/recovery`)** reveals the phrase and exports a fresh backup or `KIVO-BACKUP-1.` code; **`/restore`** validates the 12 words, unlocks the file or code, previews the wallet (name, same address, balance, keys, receipts) and restores it with a new passkey. Limits: phrase and backup are both required; backups are snapshots; the phrase lives in this device's local ledger (lock Kivo when stepping away); restoring replaces the wallet here and old passkeys are not revoked remotely. Details: [docs/RECOVERY.md](docs/RECOVERY.md); tests: [src/lib/__tests__/recovery.test.ts](src/lib/__tests__/recovery.test.ts).

## Test-mode surfaces (previews in Test Dollars)

| Surface | What works today | Honest label and limit |
| --- | --- | --- |
| **Kivo Shop, stall, terminals** | Per-sale/daily limits, keypad charge, staff phone paired by code, public `/stall` menu, withdraw shop balance | **Test shop · simulated**: local ledger only, zero `/api/fiber/pay` calls; no acquiring partner ([docs/SHOP.md](docs/SHOP.md)) |
| **Dollar Card, Savings, Cash out, Receive** | Test card ($150/day cap, freeze, sample subscriptions); Personal/Family pots, simulate 30 days, payout plan; cash-out roadmap sheet; live-mode receive invoice (15 min, auto-credit when `Paid`) | **Test card · simulated**, **test yield · simulated**, **Demo mode** cash out; receive needs live mode + owner session ([docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md), [docs/SAVINGS.md](docs/SAVINGS.md), [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md)) |
| **CKB tab, Kivo Codes, corridor** | Read-only testnet channel view and faucet link; Kivo Codes; saved contacts with dual-currency quote and receipt | CKB testnet only; corridor rates are display-only reference rates, sends settle in Test Dollars, FX/payout is roadmap ([docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md)) |

## Screens

Real demo-mode captures of every screen are in [The whole app in 60 seconds](#the-whole-app-in-60-seconds) ([docs/media/screens/](docs/media/screens/), regenerated by `scripts/capture-readme-screens.mjs`). Post-guard live-run screenshots (3 synthetic test wallets) and older production captures are in [evidence/live-runs-2026-12-19/screenshots/](evidence/live-runs-2026-12-19/screenshots/), [evidence/receipts/hosted/screenshots/](evidence/receipts/hosted/screenshots/) and [docs/media/](docs/media).

| [![Keys page refusing a $12 test spend on a key capped at $10 per tap](docs/media/keys-refused.webp)](docs/media/keys-refused.webp) **Blocked before a cent moves.** $12.00 refused with the exact rule; $1.50 passes. | [![Live Fiber receipt: $1.50 settled in 205 ms, $0.00 measured fee, hash 0xb3ff...8eea3e](docs/media/receipt-live.webp)](docs/media/receipt-live.webp) **A real Fiber receipt (earlier pre-guard film run).** $1.50 settled in 205 ms, $0.00 measured routing fee, real hash. |
| --- | --- |

## Run it locally

Node.js 20+ (CI: 22; verified: 24), npm, Python 3 for evidence scripts, optionally two local `fnn` v0.10.1 CKB testnet nodes. Chromium/Chrome is only needed for the optional browser evidence scripts.

```bash
git clone https://github.com/kaelah971/kivo.git && cd kivo && npm ci
cp .env.example .env.local   # set KIVO_SESSION_SECRET (and KIVO_LIVE_API_TOKEN for live mode)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # generate a secret/token
npm run dev                  # http://localhost:3000
```

`npm run dev` / `build` / `start` run the app (production needs `KIVO_SESSION_SECRET`, else 503); `npm test` runs Vitest (240 tests); `npm run verify` = typecheck + tests. Evidence scripts: `node scripts/http-evidence.mjs --check all` (local build, 6 checks), `node scripts/hosted-evidence.mjs --check all` (deployed site, 9 checks), `node scripts/hosted-browser-check.mjs --write-receipts` (deployed site browser flow, 61 assertions), `python scripts/verify_claims.py --claims evidence/claims.json --run --markdown`, `python scripts/check_recorded_evidence.py`, `node scripts/live-testnet-check.mjs` (local live mode beside two `fnn` nodes; spends 4.5 test CKB), `python scripts/rebalance_local_channel.py 150`. README screenshots: after `npm run build`, `node scripts/capture-readme-screens.mjs` walks the demo build in headless Chromium and regenerates the 33 WebP files in [docs/media/screens/](docs/media/screens/) (details and rules in [docs/README_SCREENS.md](docs/README_SCREENS.md)).

For live mode, follow [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md): run the two nodes on the same machine as the server, set the env vars, rebuild and restart. The browser stays a client and never runs a node.

| Variable | Purpose |
| --- | --- |
| `KIVO_SESSION_SECRET` | **Required in production.** 32+ chars, encrypts `kivo_session`; missing or short gives 503. Set in `.env.local`; **set in Vercel Production and Preview** |
| `KIVO_LIVE_API_TOKEN` | Owner live token; sessions become `liveAuthorized` only with header `x-kivo-live-token`. Unset: live dispatch 403. Local `.env.local` live mode; **unset on Vercel** |
| `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN` | **Local live demo only:** same value as `KIVO_LIVE_API_TOKEN` so the local browser can authorize its session. Baked into the client bundle; **unset on Vercel** |
| `FIBER_OWNER_RPC_URL`, `FIBER_RECIPIENT_RPC_URL` | Owner node (`http://127.0.0.1:8227`) and single configured recipient node (`http://127.0.0.1:8237`) |
| `FIBER_LIVE_UNITS_PER_USD`, `FIBER_LIVE_CURRENCY`, `FIBER_LIVE_UDT_TYPE_SCRIPT`, `FIBER_STATUS_TIMEOUT_MS`, `FIBER_OWNER_CKB_ADDRESS` | Units per Test Dollar (`100000000`), currency (`Fibt`), UDT Script JSON, probe timeout (`2000`), owner testnet address |

**Vercel env (verified):** `KIVO_SESSION_SECRET` is set (Sensitive) for Production and Preview; `KIVO_LIVE_API_TOKEN` and `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN` are unset. CI (`.github/workflows/ci.yml`) runs `npm ci`, typecheck, test and build on pushes and PRs to `main`.

```text
kivo/
├── .github/workflows/ci.yml · demo/ (poster, storyboard, SRT; MP4/MP3 in Release demo-v2) · public/demo-poster.webp · LICENSE (MIT)
├── docs/ · docs/media/ (screens/: 33 README gallery WebPs) · evidence/ (claims.json, receipts/ + receipts/hosted/, live-runs.md, live-runs-2026-12-19/, testnet-pilot.md, README.md)
├── scripts/ (http-evidence, hosted-evidence, hosted-browser-check, live-testnet-check, capture-readme-screens, lib/webp_pack.py, verify_claims.py, check_recorded_evidence.py, rebalance_local_channel.py, lib/find-chrome.mjs)
├── src/app/ (pages + api/fiber/{status,invoice,pay,receive} + api/wallet/session) · src/components/ · src/context/WalletContext.tsx
├── src/lib/ (policy, session, policy-snapshot, rate-limit, policy-session-client, recovery, fiber/{rpc,sandbox,types}) · tests/helpers.ts
└── src/lib/__tests__/ · src/app/api/__tests__/ · .env.example · package.json
```

## Market & GTM

Kivo targets diaspora senders and remote earners in the UK, US and Europe who support students and family in Nigeria, Kenya and Indonesia, plus the local parents and family shops on the receiving side. The wedge is corridor-first: start with university students and young diaspora earners on one corridor (UK/US to Nigeria), where frequent small allowances are common and monthly lump sums are risky. Why now: remittance prices remain high (World Bank Remittance Prices Worldwide, Q3 2025), remittance flows to low- and middle-income countries remain a household lifeline (IFAD and World Bank, 2025), and Fiber's testnet channels make sub-second, near-zero-fee micro-payments practical to prototype. Acquisition would come through campus ambassadors, diaspora community groups and family-shop referrals rather than global paid ads. Unit economics on the roadmap: no per-tap fee; a transparent 0.5% to 0.9% sender top-up/FX spread through a licensed on-ramp partner, merchant partner revenue share, and a $3.99/month Kivo Plus family plan. **Internal assumptions, not measured results:** TAM is global personal remittances to low- and middle-income countries; SAM is digital-first allowance corridors into Nigeria, Kenya and Indonesia; SOM is 10,000 active sender-dependent pairs averaging $200/month within 1-2 years. The next milestone is a 100-family pilot in the US/UK to Nigeria. Kivo has no revenue, no token and no real-money users today.

## Team

Solo developer: **Kaelah** ([@kaelah971](https://github.com/kaelah971)) built Kivo as the sole developer: product, code, copy and demo film. No teammates are listed because none were supplied or documented, and Kivo was not entered in a Best Team category. Contact: open an issue at [github.com/kaelah971/kivo/issues](https://github.com/kaelah971/kivo/issues) or reach out via GitHub.

## Data & privacy

- **Local by default.** Real wallet data lives in `localStorage` (`kivo.wallet.v3`); the demo wallet uses `kivo.wallet.demo.v3`. Session unlock and active profile live in `sessionStorage` per tab; **Lock Kivo** clears them. No accounts, no analytics, no backend database: Next.js API routes handle policy checks, optional opaque sessions and local Fiber RPC.
- **Cookie, passkeys, recovery, links.** `kivo_session` (HttpOnly, `SameSite=Lax`, `Secure` in production, `Path=/`, 12h) carries only the encrypted policy snapshot and live flag, never a phrase, private key or contact details. Passkey credential IDs live in `localStorage`; private keys never leave the device. The phrase lives in the real wallet ledger (demo has none); encrypted backups hold ciphertext plus a name/address hint and are created and decrypted in the browser. Invite links carry only owner display name, key and rules snapshots; stall links only shop name, tagline and menu. Nothing is uploaded.
- **Test surfaces, node keys, secrets.** Card, Savings and Shop records stay in the local ledger with `mode: 'test'` and never call Fiber APIs; test card details are fake; Fiber-style addresses are placeholders. The two `fnn` nodes hold channel keys outside this repo; recovery backs up the wallet ledger only. `.env.local` is gitignored; receipts contain no cookies, tokens, phrases or passkey IDs.

## Limits and principles

- **Hosted demo is Interactive Sandbox.** No Fiber node is connected: the server Policy Layer runs, dispatch is simulated with a labelled demo hash; a failed live payment returns HTTP 502, never a sandbox settlement. Hosted probes and browser checks pass (C9/C10).
- **Live Fiber runs on two local testnet nodes only.** The phone or browser is the client, never a node. Live dispatch needs the owner live token; the post-guard 2026-12-19 UI run re-verified the guard-enabled live flow on three fresh synthetic test wallets. Every live payment settles to the single configured recipient node; the payee is a policy label, not a routed destination. Multi-payee routing is roadmap.
- **Prototype trust boundary.** Requests carry intent only and the server enforces rules from the sealed session; with no accounts, the owner's browser is the source of key and rule edits. Production needs authenticated accounts, server-side policy storage and client-side signing (`fiber-js` WASM, CKB `secp256r1` lock scripts, verifiable policy cells or receipts).
- **No real money, no token; rules are app-enforced.** Test Dollars have no real value (1 Test Dollar = 1 test CKB in live mode); Fiber bounds locked exposure and the Policy Layer enforces caps, expiry, freeze and allowlist before dispatch. No token, float, yield income, card issuing, cash out, custody or regulated money transmission.
- **Test-mode previews and quotes are labelled.** Shop, Savings, Dollar Card, cash out and Developers API move Test Dollars locally or are placeholders (zero `/api/fiber/pay` calls, no acquiring/card partner or real yield); corridor rates are display-only reference rates and FX/payout is roadmap; saved payout details stay masked.
- **Recovery is local; sync is partial; prototypes remain.** Phrase and backup file are both required; backups are snapshots; old passkeys are not revoked remotely; invite devices hold a standalone snapshot; remote freeze and cross-device sync are not built. Fiber-style addresses are not spendable; the in-memory rate limiter protects one Node process and needs a shared store. Not a bank; Testnet only.

**Roadmap.** 0-3 months: hosted Fiber node and LSP; authenticated accounts; encrypted cross-device sync with live freeze; multi-payee routing; cross-device shop terminals; licensed on-ramp partner; 100-family pilot (US/UK to Nigeria). 3-18 months: UDT stablecoin channels on Fiber, non-custodial client-side signing, verifiable policy cells, per-user Fiber nodes, card issuing via a licensed partner, developer API; Kenya and Indonesia corridors; local payout and FX partners; Kivo Plus.

## Docs

| Doc | What it covers |
| --- | --- |
| [evidence/README.md](evidence/README.md) · [evidence/live-runs.md](evidence/live-runs.md) · [evidence/live-runs-2026-12-19/](evidence/live-runs-2026-12-19/) · [evidence/testnet-pilot.md](evidence/testnet-pilot.md) | Claim kinds, receipts and limits; recorded live-run facts; post-guard live UI run; owner-reported users + 3 verified test wallets |
| [docs/README_SCREENS.md](docs/README_SCREENS.md) · [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) · [docs/DEMO_VIDEO.md](docs/DEMO_VIDEO.md) · [docs/LANDING_PAGE.md](docs/LANDING_PAGE.md) · [docs/RECOVERY.md](docs/RECOVERY.md) | README screen gallery, capture script and screenshot rules; two-node setup, run log + post-guard run; film script and honesty notes; landing mapping; recovery format |
| [docs/SHOP.md](docs/SHOP.md) · [docs/SAVINGS.md](docs/SAVINGS.md) · [docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md) · [docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md) · [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md) | Test shop and terminals; test yield; test card; corridor; receive and cash out |
| [docs/CKB.md](docs/CKB.md) · [docs/WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md) · [docs/PROJECT_IDEA.md](docs/PROJECT_IDEA.md) · [docs/POSITIONING.md](docs/POSITIONING.md) · [docs/PRD_AND_TRD.md](docs/PRD_AND_TRD.md) · [LICENSE](LICENSE) | CKB view; addresses; thesis with sourced assumptions; positioning; requirements; MIT license |

## Credits & license

Built for the **CKBoost Show Me the Use Case: Fiber Network Product Hackathon** (December 2026). Built with [Next.js 15](https://nextjs.org), [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), WebAuthn, Web Crypto, [Fiber `fnn` v0.10.1](https://www.fiber.world) JSON-RPC, Nervos CKB testnet and [Vercel](https://vercel.com). Remittance benchmarks: World Bank Remittance Prices Worldwide (Q3 2025); flow context: IFAD and the World Bank (2025). Film narration: ElevenLabs voice Sarah; original music synthesized for the film.

**License:** [MIT](LICENSE), copyright (c) 2026 kaelah971. **Hosted demo:** [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app) (Interactive Sandbox) · **Film:** [4:15 MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · **Source:** [github.com/kaelah971/kivo](https://github.com/kaelah971/kivo)
