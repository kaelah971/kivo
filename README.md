<div align="center">

# Kivo

### Give out a key, not your wallet.

**Passkey-secured family allowance wallet for Fiber Network testnet.** Keep your wallet; give family, an AI agent or a shop till a key with its own cap and end date. The server Policy Layer approves or refuses every payment before money moves; refusals move $0.00. Test Dollars only: no real money.

**Verified:** **9/9** hosted production HTTP probes and **60** hosted browser assertions pass (Interactive Sandbox) · a post-guard live Fiber Testnet UI run on **3 fresh test wallets** settled three **$1.50** payments in **213 / 216 / 208 ms** with **$0.00** measured fee · **240 tests in 9 files** pass · a **$12.00** spend on a $10.00 per-tap key returns HTTP **403 `KEY_TAP_LIMIT`** and moves **$0.00**.

[Hosted demo](https://kivo-ashen.vercel.app) · [4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · [Source](https://github.com/kaelah971/kivo)

<p>
  <a href="https://kivo-ashen.vercel.app"><img alt="Hosted demo: Interactive Sandbox" src="https://img.shields.io/badge/HOSTED%20DEMO-INTERACTIVE%20SANDBOX-0A8F68?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/releases/tag/demo-v2"><img alt="Live Fiber: local two-node Fiber Testnet" src="https://img.shields.io/badge/LIVE%20FIBER-LOCAL%20TWO--NODE%20TESTNET-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="evidence/live-runs.md"><img alt="Testnet only, no real money" src="https://img.shields.io/badge/TESTNET%20ONLY-NO%20REAL%20MONEY-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/actions/workflows/ci.yml"><img alt="CI: typecheck, test, build" src="https://github.com/kaelah971/kivo/actions/workflows/ci.yml/badge.svg"></a>
</p>

**Hosted demo:** Interactive Sandbox (deployed) | **Live Fiber:** local two-node Fiber Testnet (film + recorded receipts, not hosted) | **Testnet only, no real money**

<a href="https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4"><img src="docs/media/demo-poster.webp" alt="Kivo demo film poster: Give out a key, not your wallet." width="600"></a>

</div>

---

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

Every result above is **hosted Interactive Sandbox**; no real funds move. Automated evidence: `node scripts/http-evidence.mjs --check all` (local production build, 6 network checks), `node scripts/hosted-evidence.mjs --check all` (deployed site, 9 checks, C9) and `node scripts/hosted-browser-check.mjs --write-receipts` (deployed site in headless Chromium: desktop 1440x900, mobile 430x932 and 390x844, 60 assertions, C10; needs Chromium via `CHROME_PATH`, installed Chrome/Edge or Playwright cache). The post-guard live Fiber Testnet UI run (C7/C8) is automated by `node scripts/live-testnet-check.mjs` against a local live-mode build beside two local `fnn` nodes; it spends 4.5 test CKB per run. The committed automated suite is Vitest (240 tests in 9 files) plus these committed browser evidence scripts.

## What it proves

| Number | What it means | Receipt |
| --- | --- | --- |
| **403 KEY_TAP_LIMIT on $12.00 vs $10.00 cap** | Kivo's payment API refuses a $12.00 spend on a $10.00 per-tap key with HTTP 403 KEY_TAP_LIMIT and moves $0.00 (local production build, Interactive Sandbox). | [receipt](evidence/receipts/http-over-cap.txt) |
| **$1.50 settled; spent $1.50 -> $3.00** | Kivo's payment API settles the in-cap $1.50 spend in labelled Interactive Sandbox mode and updates the server-side spent total ($1.50 to $3.00) and balance ($45.00 to $43.50). | [receipt](evidence/receipts/http-in-cap.txt) |
| **400 POLICY_STATE_NOT_ACCEPTED** | Tampered policy fields in a payment body (key, rules, ownerBalanceUsd) are rejected with HTTP 400 POLICY_STATE_NOT_ACCEPTED and cannot turn a refusal into a settlement. | [receipt](evidence/receipts/http-tamper.txt) |
| **240 tests in 9 files** | Committed Vitest suite passes: policy, session crypto, snapshot validation, rate limiter, recovery backup crypto and API route tests (including mocked-fetch Fiber RPC). | [receipt](evidence/receipts/npm-test.txt) |
| **205 ms, $0.00 measured fee, hash 0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e** | Earlier recorded local two-node Fiber Testnet run (pre-guard, 18 Dec 2026): $1.50 allowance spend settled in 205 ms with $0.00 measured routing fee (not hosted; the hosted demo is Interactive Sandbox). | [receipt](evidence/live-runs.md) |
| **A small group of real testnet users (owner-reported; exact external count not recorded)** | Owner reports a small group of real testnet users (external users; exact count, dates and corridors were not supplied to the repo; testnet only, no real funds). | [receipt](evidence/testnet-pilot.md) |
| **3 fresh wallets, 3 live payments: 213 / 216 / 208 ms, $0.00 fee, hash 0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3** | Post-guard Live Fiber Testnet UI run (2026-12-19, local fnn v0.10.1): 3 fresh synthetic verification wallets each settled a $1.50 live payment in 213, 216 and 208 ms with $0.00 measured routing fee; 4 UI refusals (3 KEY_TAP_LIMIT, 1 KEY_FROZEN) moved $0.00; channel owner local 172.15 -> 167.65 CKB / recipient remote 227.85 -> 232.35 CKB. Three distinct full hashes are in evidence/live-runs-2026-12-19/payments.json. | [receipt](evidence/live-runs-2026-12-19/run-receipt.txt) |
| **3 fresh testnet wallets (synthetic verification personas; not external customers)** | Separate from owner-reported external users, 3 fresh testnet wallets were created and used through the app UI in the post-guard run on 2026-12-19 (Audit Owner NGN owner, Audit Teen invited standalone dependent, Audit Carer IDR owner); synthetic verification personas, not external customers. | [receipt](evidence/testnet-pilot.md) |
| **Hosted HTTP probes 9/9 PASS (sandbox; 401/400/403 enforced)** | Deployed https://kivo-ashen.vercel.app passes 9/9 real HTTP probes: landing 200 with updated metadata; status sandbox; HttpOnly/SameSite=Lax/Secure session with liveAuthorized false; $1.50 settles sandbox (spent 1.50 -> 3.00, balance 45 -> 43.50); $12.00 -> 403 KEY_TAP_LIMIT; tampered body -> 400 POLICY_STATE_NOT_ACCEPTED; no session -> 401 SESSION_REQUIRED; invalid expiry -> 400; owner sync preserves spent 3.00. | [receipt](evidence/receipts/hosted/hosted-summary.txt) |
| **Hosted browser check: 60 assertions PASS ($1.50 sandbox settled; $12 and frozen 403)** | Deployed https://kivo-ashen.vercel.app checked in headless Chromium (1440x900, 430x932, 390x844): 60 assertions pass; hero pill says Testnet build + Hosted demo runs in Interactive Sandbox; film poster loads and demo-v2 MP4/SRT/MP3 resolve; Try the demo needs no passkey, settles $1.50 in Interactive Sandbox (spent 1.50 -> 3.00, balance 45 -> 43.50), refuses $12.00 with 403 KEY_TAP_LIMIT and frozen spend with 403 KEY_FROZEN; no unexpected console/page errors. | [receipt](evidence/receipts/hosted/hosted-playwright.txt) |

**Measured** claims are real HTTP or headless-Chromium checks against the deployed hosted site or a local production build, or the committed test runner. **Testnet** claims are recorded local two-node Fiber Testnet runs, verified test wallets from the post-guard UI run, or owner-reported external users; their commands check the committed receipts and JSON, not re-run the nodes or the UI.

## What is real vs simulated vs preview

| Layer | What it includes | Where it runs |
| --- | --- | --- |
| **Real in the hosted demo (Interactive Sandbox)** | Passkey UI, encrypted recovery backup/restore, server policy checks via sealed session, sandbox receipts and ledger, testnet faucet | Deployed [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app), labelled Interactive Sandbox; verified by C9/C10 |
| **Live on local two-node Fiber Testnet (not hosted)** | Real `new_invoice`, `send_payment`, `get_payment`, hashes, measured latency/fee, channel view, receive invoice polling | Local app + two `fnn` v0.10.1 CKB testnet nodes + owner live token; film + post-guard 2026-12-19 UI run on 3 fresh test wallets (C7/C8); [evidence/live-runs.md](evidence/live-runs.md) |
| **Simulated previews (zero Fiber pay calls)** | Dollar Card, Savings/simulated yield, Kivo Shop, stall, staff terminals, cash-out sheet | Local Test Dollar ledger; labelled test card, test yield, test shop, demo mode |
| **Display-only or roadmap** | Cross-border FX/payout, multi-payee routing, hosted Fiber node/LSP, cross-device sync, real card issuing, acquiring | Not built; labelled in app or roadmap |

## Testnet users

Kivo has been used on Fiber Testnet by a small group of real testnet users (owner-reported; exact external count, dates and corridors were not recorded in the repo) and, separately, in **3 verified fresh-wallet testnet sessions** during post-audit verification on **19 Dec 2026** (synthetic verification personas, not external customers; 3 live settled payments at 213, 216 and 208 ms, $0.00 measured fee, and 4 policy refusals). Testnet only; no real funds. Testnet is the hackathon's expected environment: the hosted demo stays in Interactive Sandbox because no public Fiber node or LSP is hosted, while live Fiber mode runs on two local testnet nodes. Details and receipts: [evidence/testnet-pilot.md](evidence/testnet-pilot.md), [evidence/live-runs-2026-12-19/run-receipt.txt](evidence/live-runs-2026-12-19/run-receipt.txt).

## What Kivo does

Kivo makes family money **one wallet, many keys**. Create a passkey wallet with a 12-word BIP39 recovery phrase and encrypted backup; hand out allowance keys with a weekly or daily cap, max per tap and end date; add Wallet Rules (allowlist up to 24, passkey threshold, Panic Freeze). `/api/fiber/pay` runs the Policy Layer on the server against sealed session state: approved spends settle over Fiber (or labelled sandbox) with latency, fee and hash; blocked spends return HTTP 403, dispatch nothing and move $0.00. The same model covers an AI agent budget and a shop staff phone; scoped family views, Kivo Codes, a cross-border corridor, Shop, Savings, Dollar Card and recovery round out the app. The phone or browser is always the client, never a node.

## The Policy Layer: rules checked before dispatch

Owner snapshot -> `POST /api/wallet/session` -> sealed `kivo_session` (AES-256-GCM, HttpOnly, `SameSite=Lax`, `Secure`, 12h) -> intent-only `POST /api/fiber/pay` -> `src/lib/policy.ts` -> dispatch or HTTP 403.

- **Intent only.** Pay accepts `amountUsd`, `payee`, optional `memo`, optional `keyId`. Policy fields (`key`, `rules`, `ownerBalanceUsd`, `spentInPeriodUsd`, `frozen`, `maxPerTapUsd`, `kind`, `expiresAt`, `liveAuthorized`, ...) return **400 `POLICY_STATE_NOT_ACCEPTED`**; bad boundary input returns 400 `INVALID_*`.
- **Sealed state.** The cookie holds wallet id, owner name, balance, rules, keys (server spent totals, `kind`) and `liveAuthorized`. A settled spend increments spent, decrements sandbox balance and re-seals; refusals and failed live payments do not. Missing or short (< 32 chars) `KIVO_SESSION_SECRET` in production returns **503 `SESSION_SECRET_MISSING`**.
- **Live auth.** `liveAuthorized` is set only when `/api/wallet/session` receives header `x-kivo-live-token` matching `KIVO_LIVE_API_TOKEN` (constant-time, never in a URL). Without it, a reachable local node makes `/api/fiber/pay` return **403 `LIVE_AUTH_REQUIRED`** before `new_invoice`/`send_payment`; live invoice and receive routes also need it (401/403, no RPC). Local live demos only: `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN`; never on a public deployment.
- **Honesty and agent keys.** No accounts exist: the owner's browser is the source of key and rule edits and syncs them to the sealed session; the server enforces payments against that session, never the request body. `kind` comes only from the validated session; agent keys skip the payee allowlist by design and keep every other rule. Hosted has no live token and can only settle in sandbox. Production needs authenticated accounts, server-side policy storage and client-side signing. Rate limits (in-memory per wallet/IP): pay 40/min, session 120/min, invoice 30/min, receive POST 20/min, GET 120/min (429 + `Retry-After`); use a shared store in production.

**Rules:** valid amount (finite, > 0, <= 100000), Panic Freeze off, key not frozen, end date parses and is future (`INVALID_KEY_EXPIRY`), within `globalMaxPerTapUsd` ($50) and key `maxPerTapUsd`, `spent + amount <= periodLimitUsd`, payee on `allowedPayees` when `restrictToAllowlist` (max 24; allowance keys only), within balance and channel liquidity. Owner sends above `requirePasskeyAboveUsd` ($25) need a fresh passkey. Codes: `KEY_TAP_LIMIT`, `GLOBAL_TAP_LIMIT`, `PERIOD_LIMIT`, `KEY_FROZEN`, `PANIC_FREEZE`, `KEY_EXPIRED`, `INVALID_KEY_EXPIRY`, `PAYEE_NOT_ALLOWED`, `INSUFFICIENT_CHANNEL_BALANCE`, `INVALID_AMOUNT`, `INVALID_POLICY_INPUT`. A Fiber channel bounds total locked exposure on CKB, not these rules; Kivo's Policy Layer enforces them before dispatch.

## Fiber Network is the core infrastructure

Fiber supplies settlement and proof: `new_invoice` on the recipient, `send_payment` on `kivo-owner`, `get_payment` for the real hash, measured latency and fee. Off-chain speed and a $0.00 measured routing fee make $1.50 allowances viable; a funded 500 CKB testnet channel bounds exposure; one-time receive invoices cover Add money. The browser never talks to a node directly; calls use `src/lib/fiber/rpc.ts`.

- **Live Fiber Testnet:** a local `fnn` v0.10.1 node answers `node_info` and the session is live-authorized -> policy -> `new_invoice` on the configured recipient -> `send_payment` on `kivo-owner` -> `get_payment` until `Success`/`Failed`; the receipt shows the real hash, fee and latency. Failures return HTTP 502, never a sandbox receipt.
- **Interactive Sandbox:** no node answers (hosted demo, or no local `fnn`) -> same Policy Layer, simulated dispatch, labelled everywhere.

**Recorded on the local two-node testnet:** `kivo-owner` (RPC 8227, P2P 8228), `kivo-recipient` (RPC 8237, P2P 8238), `fnn` v0.10.1, 500 CKB `ChannelReady` channel `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b`, keys outside this repo, 1 Test Dollar = 1 test CKB.

**Post-guard Live Fiber Testnet UI run (2026-12-19; C7/C8):** three fresh synthetic verification wallets acted as testnet users through the real app UI on the local production build with owner live token. Each settled a **$1.50** live payment to Campus Cafe; all receipts read "Live Fiber Testnet, settled over Fiber channels in test CKB".

| Wallet | Persona / role / display | Live $1.50 payment | Refusals |
| --- | --- | --- | --- |
| A | Audit Owner (owner, NGN), key `Audit Teen` | `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`, **213 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT`; frozen key $1.50 -> 403 `KEY_FROZEN` |
| B | Audit Teen (invited standalone dependent, USD join default) | `0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996`, **216 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |
| C | Audit Carer (owner, IDR), key `Audit Student` | `0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df`, **208 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |

Every settled response reported `mode: "live"`, full 64-hex `paymentHash`, measured `latencyMs`, `routingFeeUsd: 0` and `recipientMode: "single_configured_demo_node"`. Server sessions were `liveAuthorized: true`, spent moved 0 -> 1.50 and balance 25 -> 23.50 (Wallet B standalone snapshot 1000 -> 998.50); Wallet A's `frozen` moved to `true` on the session. Channel from `list_channels`: owner local **172.15 -> 167.65 CKB**, recipient remote **227.85 -> 232.35 CKB** (-4.5 / +4.5 CKB). Full receipts/JSON/screenshots: [evidence/live-runs-2026-12-19/](evidence/live-runs-2026-12-19/); timeline and retry note: [evidence/live-runs.md](evidence/live-runs.md). Earlier pre-guard film run: $1.50 settled in 205 ms, $0.00 fee, hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e` (C5).

**Payee routing in this build.** Every live-mode payment settles to the single configured recipient node (`FIBER_RECIPIENT_RPC_URL`, here `kivo-recipient`). The payee is a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap. Settled API responses state `recipientMode: "single_configured_demo_node"`.

## Demo film (4:15)

Recorded on the local two-node Fiber testnet: the gap, reveal, onboarding, keys, family, cross-border pay, Shop, recovery, Fiber, trust, close.

[Watch MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) (1920x1080) · [SRT](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt) · [voiceover MP3](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3) · [poster](demo/kivo-demo-poster.png) · [storyboard](demo/kivo-demo-storyboard.jpg) · [Release](https://github.com/kaelah971/kivo/releases/tag/demo-v2) · [script and honesty notes](docs/DEMO_VIDEO.md)

## Recovery: lose your phone, keep your wallet

Every new real wallet gets a **12-word BIP39 recovery phrase** and an **AES-256-GCM encrypted backup file**, processed locally in the browser; neither is sent to Kivo, and there is no account recovery or backend database. After **Create with my passkey**, *"Lose your phone, keep your wallet."* shows 12 numbered words with **Download backup**, **Copy backup code instead**, **I've saved my recovery phrase** and **Do this later in Me**. **Me -> Recovery phrase (`/recovery`)** reveals the phrase and exports a fresh backup or `KIVO-BACKUP-1.` code; **`/restore`** (public while locked) validates the 12 words, unlocks the file or code, previews name, same address, balance, keys and receipts, then restores the wallet with a new passkey. **Limits:** phrase and backup are both required; backups are snapshots; the phrase lives in this device's local ledger (lock Kivo when stepping away); restoring replaces the wallet in that browser and old passkeys are not revoked remotely. Details: [docs/RECOVERY.md](docs/RECOVERY.md); tests: [src/lib/__tests__/recovery.test.ts](src/lib/__tests__/recovery.test.ts).

## Test-mode surfaces (previews in Test Dollars)

| Surface | What works today | Honest label and limit |
| --- | --- | --- |
| **Kivo Shop, stall, terminals** | Per-sale/daily limits, keypad charge, staff phone paired by code, public `/stall` menu, withdraw shop balance | **Test shop · simulated**: local Test Dollar ledger only, zero `/api/fiber/pay` calls; no acquiring partner ([docs/SHOP.md](docs/SHOP.md)) |
| **Dollar Card, Savings, Cash out, Receive** | Test card ($150/day cap, freeze, sample subscriptions); Personal/Family pots, simulate 30 days, payout plan; cash-out roadmap sheet; live-mode receive invoice (15 min, auto-credit when `Paid`) | **Test card · simulated**, **test yield · simulated**, **Demo mode** cash out; receive needs live mode + owner session ([docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md), [docs/SAVINGS.md](docs/SAVINGS.md), [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md)) |
| **CKB tab, Kivo Codes, corridor** | Read-only testnet channel view and faucet link; Kivo Codes; saved contacts with dual-currency quote and receipt | CKB testnet only; corridor rates are display-only reference rates, sends settle in Test Dollars, FX/payout is roadmap ([docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md)) |

## Screens

Live captures from the post-guard 2026-12-19 UI run (synthetic test personas) and earlier production captures are in [evidence/live-runs-2026-12-19/screenshots/](evidence/live-runs-2026-12-19/screenshots/) and [evidence/receipts/hosted/screenshots/](evidence/receipts/hosted/screenshots/); curated images are in [docs/media/](docs/media).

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

`npm run dev` / `build` / `start` run the app (production needs `KIVO_SESSION_SECRET`, else 503); `npm test` runs Vitest (240 tests); `npm run verify` = typecheck + tests. Evidence scripts: `node scripts/http-evidence.mjs --check all` (local production build, 6 network checks; spawns its own server); `node scripts/hosted-evidence.mjs --check all` (deployed site, 9 probes); `node scripts/hosted-browser-check.mjs --write-receipts` (deployed site browser flow, 60 assertions); `python scripts/verify_claims.py --claims evidence/claims.json --run --markdown`; `python scripts/check_recorded_evidence.py`; `node scripts/live-testnet-check.mjs` (local live mode beside two `fnn` nodes; spends 4.5 test CKB); `python scripts/rebalance_local_channel.py 150`.

For live mode, follow [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md): run the two nodes on the same machine as the server, set the env vars, rebuild and restart. The browser stays a client and never runs a node.

| Variable | Purpose |
| --- | --- |
| `KIVO_SESSION_SECRET` | **Required in production.** 32+ chars, encrypts `kivo_session`; missing or short gives 503. Set in `.env.local`; **set in Vercel Production and Preview** |
| `KIVO_LIVE_API_TOKEN` | Owner live token; sessions become `liveAuthorized` only with header `x-kivo-live-token`. Unset: live dispatch 403. Local `.env.local` live mode; **unset on Vercel** |
| `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN` | **Local live demo only:** same value as `KIVO_LIVE_API_TOKEN` so the local browser can authorize its session. Baked into the client bundle; **unset on Vercel and never set on a public deployment** |
| `FIBER_OWNER_RPC_URL`, `FIBER_RECIPIENT_RPC_URL` | Owner node (default `http://127.0.0.1:8227`) and the single configured recipient node (default `http://127.0.0.1:8237`) |
| `FIBER_LIVE_UNITS_PER_USD`, `FIBER_LIVE_CURRENCY`, `FIBER_LIVE_UDT_TYPE_SCRIPT`, `FIBER_STATUS_TIMEOUT_MS`, `FIBER_OWNER_CKB_ADDRESS` | Units per Test Dollar (`100000000`), currency (`Fibt`), optional UDT Script, probe timeout (`2000`), optional owner testnet address |

**Vercel env (verified):** `KIVO_SESSION_SECRET` is set as a Sensitive variable for Production and Preview; `KIVO_LIVE_API_TOKEN` and `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN` are unset. Do not point the Fiber RPC URLs at anything reachable from Vercel unless you intend live dispatch. CI (`.github/workflows/ci.yml`) runs `npm ci`, typecheck, test and build on pushes and pull requests to `main`.

```text
kivo/
├── .github/workflows/ci.yml · demo/ (poster, storyboard, SRT; MP4/MP3 in Release demo-v2) · public/demo-poster.webp · LICENSE (MIT)
├── docs/ · docs/media/ · evidence/ (claims.json, receipts/ + receipts/hosted/, live-runs.md, live-runs-2026-12-19/, testnet-pilot.md, README.md)
├── scripts/ (http-evidence.mjs, hosted-evidence.mjs, hosted-browser-check.mjs, live-testnet-check.mjs, verify_claims.py, check_recorded_evidence.py, rebalance_local_channel.py, lib/find-chrome.mjs)
├── src/app/ (pages + api/fiber/{status,invoice,pay,receive} + api/wallet/session) · src/components/ · src/context/WalletContext.tsx
├── src/lib/ (policy, session, policy-snapshot, rate-limit, policy-session-client, recovery, fiber/{rpc,sandbox,types}) · src/tests/helpers.ts
└── src/lib/__tests__/ · src/app/api/__tests__/ · .env.example · package.json
```

## Market & GTM

Kivo targets diaspora senders and remote earners in the UK, US and Europe who support students and family in Nigeria, Kenya and Indonesia, plus the local parents and family shops on the receiving side. The wedge is corridor-first: start with university students and young diaspora earners on one corridor (UK/US to Nigeria), where frequent small allowances are common and monthly lump sums are risky. Why now: remittance prices remain high (World Bank Remittance Prices Worldwide, Q3 2025), remittance flows to low- and middle-income countries remain a household lifeline (IFAD and World Bank, 2025), and Fiber's testnet channels make sub-second, near-zero-fee micro-payments practical to prototype. Acquisition would come through campus ambassadors, diaspora community groups and family-shop referrals rather than global paid ads. Unit economics on the roadmap: no per-tap fee; a transparent 0.5% to 0.9% sender top-up/FX spread through a licensed on-ramp partner, merchant partner revenue share, and a $3.99/month Kivo Plus family plan. **Internal assumptions, not measured results:** TAM is global personal remittances to low- and middle-income countries; SAM is digital-first allowance corridors into Nigeria, Kenya and Indonesia; SOM is 10,000 active sender-dependent pairs averaging $200/month within 1-2 years. The next milestone is a 100-family pilot in the US/UK to Nigeria. Kivo has no revenue, no token and no real-money users today.

## Team

Solo developer: **Kaelah** ([@kaelah971](https://github.com/kaelah971)) built Kivo as the sole developer: product, code, copy and demo film. No teammates are listed because none were supplied or documented, and Kivo was not entered in a Best Team category. Contact: open an issue at [github.com/kaelah971/kivo/issues](https://github.com/kaelah971/kivo/issues) or reach out via GitHub.

## Data & privacy

- **Local by default.** Real wallet data lives in `localStorage` (`kivo.wallet.v3`); the demo wallet uses `kivo.wallet.demo.v3`. Session unlock and active profile live in `sessionStorage` per tab; **Lock Kivo** clears them. No accounts, no analytics, no backend database: Next.js API routes handle policy checks, optional opaque sessions and local Fiber RPC.
- **Cookie, passkeys, recovery, links.** `kivo_session` (HttpOnly, `SameSite=Lax`, `Secure` in production, `Path=/`, 12h) carries only the encrypted, sanitised policy snapshot and live flag, never a phrase, private key or contact details. Passkey credential IDs live in `localStorage`; private keys never leave the device. The phrase lives in the real wallet ledger (demo has none); encrypted backups hold ciphertext plus a name/address hint and are created and decrypted in the browser. Invite links carry only owner display name, key and rules snapshots; stall links only shop name, tagline and menu. Nothing is uploaded.
- **Test surfaces, node keys, secrets.** Card, Savings and Shop records stay in the local ledger with `mode: 'test'` and never call Fiber APIs; test card details are fake; generated Fiber-style addresses are placeholders. The two `fnn` nodes hold channel keys in folders outside this repo; recovery backs up the wallet ledger only. `.env.local` is gitignored; `.env.example` documents every variable with empty values; receipts contain no cookies, tokens, recovery phrases or passkey IDs.

## Limits and principles

- **Hosted demo is Interactive Sandbox.** No Fiber node is connected: the server Policy Layer runs, dispatch is simulated with a labelled demo hash; a failed live payment returns HTTP 502, never a sandbox settlement. Deployed hosted probes and browser checks pass (C9/C10).
- **Live Fiber runs on two local testnet nodes only.** The phone or browser is the client, never a node. Live dispatch needs the owner live token; the post-guard 2026-12-19 UI run re-verified the guard-enabled live flow on three fresh synthetic test wallets. Every live payment settles to the single configured recipient node; the payee is a policy label, not a routed destination. Multi-payee routing is roadmap.
- **Prototype trust boundary.** Requests carry intent only and the server enforces rules from the sealed session; with no accounts, the owner's browser is the source of key and rule edits. Production needs authenticated accounts, server-side policy storage and client-side signing (`fiber-js` WASM, CKB `secp256r1` lock scripts, verifiable policy cells or receipts).
- **No real money, no token; rules are app-enforced.** Test Dollars have no real value (1 Test Dollar = 1 test CKB in live mode). Fiber bounds locked exposure; the Policy Layer enforces caps, expiry, freeze and allowlist before dispatch; automatic period rollover belongs in the production service. No token, no float or yield income, no real card issuing, cash out, custody or regulated money transmission.
- **Test-mode surfaces never touch Fiber.** Shop, Savings and Dollar Card move Test Dollars in the local ledger with zero `/api/fiber/pay` calls; no acquiring partner, card issuer or real yield yet; Cash out and Developers API are placeholders.
- **Cross-border is a quote plus Test Dollar settlement.** Fixed reference rates for display only; no FX, on/off-ramp or local payout; the ~6% / 1-3 day comparison is illustrative. Saved payout details stay masked on receipts.
- **Recovery is local; sync is partial; prototypes remain.** Phrase and backup file are both required; backups are snapshots; old passkeys are not revoked remotely; invite devices hold a standalone snapshot; remote freeze and cross-device sync are not built. Fiber-style addresses (66 hex) are not spendable; the in-memory rate limiter protects one Node process and needs a shared store in production. Not a bank; Testnet only.

**Roadmap.** 0-3 months: hosted Fiber node and LSP; authenticated accounts; encrypted cross-device sync with live freeze; multi-payee routing; cross-device shop terminals; licensed on-ramp partner; 100-family pilot (US/UK to Nigeria). 3-18 months: UDT stablecoin channels on Fiber, non-custodial client-side signing, verifiable policy cells, per-user Fiber nodes, card issuing via a licensed partner, developer API; Kenya and Indonesia corridors; local payout and FX partners; Kivo Plus.

## Docs

| Doc | What it covers |
| --- | --- |
| [evidence/README.md](evidence/README.md) · [evidence/live-runs.md](evidence/live-runs.md) · [evidence/live-runs-2026-12-19/](evidence/live-runs-2026-12-19/) · [evidence/testnet-pilot.md](evidence/testnet-pilot.md) | Claim kinds, receipts and limits; recorded local testnet facts; post-guard live UI run; owner-reported users + 3 verified test wallets |
| [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) · [docs/DEMO_VIDEO.md](docs/DEMO_VIDEO.md) · [docs/LANDING_PAGE.md](docs/LANDING_PAGE.md) · [docs/RECOVERY.md](docs/RECOVERY.md) | Two-node setup, full run log + post-guard run; film script and honesty notes; landing mapping; recovery format |
| [docs/SHOP.md](docs/SHOP.md) · [docs/SAVINGS.md](docs/SAVINGS.md) · [docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md) · [docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md) · [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md) | Test shop and terminals; test yield; test card; corridor; receive and cash out |
| [docs/CKB.md](docs/CKB.md) · [docs/WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md) · [docs/PROJECT_IDEA.md](docs/PROJECT_IDEA.md) · [docs/POSITIONING.md](docs/POSITIONING.md) · [docs/PRD_AND_TRD.md](docs/PRD_AND_TRD.md) · [LICENSE](LICENSE) | CKB view; addresses; thesis with sourced assumptions; positioning; requirements; MIT license |

## Credits & license

Built for the **CKBoost Show Me the Use Case: Fiber Network Product Hackathon** (December 2026). Built with [Next.js 15](https://nextjs.org), [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), WebAuthn, Web Crypto, [Fiber `fnn` v0.10.1](https://www.fiber.world) JSON-RPC, Nervos CKB testnet and [Vercel](https://vercel.com). Remittance benchmarks: World Bank Remittance Prices Worldwide (Q3 2025); flow context: IFAD and the World Bank (2025). Film narration: ElevenLabs voice Sarah; original music synthesized for the film.

**License:** [MIT](LICENSE), copyright (c) 2026 kaelah971. **Hosted demo:** [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app) (Interactive Sandbox) · **Film:** [4:15 MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · **Source:** [github.com/kaelah971/kivo](https://github.com/kaelah971/kivo)
