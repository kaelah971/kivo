<div align="center">

# Kivo

### Give out a key, not your wallet.

**Passkey-secured family allowance wallet for Fiber Network testnet.** Keep your wallet; give family, an AI agent or a shop till a key with its own cap and end date. The server Policy Layer approves or refuses every payment before money moves; refusals move $0.00. Test Dollars only.

**Verified:** **9/9** hosted HTTP probes, **61** hosted browser assertions and **490** hosted tour + screen-map assertions pass (Interactive Sandbox) · a post-guard live Fiber Testnet UI run on **3 fresh test wallets** settled three **$1.50** payments in **213 / 216 / 208 ms** with **$0.00** measured fee · **263 tests in 10 files** pass · a **$12.00** spend on a $10.00 per-tap key returns HTTP **403 `KEY_TAP_LIMIT`** and moves **$0.00**.

[Hosted demo](https://kivo-ashen.vercel.app) · [60-second tour](https://kivo-ashen.vercel.app/?tour=1) · [Screen map](https://kivo-ashen.vercel.app/#app-map) · [4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) ([SRT](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt) · [voiceover](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3) · [Release](https://github.com/kaelah971/kivo/releases/tag/demo-v2)) · [Source](https://github.com/kaelah971/kivo)

<p>
  <a href="https://kivo-ashen.vercel.app"><img alt="Hosted demo: Interactive Sandbox" src="https://img.shields.io/badge/HOSTED%20DEMO-INTERACTIVE%20SANDBOX-0A8F68?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/releases/tag/demo-v2"><img alt="Live Fiber: local two-node Fiber Testnet" src="https://img.shields.io/badge/LIVE%20FIBER-LOCAL%20TWO--NODE%20TESTNET-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo/actions/workflows/ci.yml"><img alt="CI: typecheck, test, build" src="https://github.com/kaelah971/kivo/actions/workflows/ci.yml/badge.svg"></a>
</p>

**Hosted demo:** Interactive Sandbox (deployed) | **Live Fiber:** local two-node Fiber Testnet (film + recorded receipts, not hosted) | **Testnet only, no real money**

<a href="https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4"><img src="docs/media/demo-poster.webp" alt="Kivo demo film poster: Give out a key, not your wallet." width="600"></a>

</div>

---

## For judges: 60-second path

No signup, no passkey, Test Dollars only. Hosted = **Interactive Sandbox**; live Fiber = the recorded local two-node testnet run (film + receipts).

1. **Open** [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app) → **Take the 60-second tour** (or `/?tour=1`, or jump to `/?tour=1&step=refusal`). Ten steps autoplay in about 60 s; pause, use arrows or dots, or press the action button to land on that screen in the demo.
2. **See the whole app**: the **Screen map** (`#app-map`) shows 12 app screens, the film and the roadmap, each with a mode label and an **Open this screen** link that works in a fresh tab.
3. **Try the limits**: Keys → **Spend $1.50** settles in Interactive Sandbox and opens a receipt; **Try $12.00** is refused by the server Policy Layer, $0.00 moved; Wallet Rules → **Panic Switch** → next spend refused as `KEY_FROZEN`.
4. **See the live proof**: the [4:15 film](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) records two local `fnn` v0.10.1 nodes: $1.50 settles in 205 ms, $0.00 measured fee, hash `0xb3ff…eea3`; three fresh test wallets settled live in 213 / 216 / 208 ms (2026-12-19).
5. **Check every number**: [What it proves](#what-it-proves) links each claim to its receipt; [All screens at a glance](#all-screens-at-a-glance) maps every screen, deep link and tour step.

## All screens at a glance

Each demo link is a shareable `/?demo=<id>` URL that unlocks the seeded demo wallet (no passkey) and opens that screen; `?tip=` shows a one-line judge tip with the tap to try. The in-app **Judge tour · 60s** chip reopens the tour; hero fast-path chips open Tour steps 2, 3, 4, 5 and 10; Card 14 lists the roadmap.

| Screen | Mode label | Landing / tour | Demo deep link |
| --- | --- | --- | --- |
| Home | Interactive Sandbox | Card 1 · Tour 1/10 | [`?demo=home`](https://kivo-ashen.vercel.app/?demo=home) |
| Keys & limits | Interactive Sandbox | Card 2 · Tour 2/10 | [`?demo=keys`](https://kivo-ashen.vercel.app/?demo=keys) |
| Spend $1.50 (receipt) | Interactive Sandbox | Tour 3/10 | [`?demo=keys-within-cap`](https://kivo-ashen.vercel.app/?demo=keys-within-cap) |
| Try $12.00 (refused) | Interactive Sandbox | Tour 4/10 | [`?demo=keys-refusal`](https://kivo-ashen.vercel.app/?demo=keys-refusal) |
| Wallet Rules + Panic Switch | Interactive Sandbox | Card 3 · Tour 5/10 | [`?demo=rules-freeze`](https://kivo-ashen.vercel.app/?demo=rules-freeze) |
| Pay, scan & receive | Interactive Sandbox | Card 4 | [`?demo=pay`](https://kivo-ashen.vercel.app/?demo=pay) |
| Cross-border preview | Simulated preview | Card 5 · Tour 6/10 | [`?demo=pay-corridor`](https://kivo-ashen.vercel.app/?demo=pay-corridor) |
| Activity & receipts | Interactive Sandbox | Card 6 | [`?demo=activity`](https://kivo-ashen.vercel.app/?demo=activity) |
| Restore wallet | Interactive Sandbox | Card 7 · Tour 7/10 (also locked `/restore`) | [`?demo=restore`](https://kivo-ashen.vercel.app/?demo=restore) |
| Recovery phrase | Interactive Sandbox | Card 8 | [`?demo=recovery`](https://kivo-ashen.vercel.app/?demo=recovery) |
| Shop & till | Test preview | Card 9 · Tour 8/10 | [`?demo=shop`](https://kivo-ashen.vercel.app/?demo=shop) |
| Savings pots | Simulated preview | Card 10 · Tour 9/10 | [`?demo=savings`](https://kivo-ashen.vercel.app/?demo=savings) |
| Dollar Card | Simulated preview | Card 11 | [`?demo=card`](https://kivo-ashen.vercel.app/?demo=card) |
| CKB & Fiber | Interactive Sandbox | Card 12 | [`?demo=ckb`](https://kivo-ashen.vercel.app/?demo=ckb) |
| Live Fiber Testnet film (4:15) | Local Fiber Testnet (film/recorded) | Card 13 · Tour 10/10 · `#film` | [MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · [Release](https://github.com/kaelah971/kivo/releases/tag/demo-v2) |

## Verify in 60 seconds

```bash
npm ci && npm run verify && npm run build   # tsc + 263 tests in 10 files + production build
python scripts/verify_claims.py --claims evidence/claims.json --run --markdown   # 11/11 claims pass
node scripts/tour-browser-check.mjs --serve   # local build: 490 assertions (tour, screen map, every deep link fresh)
```

Curl the **deployed site** (Interactive Sandbox; locally `BASE=http://localhost:3000`):

```bash
BASE=https://kivo-ashen.vercel.app
curl -s $BASE/api/fiber/status   # 1. mode "sandbox"
SESSION='{"walletId":"readme_demo","balanceUsd":45,"rules":{"globalMaxPerTapUsd":50,"defaultWeeklyAllowanceUsd":30,"requirePasskeyAboveUsd":25,"panicFreezeAll":false,"restrictToAllowlist":true,"allowedPayees":["Campus Cafe"]},"keys":[{"id":"key_sam","kind":"allowance","label":"Sam (Uni Brother)","period":"weekly","periodLimitUsd":30,"spentInPeriodUsd":1.5,"maxPerTapUsd":10,"expiresAt":"2027-12-31T23:59:59.000Z","frozen":false}]}'
curl -s -c jar.txt -X POST $BASE/api/wallet/session -H 'content-type: application/json' -d "$SESSION"   # 2. opaque HttpOnly cookie, liveAuthorized:false
curl -s -b jar.txt -c jar.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' -d '{"amountUsd":1.5,"payee":"Campus Cafe","keyId":"key_sam"}'   # 3. 200 settled, mode "sandbox", recipientMode "single_configured_demo_node"
curl -s -i -b jar.txt -X POST $BASE/api/fiber/pay -H 'content-type: application/json' -d '{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam"}'   # 4. 403 KEY_TAP_LIMIT
curl -s -b jar.txt $BASE/api/wallet/session   # 5. server spent 3.00, balance 43.5
```

Tampered policy fields or a bad `expiresAt` return **400 `POLICY_STATE_NOT_ACCEPTED`**; no cookie returns **401 `SESSION_REQUIRED`**. All of the above is hosted Interactive Sandbox; no real funds move. Evidence scripts (browser ones need `playwright-core` + Chromium via `scripts/lib/find-chrome.mjs`; `HOSTED_IP=64.29.17.67` if hosted DNS is slow): `http-evidence.mjs --check all` (local, 6 probes), `hosted-evidence.mjs --check all` (deployed, 9 probes, C9), `hosted-browser-check.mjs --write-receipts` (deployed, 61 assertions, C10), `tour-browser-check.mjs --base-url https://kivo-ashen.vercel.app --write-receipts --out evidence/receipts/tour/hosted` (deployed, 490 assertions, C11), `capture-tour.mjs`, `live-testnet-check.mjs` (C7/C8), `check_recorded_evidence.py`. Suite: 263 Vitest tests in 10 files + these scripts.

## What it proves

| Number | What it means | Receipt |
| --- | --- | --- |
| **403 KEY_TAP_LIMIT on $12.00 vs $10.00 cap** | Refuses a $12.00 spend on a $10.00 per-tap key with HTTP 403 KEY_TAP_LIMIT and moves $0.00 (local production build). | [receipt](evidence/receipts/http-over-cap.txt) |
| **$1.50 settled; spent $1.50 -> $3.00** | Settles the $1.50 in-cap spend in Interactive Sandbox; server spent 1.50 -> 3.00, balance 45.00 -> 43.50. | [receipt](evidence/receipts/http-in-cap.txt) |
| **400 POLICY_STATE_NOT_ACCEPTED** | Tampered policy fields (key, rules, ownerBalanceUsd) return HTTP 400 POLICY_STATE_NOT_ACCEPTED; no settlement. | [receipt](evidence/receipts/http-tamper.txt) |
| **263 tests in 10 files** | Vitest suite: policy, session crypto, snapshot validation, rate limiter, recovery crypto, judge tour/screen-map config and API routes. | [receipt](evidence/receipts/npm-test.txt) |
| **205 ms, $0.00 measured fee, hash 0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e** | Earlier pre-guard local two-node Fiber Testnet run (18 Dec 2026): $1.50 allowance spend settled in 205 ms with $0.00 measured fee (not hosted). | [receipt](evidence/live-runs.md) |
| **A small group of real testnet users (owner-reported; exact external count not recorded)** | Owner reports a small group of real testnet users (external; exact count and dates not in repo; testnet only, no real funds). | [receipt](evidence/testnet-pilot.md) |
| **3 fresh wallets, 3 live payments: 213 / 216 / 208 ms, $0.00 fee, hash 0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3** | Post-guard Live Fiber Testnet UI run (2026-12-19, local fnn v0.10.1): 3 fresh synthetic verification wallets settled $1.50 live in 213, 216 and 208 ms, $0.00 fee; 4 UI refusals (3 KEY_TAP_LIMIT, 1 KEY_FROZEN), $0.00 moved; channel owner local 172.15 -> 167.65 CKB, recipient remote 227.85 -> 232.35 CKB; all three full hashes in evidence/live-runs-2026-12-19/payments.json. | [receipt](evidence/live-runs-2026-12-19/run-receipt.txt) |
| **3 fresh testnet wallets (synthetic verification personas; not external customers)** | Separate from owner-reported external users: 3 fresh testnet wallets used through the app UI on 2026-12-19 (Audit Owner NGN owner, Audit Teen USD invited dependent, Audit Carer IDR owner); synthetic verification personas, not external customers. | [receipt](evidence/testnet-pilot.md) |
| **Hosted HTTP probes 9/9 PASS (sandbox; 401/400/403 enforced)** | Deployed https://kivo-ashen.vercel.app passes 9/9 hosted HTTP probes: landing 200 updated metadata; status sandbox; HttpOnly/SameSite=Lax/Secure session liveAuthorized=false; $1.50 settles sandbox (spent 1.50 -> 3.00, balance 45 -> 43.50); $12 -> 403 KEY_TAP_LIMIT; tampered body -> 400 POLICY_STATE_NOT_ACCEPTED; no session -> 401 SESSION_REQUIRED; invalid expiry -> 400; owner sync keeps spent 3.00. | [receipt](evidence/receipts/hosted/hosted-summary.txt) |
| **Hosted browser check: 61 assertions PASS ($1.50 sandbox settled; $12 and frozen 403)** | Deployed site in headless Chromium (1440/430/390): 61 assertions pass; pill says Testnet build + Hosted demo runs in Interactive Sandbox; film links resolve; Try the demo settles $1.50 sandbox, refuses $12 (403 KEY_TAP_LIMIT) and frozen spend (403 KEY_FROZEN); no unexpected console errors. | [receipt](evidence/receipts/hosted/hosted-playwright.txt) |
| **Hosted tour + screen map check: 490 assertions PASS (all deep links fresh-context)** | Deployed site passes the Judge Tour + screen map check (490 assertions): tour CTA above the fold at 1440x900 and 390x844; 14 cards with required mode labels; ?tour=1 and ?step= open, autoplay, pause/resume, navigate, stop/replay, trap/return focus, close on Esc/backdrop, start paused under reduced motion; the tour step image loads when shown; all 10 tour actions, all 12 app cards, all 14 /?demo= links and a mobile card open the unlocked demo in fresh contexts; $1.50 sandbox settle and $12.00 403 KEY_TAP_LIMIT still pass; zero console/page errors. | [receipt](evidence/receipts/tour/hosted/tour-check.txt) |

**Measured** = real HTTP/headless-Chromium check against the deployed site, a local production build, or the test runner. **Testnet** = recorded local two-node run, verified test wallet or owner-reported user; commands re-check receipts, not live nodes.

## Testnet users

Owner reports a small group of real testnet users (exact external count, dates and corridors not recorded); separately, **3 fresh synthetic verification wallets** (not external customers) made 3 live $1.50 payments on 19 Dec 2026 at 213, 216 and 208 ms, $0.00 fee, with 4 policy refusals. Testnet only, no real funds; testnet is the hackathon's expected environment (hosted stays Interactive Sandbox because no public node or LSP is hosted). Details: [evidence/testnet-pilot.md](evidence/testnet-pilot.md).

## What Kivo does

**One wallet, many keys:** a passkey wallet with a 12-word BIP39 phrase and encrypted backup; allowance keys (family, AI agents, shop staff phones) with a weekly or daily cap, max per tap and end date; Wallet Rules (allowlist up to 24, passkey threshold, Panic Freeze). `/api/fiber/pay` runs the Policy Layer server-side against sealed session state: approved spends settle over Fiber (or labelled sandbox) with latency, fee and hash; blocked spends return HTTP 403 and move $0.00.

## The Policy Layer: rules checked before dispatch

Owner snapshot -> `POST /api/wallet/session` -> sealed `kivo_session` (AES-256-GCM, HttpOnly, `SameSite=Lax`, `Secure`, 12h) -> intent-only `POST /api/fiber/pay` -> `src/lib/policy.ts` -> dispatch or HTTP 403.

- **Intent only.** Pay takes `amountUsd`, `payee`, optional `memo`, `keyId`; policy fields (`key`, `rules`, `ownerBalanceUsd`, `spentInPeriodUsd`, `frozen`, `maxPerTapUsd`, `kind`, `expiresAt`, `liveAuthorized`, ...) return **400 `POLICY_STATE_NOT_ACCEPTED`**, bad boundary input **400 `INVALID_*`**.
- **Sealed state.** The cookie holds wallet id, owner name, balance, rules, keys (server spent totals, `kind`) and `liveAuthorized`; a settled spend increments spent, decrements sandbox balance and re-seals, while refusals and failed live payments do not. Missing or short (<32 chars) `KIVO_SESSION_SECRET` in production returns **503 `SESSION_SECRET_MISSING`**.
- **Live auth.** `liveAuthorized` is set only when `/api/wallet/session` gets `x-kivo-live-token` matching `KIVO_LIVE_API_TOKEN` (constant-time, never in a URL); without it a reachable local node returns **403 `LIVE_AUTH_REQUIRED`** before `new_invoice`/`send_payment`, and live invoice/receive routes need it too. No accounts exist: the owner's browser syncs key/rule edits into the sealed session and the server enforces payments against that session, never the body; `kind` comes from the session only. Hosted has no live token and only settles in sandbox. In-memory limits per wallet/IP (429 + `Retry-After`; pay 40/min, session 120/min, invoice 30/min) need a shared store in production.
- **Rules.** Valid amount (finite, > 0, <= 100000), Panic Freeze off, key not frozen, expiry parses and is future (`INVALID_KEY_EXPIRY`), within `globalMaxPerTapUsd` ($50) and key `maxPerTapUsd`, `spent + amount <= periodLimitUsd`, payee on `allowedPayees` when `restrictToAllowlist` (max 24; allowance keys only), within balance and channel liquidity; owner sends above `requirePasskeyAboveUsd` ($25) need a fresh passkey. Codes: `KEY_TAP_LIMIT`, `GLOBAL_TAP_LIMIT`, `PERIOD_LIMIT`, `KEY_FROZEN`, `PANIC_FREEZE`, `KEY_EXPIRED`, `INVALID_KEY_EXPIRY`, `PAYEE_NOT_ALLOWED`, `INSUFFICIENT_CHANNEL_BALANCE`, `INVALID_*`. Fiber bounds locked exposure, not these rules.

## Fiber Network is the core infrastructure

Fiber supplies settlement and proof: `new_invoice` on the recipient, `send_payment` on `kivo-owner`, `get_payment` for the real hash, measured latency and fee. Off-chain speed and a $0.00 measured fee make $1.50 allowances viable; a funded 500 CKB testnet channel bounds exposure. Calls use the server-side JSON-RPC client `src/lib/fiber/rpc.ts`; the browser never talks to a node.

- **Live Fiber Testnet:** local `fnn` v0.10.1 answers `node_info` + live-authorized session -> policy -> `new_invoice` -> `send_payment` -> `get_payment` until `Success`/`Failed`; the receipt shows the real hash, fee and latency; failures return HTTP 502, never a sandbox receipt.
- **Interactive Sandbox:** no node answers (hosted demo, or no local `fnn`) -> same Policy Layer, simulated dispatch, labelled everywhere.

**Post-guard Live Fiber Testnet UI run (2026-12-19; C7/C8):** local `fnn` v0.10.1 nodes `kivo-owner` (RPC 8227) and `kivo-recipient` (RPC 8237), channel `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b` `ChannelReady`, keys outside this repo, 1 Test Dollar = 1 test CKB; three fresh synthetic verification wallets used the real app UI on the local production build with the owner live token.

| Wallet / persona / role | Live $1.50 payment to Campus Cafe | Refusals |
| --- | --- | --- |
| A: Audit Owner, owner, NGN, key `Audit Teen` | `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`, **213 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT`; frozen $1.50 -> 403 `KEY_FROZEN` |
| B: Audit Teen, invited standalone dependent, USD | `0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996`, **216 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |
| C: Audit Carer, owner, IDR, key `Audit Student` | `0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df`, **208 ms**, **$0.00** fee | $12.00 -> 403 `KEY_TAP_LIMIT` |

Settled: `mode: "live"`, full hash, `routingFeeUsd: 0`, `recipientMode: "single_configured_demo_node"`; sessions `liveAuthorized: true`, spent 0 -> 1.50, balance 25 -> 23.50 (B standalone 1000 -> 998.50), A `frozen: true`; channel owner local **172.15 -> 167.65 CKB**, recipient remote **227.85 -> 232.35 CKB**. Evidence: [evidence/live-runs-2026-12-19/](evidence/live-runs-2026-12-19/), [evidence/live-runs.md](evidence/live-runs.md) (earlier pre-guard 205 ms film run, C5).

**Payee routing:** every live payment settles to the single configured recipient node (`kivo-recipient`); the payee is only a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap.

## Recovery: lose your phone, keep your wallet

Every new real wallet gets a **12-word BIP39 recovery phrase** and an **AES-256-GCM encrypted backup file**, created and decrypted locally in the browser; neither is sent to Kivo and there is no account recovery. Onboarding shows 12 numbered words with **Download backup**, **Copy backup code instead**, **I've saved my recovery phrase** and **Do this later in Me**; **Me -> Recovery phrase (`/recovery`)** reveals the phrase and exports a fresh backup or `KIVO-BACKUP-1.` code; **`/restore`** checks the 12 words, unlocks the file or code, previews the wallet and restores it with a new passkey. Phrase and backup are both required; backups are snapshots; old passkeys are not revoked remotely. Details: [docs/RECOVERY.md](docs/RECOVERY.md).

## Test-mode surfaces (previews in Test Dollars)

| Surface | What works today | Honest label and limit |
| --- | --- | --- |
| **Kivo Shop, stall, terminals** | Per-sale/daily limits, keypad charge, staff phone paired by code, public `/stall` menu, withdraw to main balance | **Test shop · simulated**: local ledger only, zero `/api/fiber/pay` calls; no acquiring partner ([docs/SHOP.md](docs/SHOP.md)) |
| **Dollar Card, Savings, Cash out, Receive** | Test card ($150/day cap, freeze, subscriptions); Personal/Family pots, simulate 30 days, payout plan; cash-out roadmap sheet; live-mode receive invoice (15 min, auto-credit when `Paid`) | **Test card · simulated**, **test yield · simulated**, **Demo mode** cash out; receive needs live mode + owner session ([DOLLAR_CARD](docs/DOLLAR_CARD.md), [SAVINGS](docs/SAVINGS.md), [RECEIVE_AND_CASHOUT](docs/RECEIVE_AND_CASHOUT.md)) |
| **CKB tab, Kivo Codes, corridor** | Read-only testnet channel view and faucet link; Kivo Codes; saved contacts with dual-currency quote and receipt | CKB testnet only; corridor rates are display-only, sends settle in Test Dollars, FX/payout is roadmap ([CROSS_BORDER_CORRIDOR](docs/CROSS_BORDER_CORRIDOR.md)) |

## Run it locally

Node.js 20+ (CI: 22; verified: 24), npm, Python 3 for evidence scripts, optionally two local `fnn` v0.10.1 CKB testnet nodes; Chromium/Chrome only for the browser scripts.

```bash
git clone https://github.com/kaelah971/kivo.git && cd kivo && npm ci
cp .env.example .env.local   # KIVO_SESSION_SECRET (and KIVO_LIVE_API_TOKEN for live mode)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # generate a secret/token
npm run dev                  # http://localhost:3000
```

`npm run dev` / `build` / `start` run the app (production needs `KIVO_SESSION_SECRET`, else 503); `npm test` runs Vitest (263 tests); `npm run verify` = typecheck + tests. `node scripts/capture-tour.mjs` (after `npm run build`) starts the local production server, unlocks the demo, captures the real screens (Home, Keys, the $1.50 receipt, the $12.00 refusal, Rules with Panic Switch on, Pay, corridor quote, Restore, Recovery, Shop, Savings, Card, CKB) and writes 15 compressed WebP files to `public/tour/` via `scripts/lib/webp_pack.py` (Pillow; quality 72, 140 KB per-file and 1 MB folder limits). Captures: `public/tour/` (711 KB), `evidence/receipts/tour/hosted/shots/`, `evidence/live-runs-2026-12-19/screenshots/`, `evidence/receipts/hosted/screenshots/`, `docs/media/`. Live mode: [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md).

**Env:** `KIVO_SESSION_SECRET` (required in production, 32+ chars, encrypts `kivo_session`; missing or short gives 503; set in Vercel Production and Preview) · `KIVO_LIVE_API_TOKEN` (owner live token; sessions become `liveAuthorized` only with header `x-kivo-live-token`; local live mode, unset on Vercel) · `NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN` (local live demo only: same value, baked into the client bundle; unset on Vercel) · `FIBER_OWNER_RPC_URL` (`http://127.0.0.1:8227`), `FIBER_RECIPIENT_RPC_URL` (`http://127.0.0.1:8237`) plus `FIBER_LIVE_*`, `FIBER_STATUS_TIMEOUT_MS` (2000) and `FIBER_OWNER_CKB_ADDRESS` (100000000 units per Test Dollar, `Fibt`; see `.env.example`). CI (`.github/workflows/ci.yml`) runs `npm ci`, typecheck, test and build on pushes and PRs to `main`. Code: `src/components/` (`JudgeTour`, `DemoLink`, `JudgeTip`, `AppTourChip`, `landing/`), `src/lib/judge-tour.ts`, `scripts/` (`tour-browser-check.mjs`, `capture-tour.mjs`), `public/tour/`.

## Market & GTM

Kivo targets diaspora senders and remote earners in the UK, US and Europe supporting students and family in Nigeria, Kenya and Indonesia, plus local parents and family shops on the receiving side. Corridor-first wedge: university students and young diaspora earners on UK/US to Nigeria, where small frequent allowances beat monthly lump sums. Why now: remittance prices remain high and remittances remain a lifeline for low- and middle-income countries (World Bank Remittance Prices Worldwide, Q3 2025; IFAD and World Bank, 2025), while Fiber's testnet channels make sub-second, near-zero-fee micro-payments practical to prototype. Roadmap economics: no per-tap fee; a transparent 0.5% to 0.9% sender top-up/FX spread via a licensed on-ramp partner, merchant revenue share, $3.99/month Kivo Plus; acquisition via campus ambassadors, diaspora groups and family-shop referrals. **Internal assumptions, not measured results:** TAM = global personal remittances to low- and middle-income countries; SAM = digital-first allowance corridors into Nigeria, Kenya and Indonesia; SOM = 10,000 active sender-dependent pairs averaging $200/month within 1-2 years. Next milestone: a 100-family pilot (US/UK to Nigeria); no revenue, token or real-money users today.

## Team

Solo developer: **Kaelah** ([@kaelah971](https://github.com/kaelah971)) built Kivo (product, code, copy, film). No teammates are listed because none were supplied or documented; not entered in a Best Team category. Contact: [open an issue](https://github.com/kaelah971/kivo/issues).

## Data & privacy

- **Local by default.** Real wallet data lives in `localStorage` (`kivo.wallet.v3`), the demo wallet in `kivo.wallet.demo.v3`; unlock state lives in `sessionStorage` per tab and **Lock Kivo** clears it. No accounts, analytics or backend database.
- **Cookie, passkeys, recovery, links.** `kivo_session` (HttpOnly, `SameSite=Lax`, `Secure` in production, 12h) carries only the encrypted policy snapshot and live flag. Passkey credential IDs live in `localStorage`; private keys never leave the device; the phrase lives in the real wallet ledger (demo has none); encrypted backups are created and decrypted in the browser. Invite links carry only owner name, key and rules snapshots; stall links only shop name, tagline and menu. Nothing is uploaded.
- **Test surfaces, keys, secrets.** Card, Savings and Shop records stay in the local ledger with `mode: 'test'` and never call Fiber APIs; test card details are fake; Fiber-style addresses are placeholders. Node keys live outside this repo; `.env.local` is gitignored; receipts contain no cookies, tokens, phrases or passkey IDs.

## Limits and principles

- **Hosted is Interactive Sandbox.** No Fiber node is connected: the server Policy Layer runs, dispatch is simulated with a labelled demo hash; failed live payments return HTTP 502, never sandbox settlement (C9-C11).
- **Live Fiber runs on two local testnet nodes only.** The browser never runs a node; live dispatch needs the owner live token, and every live payment settles to the single configured recipient node (the payee is a policy label). Multi-payee routing is roadmap.
- **Prototype trust boundary.** Requests carry intent only and the server enforces rules from the sealed session; without accounts the owner's browser is the source of key/rule edits. Production needs accounts, server-side policy storage and client-side signing (`fiber-js` WASM, `secp256r1` lock scripts, verifiable policy cells).
- **No real money, no token.** Test Dollars have no real value (1 = 1 test CKB in live mode); rules are app-enforced, not consensus-enforced. No token, float, yield income, card issuing, cash out, custody or regulated money transmission.
- **Previews and prototype limits.** Shop, Savings, Dollar Card, cash out and corridor FX/payout move Test Dollars locally or are roadmap (zero `/api/fiber/pay` calls; rates display-only; payout details masked). Recovery needs phrase and backup; backups are snapshots; old passkeys are not revoked remotely; invite devices hold a snapshot; remote freeze and cross-device sync are not built. Fiber-style addresses are not spendable; the in-memory rate limiter needs a shared store. Not a bank; Testnet only.

**Roadmap.** 0-3 months: hosted Fiber node and LSP; accounts; encrypted cross-device sync with live freeze; multi-payee routing; cross-device terminals; licensed on-ramp partner; 100-family pilot. 3-18 months: UDT stablecoin channels, non-custodial signing, verifiable policy cells, per-user Fiber nodes, card issuing via a licensed partner, developer API; Kenya and Indonesia corridors; local payout and FX partners; Kivo Plus.

## Docs

- [evidence/README.md](evidence/README.md) · [live-runs.md](evidence/live-runs.md) · [live-runs-2026-12-19/](evidence/live-runs-2026-12-19/) · [testnet-pilot.md](evidence/testnet-pilot.md) · [tour-check.txt](evidence/receipts/tour/hosted/tour-check.txt): claims, receipts, recorded runs, testnet users, hosted tour + screen map check (C11).
- [docs/LANDING_PAGE.md](docs/LANDING_PAGE.md) (copy rules, judge tour, screen map, deep links, capture script) · [LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) · [DEMO_VIDEO.md](docs/DEMO_VIDEO.md) · [RECOVERY.md](docs/RECOVERY.md) · other guides in `docs/` (SHOP, SAVINGS, DOLLAR_CARD, CROSS_BORDER_CORRIDOR, RECEIVE_AND_CASHOUT, CKB, WALLET_ADDRESS, PROJECT_IDEA, POSITIONING, PRD_AND_TRD) · [LICENSE](LICENSE) (MIT).

## Credits & license

Built for the **CKBoost Show Me the Use Case: Fiber Network Product Hackathon** (December 2026) with [Next.js 15](https://nextjs.org), [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), WebAuthn, Web Crypto, [Fiber `fnn` v0.10.1](https://www.fiber.world) JSON-RPC, Nervos CKB testnet and [Vercel](https://vercel.com). Film narration: ElevenLabs voice Sarah; original music synthesized for the film. **License:** [MIT](LICENSE), copyright (c) 2026 kaelah971.
