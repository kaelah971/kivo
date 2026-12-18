# Kivo — Give out a key, not your wallet

A passkey-secured **Fiber Network allowance wallet** for cross-border families and everyday spending.  
Set your own Wallet Rules, issue capped & freezeable keys to family members (or an AI agent), and watch the Policy Layer allow, refuse, or freeze every payment before it ever reaches Fiber.

Built for the CKBoost *Show Me the Use Case: Fiber Network Product Hackathon*.

- **Live demo:** https://kivo-ashen.vercel.app
- **Source:** https://github.com/kaelah971/kivo

| | |
|---|---|
| **Stack** | Next.js 15 (App Router) · TypeScript strict · Tailwind CSS · lucide-react · qrcode.react · qr-scanner |
| **Auth** | Native WebAuthn passkeys (ES256 / Face ID / Touch ID / Windows Hello) + Demo Passkey fallback |
| **Payments** | Local Fiber (`fnn`) JSON-RPC via `/api/fiber/*` with automatic, clearly-labelled **Interactive Sandbox** fallback |
| **State** | React Context + `localStorage` (wallet, rules, keys, receipts) · `sessionStorage` (unlock session) |
| **Design** | Mobile-first dark fintech shell, centered `max-w-[430px]` on desktop |

> **Honesty rule:** Test Dollars are demo USD units — not real money. Every receipt is labelled **Live Fiber Testnet** or **Interactive Sandbox**. Kivo never claims Fiber enforces weekly/per-tap caps itself: channel capacity bounds total locked exposure on CKB; Kivo's Policy Layer checks every rule before dispatching a payment.

> **Hosted demo note:** the Vercel deployment (https://kivo-ashen.vercel.app) runs in **Interactive Sandbox** mode because no local `fnn` nodes are reachable from Vercel's servers. Run locally with your own Fiber testnet nodes to see **Live Fiber Testnet** receipts.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # optional - defaults target local fnn nodes on 8227 (owner) / 8237 (recipient)
npm run dev                  # http://localhost:3000
```

Production check:

```bash
npm run typecheck
npm run build
npm start
```

### Try the 90-second judge flow

1. Open the app → **Continue with Demo Passkey** (or create/unlock a real passkey with Face ID / Touch ID / Windows Hello — the gate accepts your primary or backup passkey).
2. **Home** → balance in USD; switch display currency to **NGN / KES / IDR / EUR / GBP** with the currency pill; **Scan to pay** jumps straight to the Pay scanner.
3. **Keys** → Sam (Uni Brother) is pre-seeded: **$30/week, $10 max per tap, ends Dec 31, 2026**.
   - **Spend $1.50** → Policy Layer passes → receipt opens with measured latency, fee, payment hash and mode badge.
   - **Try $12.00** → refused instantly: *"Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap."* No payment dispatched.
   - Flip **Freeze key** → **Spend $1.50** → *"Blocked: Sam (Uni Brother)'s key is frozen."*
   - Custom tester: `Campus Cafe` (allowlisted) vs `Quick Mart` (blocked by allowlist), or any amount.
4. **Pay → Scan** (default tab) → **tap a demo Kivo Code**:
   - `Campus Cafe · $1.50` → Pay from Sam's key → Policy Layer passes → settled over Fiber → receipt.
   - `Sneaker Store · $12.00` → Pay from Sam's key → **refused by the Policy Layer** before any payment (moves $0.00, logged as refused).
   - Also: **paste a Kivo link**, **upload a QR image**, or point a real camera at a QR — and tap **Show QR codes** to display the demo codes for scanning from another device.
5. **Pay → Receive** → edit *Show as* + amount → **Update Kivo Code** → QR + copyable link for your own Kivo Code, with the raw live/sandbox Fiber invoice below. **Show my code instead** on the Scan tab jumps here.
6. **Pay → Send** → manual send to a contact/handle (above $25 asks for passkey confirmation).
7. **Me → Wallet Rules** → change global per-tap ceiling, default weekly allowance, passkey threshold, payee allowlist, or hit **Panic Switch: Freeze All Keys**.
8. **Me → Backup passkey** → add a second passkey (security key / another phone / password manager); **Lock Kivo** then unlock with either credential.
9. **Faucet** → one-tap **Test Dollars** top-up with a receipt.
10. **Activity** → monthly net summary, Money in / Money out, 7-day money-out bars, filters All / My Spend / Allowances / Refused; tap any row for its receipt.

---

## Kivo Codes & Scan to pay

A **Kivo Code** is a self-describing payment request shared as a QR or link:

```
https://<host>/pay?to=Campus%20Cafe&amount=1.50&memo=Lunch
```

- **Scan (default Pay tab)** — live camera viewfinder via `getUserMedia` + `qr-scanner` (`facingMode: environment`, native `BarcodeDetector` with worker/WASM fallback). Fallbacks: paste a Kivo link, upload a QR image, tap a demo code, or show demo QR codes for scanning on another device. Unknown QRs show a clear message and never auto-pay; camera stops when you leave the tab or a sheet/receipt opens.
- **Scanned confirmation sheet** — shows payee, memo and amount, then **Pay from**: every allowance/agent key (defaults to the first active Family Allowance key) or Wallet. Key scans run the full Policy Layer (caps, allowlist for Family Allowances, expiry, freeze, balance) — refused scans move $0.00 and still log a refused receipt. Wallet scans above the passkey threshold switch to the passkey-confirmation step.
- **Receive — "Show my code"** — edit the payee label (`Kivo Owner`, or a shop name) and amount → QR encodes your Kivo Code link (copy/share) with the live/sandbox Fiber invoice string below. When a payer confirms a Kivo Code, Kivo creates a fresh Fiber invoice for that amount on the recipient node and settles over Fiber — live or Interactive Sandbox.
- **Safety** — codes carry only payee, amount and memo (never keys); links are strictly validated (`/pay` URLs or `kivo://pay`, positive amount, capped at $10,000); nothing pays without explicit confirmation.

---

## Live Fiber Testnet vs Interactive Sandbox

Kivo probes the owner node's `node_info` (2-second timeout).

- **Live Fiber Testnet** — a local `fnn` node answers `node_info`. `/api/fiber/pay` calls `new_invoice` on the recipient node, then `send_payment` on the owner node, polls `get_payment` until `Success`/`Failed`, and returns the node's real `payment_hash`, fee and measured end-to-end latency. Live failures are surfaced honestly (HTTP 502) — Kivo never silently settles a failed live payment in the sandbox.
- **Interactive Sandbox** — no node reachable (e.g., on Vercel or without a local `fnn`). `/api/fiber/pay` runs the exact same Policy Layer first, then simulates dispatch and returns a demo `payment_hash` with measured latency. Every receipt, screen badge and README says Sandbox.

### Going live locally (Fiber v0.10.1)

Kivo targets the Fiber `fnn` JSON-RPC schema (`node_info`, `list_channels`, `new_invoice`, `send_payment`, `get_payment`).

> **Verified live locally (18 Dec 2026):** two `fnn` v0.10.1 testnet nodes (`kivo-owner` RPC 8227 / `kivo-recipient` RPC 8237) with a funded **500 CKB** channel settled live Kivo payments in ~200 ms with real payment hashes (e.g. `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e`), while Policy Layer refusals dispatched nothing to the node. Topology, restart commands and evidence: [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) · live screenshots: [shots/live-01-home.png](shots/live-01-home.png), [shots/live-02-receipt.png](shots/live-02-receipt.png), [shots/live-04-receive.png](shots/live-04-receive.png).

1. Run a local two-node testnet setup: **Node 1 (owner)** on RPC `http://127.0.0.1:8227` / P2P `8228` and **Node 2 (recipient)** on RPC `http://127.0.0.1:8237` / P2P `8238` (the standard Fiber quick-start port layout), connected by a funded testnet channel. Follow Fiber's official quick starts: [Basic Transfer](https://www.fiber.world/docs/quick-start/basic-transfer) · [Transfer Stablecoins](https://www.fiber.world/docs/quick-start/transfer-stablecoin) · [Network Resources](https://www.fiber.world/docs/quick-start/network-resources).
2. Fund both nodes from the faucets: [CKB Testnet faucet](https://faucet.nervos.org) and [cWBTC faucet](https://faucet-cwbtc.ckb.dev). Testnet reality: public nodes require **500 CKB or 10 cWBTC** minimum channel funding and V2 channels reserve **100 CKB per side**.
3. Set `.env.local`:

```bash
FIBER_OWNER_RPC_URL=http://127.0.0.1:8227
FIBER_RECIPIENT_RPC_URL=http://127.0.0.1:8237
FIBER_LIVE_UNITS_PER_USD=100000000   # 8 decimals: 1 Test Dollar = 1 CKB unit-equivalent by default
FIBER_LIVE_CURRENCY=Fibt
# For a UDT channel (e.g. testnet cWBTC), uncomment FIBER_LIVE_UDT_TYPE_SCRIPT in .env.example
```

4. Restart `npm run dev`. The header badge flips to **Live Fiber Testnet**; **Me → Fiber Network** shows both nodes' version, pubkey, peers and ready/total channels with a Refresh button.
5. **Me → Fiber Network → Refresh** re-probes at any time.

> The live path is wired to the documented v0.10.1 RPC shapes and degrades to the labelled sandbox whenever a node is unreachable. If you plan to record a live demo, verify your own local node setup first and keep the channel funded inside the cap you want to test.

### Why does the ledger balance differ in live mode?

Live mode settles from your connected owner node's channel; the displayed Test Dollar balance is Kivo's demo ledger. The **Faucet** page states this plainly: in sandbox mode it credits the demo balance instantly; in live mode real spendable funds come from your `fnn` channel, and a payment only settles if the node can route it.

---

## Honest enforcement architecture

```text
[Kivo mobile-first UI]
   │  WebAuthn passkey (Face ID / Touch ID / Windows Hello) — no seed phrase
   │  Owner sends above threshold → passkey confirmation
   ▼
[Policy Layer — src/lib/policy.ts]  ← same pure function in UI + API
   │  1. Panic Freeze off
   │  2. Key not frozen
   │  3. Key not expired
   │  4. amount ≤ global max per tap
   │  5. amount ≤ key max per tap
   │  6. spent + amount ≤ period cap
   │  7. payee on allowlist (when enabled — Family Allowance keys)
   │  8. amount ≤ available channel balance
   │  → any failure: HTTP 403 PolicyRefusal, zero funds move, attempt logged in Activity
   ▼
[Fiber dispatch — /api/fiber/pay]
   ├─ Live: node_info probe → new_invoice (recipient) → send_payment (owner) → poll get_payment
   │        returns real payment_hash, fee and measured latency
   └─ Sandbox (node unreachable): simulated dispatch, clearly labelled everywhere
```

- **Fiber channel capacity** bounds *total locked exposure* anchored on Nervos CKB.
- **Kivo's Policy Layer** enforces weekly/daily caps, per-tap limits, allowlist, expiry and freeze *before* every dispatch.
- **Refusals are receipts too**: refused attempts are logged with the rule triggered, and move $0.00.

---

## Routes & API

| Route | What it does |
|---|---|
| `/` | Passkey gate → Home dashboard (balance in local currency, Send again, active allowance preview, Wallet Rules shortcut, recent activity) |
| `/keys` | Hero Family Allowances + secondary Agent Keys; one-tap Freeze; built-in Spend Tester; enforcement explainer |
| `/activity` | Monthly net summary + Money in / Money out + 7-day bars; All / My Spend / Allowances / Refused filters; tap any row for a ReceiptModal |
| `/pay` | **Scan** (camera, paste link, upload QR image, demo codes, demo QR sheet) · **Send** (contacts/handle, quick amounts, passkey threshold) · **Receive** (editable Kivo Code QR + link, raw Fiber invoice) |
| `/faucet` | 1-tap Test Dollars faucet with receipt + honest funding note |
| `/me` | Passkey credential status, **Backup passkey** (add / remove; unlock with either), Lock, currency picker, Wallet Rules summary, Fiber Network status, Reset demo data |
| `/me/rules` | Global max per tap, default weekly allowance, passkey threshold, payee allowlist, Panic Switch, reset |
| `GET /api/fiber/status` | Probes owner/recipient `node_info` + `list_channels` (2 s timeout) → `{ mode, owner, recipient, endpoints, reason }` |
| `POST /api/fiber/invoice` | `new_invoice` on recipient node, or clearly-labelled sandbox invoice |
| `POST /api/fiber/pay` | Policy check → live `new_invoice` + `send_payment` + `get_payment` polling, or sandbox fallback |

### API examples

```bash
curl http://localhost:3000/api/fiber/status

curl -X POST http://localhost:3000/api/fiber/pay \
  -H 'Content-Type: application/json' \
  -d '{"amountUsd":2,"payee":"Ada","ownerBalanceUsd":45}'

# refused by policy (HTTP 403, nothing dispatched):
curl -X POST http://localhost:3000/api/fiber/pay \
  -H 'Content-Type: application/json' \
  -d '{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam_seed","ownerBalanceUsd":45,
       "key":{"id":"key_sam_seed","kind":"allowance","label":"Sam (Uni Brother)","period":"weekly",
              "periodLimitUsd":30,"spentInPeriodUsd":1.5,"maxPerTapUsd":10,
              "expiresAt":"2026-12-31T23:59:59.000Z","frozen":false,"keyFingerprint":"kivo_key_9f2a7c41d",
              "createdAt":"2026-12-15T00:00:00.000Z"},
       "rules":{"globalMaxPerTapUsd":50,"defaultWeeklyAllowanceUsd":30,"requirePasskeyAboveUsd":25,
                "panicFreezeAll":false,"restrictToAllowlist":true,
                "allowedPayees":["Campus Cafe","Mia\u0027s Bakery","Transit","Bookshop"]}}'
```

`python scripts/smoke-api.py` runs the full API matrix against a running server (owner send, over-balance refusal, allowance settle, over-cap refusal, allowlist refusal, frozen refusal, panic refusal, sandbox invoice, all pages).

---

## Project structure

```text
kivo/
├── docs/                          # Product, positioning, PRD/TRD, build spec, sprint plan
├── shots/                         # Playwright screenshots from the verification run
├── scripts/smoke-api.py           # API smoke matrix
├── src/
│   ├── app/
│   │   ├── layout.tsx · globals.css · page.tsx · icon.svg
│   │   ├── activity/ · pay/ · keys/ · faucet/ · me/ · me/rules/
│   │   └── api/fiber/{status,invoice,pay}/route.ts
│   ├── components/
│   │   ├── MobileShell · BottomNav · PasskeyGate · BalanceCard · SendAgainRow
│   │   ├── KeyCard · KeyFormSheet · ReceiptModal · ModeBadge · CurrencySelector
│   │   └── KivoMark · PageHeader · TxRow · ui (Switch, Sheet)
│   ├── context/WalletContext.tsx
│   └── lib/
│       ├── currency.ts · webauthn.ts · policy.ts · format.ts
│       └── fiber/{types.ts, rpc.ts, sandbox.ts}
├── .env.example
├── next.config.ts · tailwind.config.ts · postcss.config.mjs · tsconfig.json
└── package.json
```

## Data & privacy

- Wallet rules, keys, receipts and currency live only in `localStorage` (`kivo.wallet.v2`) on this device.
- The session unlock flag lives in `sessionStorage` (`kivo.session.v2`); **Lock Kivo** clears it.
- A registered passkey's credential ID lives in `localStorage` (`kivo.passkey.v2`); the private key never leaves the device / password manager.
- No accounts, no analytics, no backend database. Seed history is generated client-side for the demo.

## Known limits & roadmap

- **Demo policy trust model:** `/api/fiber/pay` re-runs the exact policy function on the key/rules/balance snapshot supplied by the client so refusals are enforced server-side in this hackathon build. Production moves state server-side (authenticated sessions, per-owner policy storage) and signs client-side.
- **Custody:** the owner's local `fnn` node holds channel keys in Live mode; production roadmap is `fiber-js` WASM + CKB `secp256r1` lock scripts and verifiable CKB policy cells / receipts.
- **Real money rails:** testnet only (CKB / cWBTC UDT). Production relies on regulated stablecoin UDTs + corridor fiat on/off-ramp partners.
- **Recovery:** passkeys sync through iCloud Keychain / Google Password Manager; **Me → Backup passkey** registers a second credential on this browser so either passkey unlocks Kivo. Cross-device encrypted backup and social guardian recovery are on the roadmap.
- **Period resets:** `spentInPeriodUsd` is tracked per key; automatic weekly/daily rollover belongs in the production policy service.

See [docs/PROJECT_IDEA.md](docs/PROJECT_IDEA.md), [docs/POSITIONING.md](docs/POSITIONING.md), [docs/PRD_AND_TRD.md](docs/PRD_AND_TRD.md), [docs/BUILD_SPEC.md](docs/BUILD_SPEC.md) and [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) for the full product thesis and sprint plan.
