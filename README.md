<div align="center">

# Kivo

### Give out a key, not your wallet.

Kivo is a **passkey-secured family wallet on Fiber Network**. Keep your wallet; give family members, an AI agent or a shop till a key with its own cap and end date, and let the Policy Layer approve or refuse every payment before money moves. Approved payments settle over Fiber channels and the receipt carries the real payment hash, measured latency and fee. Refusals move $0.00. Test Dollars only: no real money, no token.

<p>
  <a href="https://kivo-ashen.vercel.app"><img alt="Open the app in your browser" src="https://img.shields.io/badge/OPEN%20APP-IN%20BROWSER-5B48F5?style=for-the-badge&labelColor=17142B"></a>
  <a href="#live-fiber-testnet-vs-interactive-sandbox"><img alt="Hosted demo: Interactive Sandbox" src="https://img.shields.io/badge/HOSTED%20DEMO-INTERACTIVE%20SANDBOX-0A8F68?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://nextjs.org"><img alt="Next.js 15" src="https://img.shields.io/badge/NEXT.JS-15-2A2E34?style=for-the-badge&logo=nextdotjs&logoColor=B9AFF7&labelColor=17142B"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript 5" src="https://img.shields.io/badge/TYPESCRIPT-5-2A2E34?style=for-the-badge&logo=typescript&logoColor=5B9BFF&labelColor=17142B"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 3" src="https://img.shields.io/badge/TAILWIND%20CSS-3-2A2E34?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8&labelColor=17142B"></a>
  <a href="docs/LIVE_FIBER_DEMO.md"><img alt="Fiber fnn v0.10.1" src="https://img.shields.io/badge/FIBER-fnn%20v0.10.1-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="#run-it-locally"><img alt="Recovery test: 49 assertions passing" src="https://img.shields.io/badge/RECOVERY%20TEST-49%20ASSERTIONS%20PASSING-2A2E34?style=for-the-badge&labelColor=17142B"></a>
  <a href="https://github.com/kaelah971/kivo"><img alt="GitHub stars" src="https://img.shields.io/github/stars/kaelah971/kivo?style=for-the-badge&logo=github&logoColor=B9AFF7&labelColor=17142B&color=2A2E34"></a>
</p>

<p>
  <a href="https://kivo-ashen.vercel.app"><b>Open the app</b></a>
  &nbsp;·&nbsp;
  <a href="#what-kivo-does">What Kivo does</a>
  &nbsp;·&nbsp;
  <a href="#try-it-in-60-seconds">Try it in 60 seconds</a>
  &nbsp;·&nbsp;
  <a href="#how-the-policy-layer-works">Rules gate</a>
  &nbsp;·&nbsp;
  <a href="#fiber-network-is-the-core-infrastructure">Fiber core</a>
  &nbsp;·&nbsp;
  <a href="#demo-film-415">Demo film</a>
  &nbsp;·&nbsp;
  <a href="#screens">Screens</a>
  &nbsp;·&nbsp;
  <a href="#run-it-locally">Run locally</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/kaelah971/kivo">Source</a>
</p>

<a href="docs/media/landing.webp"><img src="docs/media/landing.webp" alt="Kivo landing page: Give out a key, not your wallet. A warm paper hero with three phone previews showing keys, home and activity." width="920"></a>

</div>

---

## What Kivo does

Family money is still all or nothing. Handing over a card hands over the whole balance; keeping it turns every small request into a phone call and a separate transfer. Kivo makes it **one wallet, many keys**. Four moves cover the whole product:

1. **Create a wallet and back it up.** Open the wallet with a passkey (Face ID, Touch ID or Windows Hello), pick the currency you think in, then confirm a 12-word BIP39 recovery phrase and download an encrypted backup file. On a new phone, the phrase and backup file plus a new passkey bring the same wallet back.
2. **Keep the wallet, hand out keys.** Give a family member an allowance key with a weekly or daily cap, a maximum per tap and an end date. Wallet Rules add an approved payee list, a passkey threshold for larger sends and Panic Freeze. Any key can be frozen with one switch. The same key model covers an AI agent budget and a staff phone for a family shop.
3. **Let the Policy Layer decide before money moves.** Every spend runs the same pure function in the UI and again in `/api/fiber/pay`. **Approved** payments settle over Fiber and print the real payment hash, measured latency and fee on the receipt. **Blocked** payments return HTTP 403, dispatch nothing and move $0.00.
4. **Everything else supports that loop.** Scoped family views and invite links, Kivo Codes and scanning, a cross-border corridor with dual-currency receipts, Kivo Shop (test) with staff phone terminals and a stall link, Savings and a Dollar Card as test-mode previews, and recovery on any new phone.

The hosted app at [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app) runs in **Interactive Sandbox** because no public Fiber node or LSP is hosted for this hackathon. Run the repo locally beside two real `fnn` v0.10.1 nodes on **CKB testnet** and the same app switches to **Live Fiber Testnet**, the mode the live receipts and the demo film were recorded in. Those nodes run on the dev machine. The phone or browser is always the Kivo client, never a node.

## Try it in 60 seconds

1. **Open [the app](https://kivo-ashen.vercel.app).** Tap **Try the demo** for a clearly labelled sample wallet with no passkey, or **Create my wallet** for real onboarding: name, display currency, **Create with my passkey**, then the backup gate ("Lose your phone, keep your wallet." with the 12 numbered words, **Download backup**, **Copy backup code instead** and **I've saved my recovery phrase**).
2. **Give a key rules.** **Keys → Give an Allowance**: name it (for example `Sam (Uni Brother)`), set a weekly cap (`$30`), a max per tap (`$10`) and an end date, then **Create key**. **Wallet Rules** holds the global per-tap ceiling, passkey threshold, payee allowlist and Panic Freeze.
3. **Watch the gate decide.** On the key card, **Spend $1.50** passes the Policy Layer and opens a receipt with latency, fee, payment hash and the mode badge. **Try $12.00** is refused instantly: "Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap." Flip **Freeze key** and even $1.50 is refused: "Blocked: Sam (Uni Brother)'s key is frozen." Refusals move $0.00 and are logged in Activity.
4. **Bring in the family.** **Open Sam's wallet** switches to a scoped dependent view (allowance card, Scan to pay locked to Sam's key, read-only My Key, scoped Activity, no owner balance). **Invite via link** shares a QR and `/join?i=...` link; a device without a Kivo wallet onboards into a standalone scoped allowance wallet.
5. **Pay and receive.** **Pay → Scan** a Kivo Code (camera, pasted link, uploaded QR image or demo code). **Pay → Send** saves a contact and quotes a cross-border corridor in both currencies, then takes a passkey confirmation and returns a dual-currency receipt. **Pay → Receive** shows your Kivo Code QR, your wallet address and, in live mode, a one-time Fiber invoice.
6. **Lose the phone.** **Me → Recovery phrase** reveals the 12 words again and exports a fresh encrypted backup. Open `/restore` on another browser, enter the words, load the backup file or code, preview the wallet and **Create my passkey & restore wallet**: same address, same balance, same keys, new passkey.

## Demo film (4:15)

[![Kivo demo film poster: Give out a key, not your wallet. Built on Fiber Network, for families who move money across borders. kivo-ashen.vercel.app](docs/media/demo-poster.webp)](demo/kivo-demo.mp4)

A four-minute product film, part spec ad and part walkthrough of the real app, recorded on the local two-node Fiber testnet: **0:00** the gap · **0:17** this is Kivo · **0:34** Step 01, create and back up · **1:04** Step 02, keys with limits · **1:37** Step 03, family · **1:46** Step 04, pay across borders · **2:10** Step 05, Kivo Shop · **2:44** Step 06, recovery · **3:05** Fiber is the key · **3:30** every way money moves · **3:44** trust · **4:02** close.

[MP4](demo/kivo-demo.mp4) · [captions SRT](demo/kivo-demo.srt) · [poster](demo/kivo-demo-poster.png) · [storyboard](demo/kivo-demo-storyboard.jpg) · [voiceover MP3](demo/kivo-demo-voiceover.mp3) · [full script and honesty notes](docs/DEMO_VIDEO.md)

## How the Policy Layer works

Rules live in the wallet and in Wallet Rules. The server re-runs the same pure function (`src/lib/policy.ts`) before any payment is dispatched, so the explanation on screen and the refusal from the API cannot drift apart.

```text
[Kivo mobile-first UI]
   |  WebAuthn passkey (Face ID / Touch ID / Windows Hello) + 12-word recovery phrase backup
   |  Owner sends above threshold -> passkey confirmation
   v
[Policy Layer, src/lib/policy.ts]  <- same pure function in UI + API
   |  1. Panic Freeze off
   |  2. Key not frozen
   |  3. Key not expired
   |  4. amount <= global max per tap
   |  5. amount <= key max per tap
   |  6. spent + amount <= period cap
   |  7. payee on allowlist (when enabled, Family Allowance keys)
   |  8. amount <= available channel balance
   |  -> any failure: HTTP 403 PolicyRefusal, zero funds move, attempt logged in Activity
   v
[Fiber dispatch, /api/fiber/pay]
   |- Live: node_info -> new_invoice (recipient) -> send_payment (owner) -> poll get_payment
   |        returns real payment_hash, fee and measured latency
   `- Sandbox (node unreachable): simulated dispatch, clearly labelled everywhere
```

Any failure returns HTTP 403 with the rule triggered: `PANIC_FREEZE`, `KEY_FROZEN`, `KEY_EXPIRED`, `GLOBAL_TAP_LIMIT`, `KEY_TAP_LIMIT`, `PERIOD_LIMIT`, `PAYEE_NOT_ALLOWED` or `INSUFFICIENT_CHANNEL_BALANCE`. Zero funds move, nothing is dispatched, and the refused attempt is logged in Activity as a receipt too.

| Control | Stored in | What it enforces |
| --- | --- | --- |
| **Global per-tap ceiling** | Wallet Rules (`globalMaxPerTapUsd`, default $50) | Hard maximum on any single payment from any key |
| **Period cap** | Key (`period` weekly or daily, `periodLimitUsd`) | Total the key can spend in the period; remaining is shown on the key card |
| **Max per tap** | Key (`maxPerTapUsd`) | Refuses any single payment above it |
| **End date** | Key (`expiresAt`) | The key stops working after its date |
| **Freeze** | Key (`frozen`) and Wallet Rules Panic Freeze (`panicFreezeAll`) | One switch stops the key's next spend; Panic Freeze stops every key |
| **Payee allowlist** | Wallet Rules (`restrictToAllowlist`, `allowedPayees`, up to 24) plus optional per-key `allowedPayees` | Refuses payees not on the list for Family Allowance keys |
| **Passkey threshold** | Wallet Rules (`requirePasskeyAboveUsd`, default $25) | Owner sends above it need a fresh passkey confirmation |
| **Channel balance** | Fiber | A payment cannot exceed what the `kivo-owner` node can send |

Refused by policy, captured from the hosted deployment (**HTTP 403**, nothing dispatched):

```bash
curl -s -i -X POST https://kivo-ashen.vercel.app/api/fiber/pay \
  -H 'content-type: application/json' \
  -d @- <<'JSON'
{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam_seed","ownerBalanceUsd":45,
 "key":{"id":"key_sam_seed","kind":"allowance","label":"Sam (Uni Brother)","period":"weekly",
        "periodLimitUsd":30,"spentInPeriodUsd":1.5,"maxPerTapUsd":10,
        "expiresAt":"2026-12-31T23:59:59.000Z","frozen":false,
        "keyFingerprint":"kivo_key_9f2a7c41d","createdAt":"2026-12-15T00:00:00.000Z"},
 "rules":{"globalMaxPerTapUsd":50,"defaultWeeklyAllowanceUsd":30,"requirePasskeyAboveUsd":25,
          "panicFreezeAll":false,"restrictToAllowlist":true,
          "allowedPayees":["Campus Cafe","Mia's Bakery","Transit","Bookshop"]}}
JSON
```

```json
{"status":"refused","reason":"Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.","ruleTriggered":"KEY_TAP_LIMIT"}
```

**The honest boundary:** a Fiber channel bounds *total locked exposure* anchored on Nervos CKB. Fiber itself does not enforce caps, expiry, freeze switches or allowlists; Kivo's Policy Layer does, before any dispatch. Kivo is the rules. Fiber is the settlement.

## Fiber Network is the core infrastructure

Kivo is not a wallet UI with a Fiber call attached. Fiber supplies the settlement and the proof behind every real payment, and the rules only make sense at Fiber's speed and cost. A channel can move value by itself, but it has no idea who was allowed to spend it, until when, or on what; the Policy Layer adds that. In live mode the Fiber side is two real `fnn` testnet nodes running on the dev machine, `kivo-owner` and `kivo-recipient`. The browser or phone is the client.

| What Kivo needs | Where Fiber supplies it | Without Fiber |
| --- | --- | --- |
| **Settlement** for allowance spends, Kivo Code payments, sends and cross-border sends | Off-chain payment over a funded Fiber channel: `new_invoice` on the recipient node, `send_payment` on `kivo-owner`, poll `get_payment` | No real payment and no live receipt; the app has only the labelled Interactive Sandbox |
| **Proof on the receipt** | Real payment hash from the node, measured settlement time and fee | Nothing verifiable to put on the receipt |
| **Viable micro-payments** | Off-chain settlement in about a second and $0.00 measured routing fee on the direct channel | A $1.50 allowance or a $12.50 shop sale cannot carry a ~6% remittance fee |
| **Bounded exposure** | Funded channel on CKB testnet, ChannelReady; 1 Test Dollar = 1 test CKB in live mode | No channel balance check and no spendable live balance |
| **Live receive** | One-time Fiber invoice on the recipient node with a 15-minute expiry, auto-credited when the node reports `Paid` | Add money falls back to the demo faucet |
| **Multi-asset future** | Fiber supports UDTs and RGB++ assets on Nervos CKB | Regulated stablecoin balances would need another rail |

Without Fiber, what remains is the onboarding, the Policy Layer and its refusals, the recovery flow and the Interactive Sandbox preview. Everything live stops, and the app says so. Fiber calls run through a server-side JSON-RPC client (`src/lib/fiber/rpc.ts`); the browser never talks to a node directly.

### Live Fiber Testnet vs Interactive Sandbox

Two real Fiber nodes, `kivo-owner` and `kivo-recipient`, run on the dev machine against CKB testnet: one funds and sends (`kivo-owner`), one issues invoices and receives (`kivo-recipient`). A phone or browser is a client: it holds the passkey and the local wallet ledger, and reaches Fiber only through Kivo's API. It never runs `fnn` and never holds channel keys.

Kivo probes `kivo-owner`'s `node_info` with a 2-second timeout (`/api/fiber/status`).

| Mode | When it runs | What `/api/fiber/pay` does | What the receipt shows |
| --- | --- | --- | --- |
| **Live Fiber Testnet** | A local `fnn` node answers `node_info` | Re-runs the Policy Layer, calls `new_invoice` on the recipient node, `send_payment` on `kivo-owner`, polls `get_payment` until `Success` or `Failed`, and returns the node's real `payment_hash`, fee and measured latency. A live failure returns HTTP 502 and is never quietly settled in sandbox | Real hash, latency and fee; settled in test CKB (1 Test Dollar = 1 test CKB) |
| **Interactive Sandbox** | No node reachable: the hosted Vercel demo, or no local `fnn` | Runs the exact same Policy Layer, then simulates dispatch and returns a demo hash with measured latency | Labelled Interactive Sandbox on receipts, badges and cards |

### Verified live on the local two-node testnet

Two `fnn` v0.10.1 testnet nodes, `kivo-owner` (JSON-RPC 8227, P2P 8228) and `kivo-recipient` (JSON-RPC 8237, P2P 8238), joined by a funded 500 CKB channel in `ChannelReady` state. Both run on the dev machine against CKB testnet, with no phone and no public relay involved, and their CKB channel keys live in the node folders outside the repo, separate from the Kivo recovery phrase. In live mode 1 Test Dollar = 1 test CKB (`FIBER_LIVE_UNITS_PER_USD=100000000`).

| Receipt | Amount | Settlement | Measured fee | Payment hash |
| --- | --- | --- | --- | --- |
| Allowance spend, Sam's key to Campus Cafe | $1.50 | 391 ms | $0.00 | `0xc4794581...0d9c72e` |
| Cross-border send, Wallet to Ada | $30.00 | 346 ms | $0.00 | `0xddc61cda...f94fd3` |
| Allowance spend, live receipt screenshot | $1.50 | 205 ms | $0.00 | `0xb3ff2c7b...3b8eea3e` |

A $12 spend on the same $10 max-per-tap key was refused before dispatch (HTTP 403, `KEY_TAP_LIMIT`, $0.00 moved). Full hashes, topology and restart commands: [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md).

## Recovery: lose your phone, keep your wallet

Every new real wallet gets a **12-word BIP39 recovery phrase** and can export an **AES-256-GCM encrypted backup file**, so losing a phone does not mean losing the wallet. Everything happens locally in the browser; Kivo has no servers and cannot recover a wallet for you.

- **Onboarding gate.** After **Create with my passkey**, the new wallet lands on *"Lose your phone, keep your wallet."* with the 12 numbered words, **Copy phrase**, **Download backup**, **Copy backup code instead**, **I've saved my recovery phrase** and **Do this later in Me**. Home keeps a banner until the phrase is confirmed and a backup is downloaded.
- **Me → Recovery phrase (`/recovery`).** Masked words behind **Reveal recovery phrase**, copy phrase, download a fresh encrypted backup of the latest wallet (balance, keys, receipts, contacts, savings, card, shop), copy a backup code, and created / last-backup timestamps.
- **Restore on a new phone (`/restore`, public while locked).** Enter the 12 words with live wordlist and checksum validation, load the backup file or paste the `KIVO-BACKUP-1.` code, **Unlock my backup** to preview the wallet (name, same address, balance, keys, receipts), then **Create my passkey & restore wallet**: same wallet, new passkey for this device.
- **How the backup is locked.** 12 words from the official BIP39 English wordlist (vendored and SHA-256 verified), generated from 128 bits of entropy. The backup envelope (`kivo-backup` v1) is the whole wallet encrypted with AES-256-GCM; the key is derived from the normalized phrase with PBKDF2-SHA256 (210,000 iterations, random 16-byte salt). The file is `kivo-backup-<name>.kivo.txt`, or a `KIVO-BACKUP-1.` base64url code. Only a plaintext hint (name, address, createdAt) sits outside the ciphertext. Nothing is uploaded.
- **Honest limits.** The phrase alone never fetches a wallet: phrase and backup file are both required. A backup is a snapshot, so download a fresh one after big changes. The phrase is stored in this device's local wallet ledger so it can be reopened in Me (lock Kivo when stepping away). Restoring replaces the wallet in that browser and old passkeys are not revoked remotely. Live cross-device sync is still on the roadmap.

Full mechanism, format and verification: [docs/RECOVERY.md](docs/RECOVERY.md).

## Kivo Shop (test): the phone is the till

For families with a business back home, Kivo Shop turns a phone into a till with limits and oversight. It is a **test shop**: sales, limits and withdrawals are simulated Test Dollar ledger moves labelled **Shop · test (simulated)**, never Fiber payments, and there is no merchant acquiring partner yet.

- **Open a shop.** Name, tagline, per-sale and daily limits (defaults $25 and $100). The shop gets its own test address, shop balance and a **Today** dashboard: taken today, payments, average, fees $0.00, and a 4-step checklist (Shop opened · Phone paired · Stall open · First payment).
- **Charge from a keypad.** Product quick-picks, optional note and a 3×4 keypad. Every sale is checked before it is recorded: shop not paused, shop per-sale limit, shop daily limit and, for a paired terminal, the terminal's tighter limits. Refusals move $0.00 and are logged; allowed sales credit the shop balance. **Pause / Reopen** in one tap.
- **Pair a staff phone.** Pick a Family Allowance profile (for example Sam) and tighter limits ($20 per sale, $25 per day): Kivo issues a one-time 6-character code with a 10-minute countdown plus a QR. The paired phone takes payments only: no settings, products, pairing, pause or withdraw. **Remove** in Terminals is instant revocation. Pairing binds a profile on this browser's shared ledger today; cross-device pairing is coming soon.
- **Open a stall.** A public `/stall?s=...` menu with a shareable link and QR; customers tap **Pay with Kivo** for an item. External stall orders do not sync back to the shop ledger yet.
- **Withdraw to Kivo.** Move the shop balance into the main Kivo balance (full by default), logged as a `shop_withdraw` receipt. **Developers** (API keys, webhooks, recent events) is a coming-soon placeholder, and nothing is issued or stored.

Full spec, checks and limits: [docs/SHOP.md](docs/SHOP.md).

### Other test-mode surfaces

| Surface | What works today | Honest label and limit |
| --- | --- | --- |
| **Kivo Dollar Card** | Get a test card after a simulated One ID check, top up from Kivo, $150/day cap, freeze in one tap, pay sample subscriptions (DSTV, GOtv, Netflix, Showmax, YouTube, Spotify, Apple Music) | **Test card · simulated**; no issuer or card network partner; zero Fiber calls; real issuing is coming soon |
| **Savings** | Personal and Family pots, Save / Withdraw, Simulate 30 days, a family payout plan (amount, day 1–28, time) and Release payout now (test) | **Test yield · simulated**, about 1.2% a year lately and not a promise; payouts auto-release only while Kivo is open |
| **Cash out** | Roadmap sheet with 12 countries, planned rails and currency medallions | **Demo mode**; nothing leaves the balance; needs a licensed payout partner and an ID check |
| **Add money** | In live mode, a one-time Fiber invoice on the recipient node (15-minute expiry) with QR and auto-credit when the node reports `Paid`; in the hosted demo, Add Test Dollars | Receive on Fiber works only in live mode; the hosted demo shows a Demo mode banner |
| **CKB tab** | Read-only view of the owner node's channel in testnet CKB (your side, other side, in channel, state), the node's funding address and a link to the Nervos faucet | Testnet only; the browser does not open, close or rebalance channels |
| **Kivo Codes & corridor** | Scan, paste, upload or share a Kivo Code; send to saved contacts with a quote in USD/GBP/EUR/SGD and NGN/KES/IDR, passkey confirmation and a dual-currency receipt | Reference rates are display only; the send settles in Test Dollars over Fiber; the payout rail is labelled coming soon |

## Screens

Captures come from the production build and the live local two-node Fiber testnet run. The hosted demo shows the same screens with Interactive Sandbox badges. Click any image for full size.

| [![Back up on day one: numbered 12-word recovery phrase with Copy phrase, Download backup and Copy backup code instead](docs/media/recovery-onboarding.webp)](docs/media/recovery-onboarding.webp) **Back up on day one.** After Create with my passkey: the numbered 12-word BIP39 recovery phrase, Copy phrase, Download backup, Copy backup code instead. | [![Home in Live Fiber Testnet with balance, active allowance, Wallet Rules and recent activity including a refused spend](docs/media/home-live.webp)](docs/media/home-live.webp) **Home in Live Fiber Testnet.** Balance, active allowance with $28.50 left of $30 this week, Wallet Rules, and recent activity with a settled payment next to a REFUSED $12.00 that moved no funds. |
| --- | --- |
| [![Keys page with a key capped at $10 per tap refusing a $12 test spend: Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.](docs/media/keys-refused.webp)](docs/media/keys-refused.webp) **Blocked before a cent moves.** Sam's key at $10 max per tap refuses the $12.00 test spend with the exact rule; Spend $1.50 beside it passes and opens a receipt. | [![Live Fiber receipt: Payment settled -$1.50, 205 ms settlement, $0.00 measured routing fee, payment hash 0xb3ff...8eea3e](docs/media/receipt-live.webp)](docs/media/receipt-live.webp) **A real Fiber receipt.** $1.50 from Sam's key to Campus Cafe, settled in 205 ms, $0.00 measured routing fee, payment hash 0xb3ff...8eea3e returned by the node. |
| [![Cross-border receipt: $30.00 sent, Ada receives N48,000 at Kivo's reference rate, USD to NGN, payout details on file](docs/media/corridor-receipt.webp)](docs/media/corridor-receipt.webp) **Cross-border receipt.** $30.00 to Ada in Lagos shows about ₦48,000 at Kivo's reference rate (USD → NGN) with payout details on file. Captured in the hosted Interactive Sandbox. | [![Restore preview: backup unlocked for Amara, same address, $25.00 balance, 1 key, 1 receipt, Create my passkey and restore wallet](docs/media/restore-preview.webp)](docs/media/restore-preview.webp) **Lose your phone, keep your wallet.** /restore unlocks the encrypted backup in the browser and previews the wallet (same address, balance, keys, receipts) before creating a new passkey for this device. |
| [![Sam's wallet: scoped dependent view with $30.00 left this week, $10.00 max per tap, allowlist on, Scan to pay, Overseen by Amara](docs/media/dependent-home.webp)](docs/media/dependent-home.webp) **Sam's wallet.** The scoped dependent view: $30.00 left this week, $10.00 max per tap, ends Jan 1, 2027, allowlist on, Scan to pay locked to Sam's key, overseen by Amara, no owner balance. | [![Kivo Shop Today tab for Blos shop: taken today $0.00, fees $0.00, shop balance with Withdraw to Kivo, 1 of 4 set up checklist](docs/media/shop-today.webp)](docs/media/shop-today.webp) **Kivo Shop (test).** Blos shop's Today tab: taken today, fees $0.00 on the test shop, shop balance with Withdraw to Kivo, and the Shop opened · Phone paired · Stall open · First payment checklist. |
| [![Pair Sam's phone: one-time code 5 9 T S X S with a 09:59 countdown and QR, limits of $20 per sale and $25 per day, take payments only](docs/media/shop-terminal.webp)](docs/media/shop-terminal.webp) **Pair a staff phone.** A one-time code with a 09:59 countdown and a QR make Sam's profile a till for Blos shop with limits of $20.00 per sale and $25.00 per day, and nothing else. | [![Receive on Fiber: a live $10.00 Fiber Testnet invoice with QR and raw fibt invoice string](docs/media/receive-fiber.webp)](docs/media/receive-fiber.webp) **Receive on Fiber.** A live one-time $10.00 invoice on Kivo's recipient node with QR and the raw `fibt...` invoice string, credited automatically when the node reports Paid. |

## Check it yourself

The hosted API routes are live on production and need no key. The deployment answers in Interactive Sandbox mode; start the app beside local `fnn` nodes to get Live Fiber Testnet responses.

```bash
# 1. Which mode is this deployment in?
curl -s https://kivo-ashen.vercel.app/api/fiber/status

# 2. An allowed owner send (sandbox settles with a demo hash and measured latency)
curl -s -X POST https://kivo-ashen.vercel.app/api/fiber/pay \
  -H 'content-type: application/json' \
  -d '{"amountUsd":2,"payee":"Ada","ownerBalanceUsd":45}'

# 3. A $12 spend on a key capped at $10 per tap: HTTP 403, nothing dispatched
curl -s -i -X POST https://kivo-ashen.vercel.app/api/fiber/pay \
  -H 'content-type: application/json' \
  -d @- <<'JSON'
{"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam_seed","ownerBalanceUsd":45,
 "key":{"id":"key_sam_seed","kind":"allowance","label":"Sam (Uni Brother)","period":"weekly",
        "periodLimitUsd":30,"spentInPeriodUsd":1.5,"maxPerTapUsd":10,
        "expiresAt":"2026-12-31T23:59:59.000Z","frozen":false,
        "keyFingerprint":"kivo_key_9f2a7c41d","createdAt":"2026-12-15T00:00:00.000Z"},
 "rules":{"globalMaxPerTapUsd":50,"defaultWeeklyAllowanceUsd":30,"requirePasskeyAboveUsd":25,
          "panicFreezeAll":false,"restrictToAllowlist":true,
          "allowedPayees":["Campus Cafe","Mia's Bakery","Transit","Bookshop"]}}
JSON

# 4. A sandbox invoice
curl -s -X POST https://kivo-ashen.vercel.app/api/fiber/invoice \
  -H 'content-type: application/json' \
  -d '{"amountUsd":10,"description":"Kivo receive request"}'
```

Real responses captured from the hosted deployment (trimmed; `latencyMs` is measured per request):

```json
{"status":"settled","mode":"sandbox","paymentHash":"0x126d788479117e60fcccfa39c4cc14164f96be1affc83d94b2110b968950bf58","latencyMs":836,"routingFeeUsd":0}
```

```json
{"status":"refused","reason":"Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.","ruleTriggered":"KEY_TAP_LIMIT"}
```

Open **[the app](https://kivo-ashen.vercel.app)** to create a wallet, give a key rules and watch the gate decide. `python scripts/smoke-api.py` runs the full API matrix against a local server: owner send, over-balance refusal, allowance settle, over-cap refusal, allowlist refusal, frozen refusal, panic refusal, sandbox invoice and page loads.

## Run it locally

Requirements: Node.js 20 or newer, npm, and (optionally) two local Fiber `fnn` v0.10.1 testnet nodes for Live Fiber Testnet mode.

```bash
git clone https://github.com/kaelah971/kivo.git
cd kivo
npm install
cp .env.example .env.local   # optional: defaults target local fnn nodes on 8227 (owner) and 8237 (recipient)
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Next.js on http://localhost:3000 |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `python scripts/smoke-api.py` | API policy matrix against a running local server |
| `python scripts/rebalance_local_channel.py 240` | Restore owner-side channel liquidity with a reverse Fiber payment on the same channel |

Without local Fiber nodes the app runs in Interactive Sandbox. For Live Fiber Testnet, follow [docs/LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) on the same machine as the Kivo server: run Node 1 (`kivo-owner`) on RPC 8227 / P2P 8228 and Node 2 (`kivo-recipient`) on RPC 8237 / P2P 8238 against CKB testnet, join them with a funded testnet channel (public relays need 500 CKB or 10 cWBTC minimum funding; V2 channels reserve 100 CKB per side), fund from the [CKB testnet faucet](https://faucet.nervos.org) or cWBTC faucet, then set `.env.local` and restart. The browser or phone stays a client and never runs a node.

| Variable | Purpose |
| --- | --- |
| `FIBER_OWNER_RPC_URL` | Owner node JSON-RPC; default `http://127.0.0.1:8227`. Live mode activates when it answers `node_info` |
| `FIBER_RECIPIENT_RPC_URL` | Recipient / merchant node JSON-RPC; default `http://127.0.0.1:8237` |
| `FIBER_LIVE_UNITS_PER_USD` | Base units per Test Dollar in live invoices; default `100000000` (1 Test Dollar = 1 test CKB) |
| `FIBER_LIVE_CURRENCY` | Fiber invoice currency code; testnet uses `Fibt` |
| `FIBER_LIVE_UDT_TYPE_SCRIPT` | Optional JSON Script object for a UDT channel invoice (for example testnet cWBTC) |
| `FIBER_STATUS_TIMEOUT_MS` | Timeout for the `node_info` status probe; default `2000` |
| `FIBER_OWNER_CKB_ADDRESS` | Optional owner node testnet address (`ckt1...`) shown on the CKB tab for funding |

The live path follows the documented Fiber v0.10.1 JSON-RPC schema (`node_info`, `list_channels`, `new_invoice`, `send_payment`, `get_payment`, plus `get_invoice` for receive polling) and degrades to the labelled sandbox whenever a node is unreachable. In live mode the displayed Test Dollar balance is Kivo's demo ledger while settlement comes from the connected owner node's channel, so a payment settles only if the node can route it. The repo ships `scripts/smoke-api.py` and `scripts/rebalance_local_channel.py`; the screenshots in `shots/` come from the Playwright verification runs, including the 49-assertion recovery test, policy and household suites, shop and card flows, landing checks and production checks on the deployed build.

```text
kivo/
├── docs/                          # Recovery, live Fiber setup, shop, savings, card, corridor, CKB, landing, film, PRD
├── docs/media/                    # Screenshots used in this README (WebP)
├── demo/                          # 4:15 demo film, captions, poster, storyboard, voiceover
├── shots/                         # Full Playwright screenshot set from verification runs
├── scripts/
│   ├── smoke-api.py               # API policy matrix against a running server
│   └── rebalance_local_channel.py # Move channel liquidity back to the owner side
├── src/
│   ├── app/
│   │   ├── page.tsx · layout.tsx · globals.css · icon.svg
│   │   ├── keys/ · pay/ · activity/ · me/ · me/rules/ · recovery/ · restore/ · join/
│   │   ├── card/ · savings/ · shop/ · stall/ · faucet/ · ckb/
│   │   └── api/fiber/{status,invoice,pay,receive}/route.ts
│   ├── components/
│   │   ├── landing/{LandingPage,PhoneMocks}.tsx   # Locked `/` landing page in Kivo colors
│   │   ├── RecoveryBackup · RecoveryKit            # Backup gate, 12-word grid, copy / download actions
│   │   ├── MobileShell · BottomNav · PasskeyGate · BalanceCard · SendAgainRow
│   │   ├── KeyCard · KeyFormSheet · InviteSheet · DependentHome · DependentKeyView
│   │   └── DollarCardVisual · ReceiptModal · ModeBadge · CurrencySelector · TealCard · ui
│   ├── context/WalletContext.tsx                  # Ledger, keys, rules, recovery, passkeys, chips
│   └── lib/
│       ├── policy.ts                              # Pure Policy Layer shared by UI and API
│       ├── recovery.ts · bip39-wordlist.ts        # BIP39 phrase + AES-256-GCM backup
│       ├── currency.ts · webauthn.ts · format.ts · invite.ts · card.ts · savings.ts · shop.ts · address.ts
│       └── fiber/{types.ts, rpc.ts, sandbox.ts}   # fnn JSON-RPC client + labelled sandbox
├── .env.example
└── package.json
```

## Data & privacy

- **Local by default.** Real wallet data (name, display currency, rules, keys, receipts, contacts, recovery phrase, card, savings, shop) lives only in `localStorage` under `kivo.wallet.v3` on this device. The explicit demo wallet uses a separate key (`kivo.wallet.demo.v3`); onboarding a real wallet never initializes or loads demo data. Session unlock, session mode and the active household profile live in `sessionStorage` per tab, and **Lock Kivo** clears them.
- **Passkeys.** A registered passkey's credential ID lives in `localStorage` (`kivo.passkey.v2`, backup under `kivo.passkey.backup.v2`); private keys never leave the device or password manager. An optional backup passkey adds a second credential for the same browser.
- **Recovery.** The phrase lives inside the real wallet ledger so the owner can reveal it again on `/recovery`; the demo wallet never has one. Encrypted backups (`kivo-backup-<name>.kivo.txt` or `KIVO-BACKUP-1.` codes) contain only ciphertext plus a plaintext name/address hint, and are created and decrypted entirely in the browser with Web Crypto (PBKDF2-SHA256, 210,000 iterations, AES-256-GCM). Nothing is uploaded.
- **Shared links.** Invite links carry only the owner display name, the allowance key snapshot and the rules snapshot (caps, expiry, allowlist). Stall links carry only the shop name, tagline and menu. Neither carries a balance, other keys, receipts, pairing codes, wallet addresses or passkey data.
- **Test surfaces.** Card, Savings and Shop records live in the same local ledger with `mode: 'test'` and never call Fiber APIs; card test details (last 4, expiry, test CVV, holder name) are fake and hold no real card network data. Each wallet and shop stores a generated Fiber-style test `address` (`0x02...` / `0x03...` + 64 hex) as an identity placeholder, not a node public key and not a spendable key.
- **Node keys are separate.** In live mode the two testnet `fnn` nodes hold the channel's CKB keys in their own folders on the dev machine, outside this repo and outside the browser. The Kivo recovery phrase and encrypted backup restore the wallet ledger only; they do not back up or move the node's channel funds.
- **No servers.** No accounts, no analytics and no backend database. Seed history exists only in the explicit demo wallet and is generated client-side.

## Limits and principles

- **The hosted demo is Interactive Sandbox.** `kivo-ashen.vercel.app` has no Fiber node connected: the Policy Layer still runs, dispatch is simulated and returns a demo hash. Every receipt, badge and screen says which mode it is, and a failed live payment returns HTTP 502 instead of quietly settling in sandbox.
- **Live Fiber runs on two real testnet nodes on the dev machine only.** `kivo-owner` and `kivo-recipient` are `fnn` v0.10.1 nodes on CKB testnet, and they hold the channel keys. The phone or browser is the Kivo client (passkey plus local wallet ledger), not a node; it reaches Fiber only through Kivo's API. `/api/fiber/pay` re-runs the Policy Layer on a snapshot sent by the client so refusals are enforced server-side in this build. Production needs a hosted node and LSP, authenticated sessions, server-side per-owner policy storage and client-side signing (`fiber-js` WASM with CKB `secp256r1` lock scripts and verifiable policy cells or receipts).
- **No real money and no token.** Test Dollars are demo units on testnet, with 1 Test Dollar = 1 test CKB in live mode, and have no real value. Kivo has no token and no incentive model, and does not rely on float or yield income from customer balances.
- **Rules are app-enforced, not on-chain.** The Fiber channel bounds total locked exposure; the Policy Layer enforces weekly and daily caps, per-tap limits, expiry, freeze and allowlist before every dispatch. Refusals are logged with the rule triggered and move $0.00. Automatic period rollover belongs in the production policy service.
- **Test-mode surfaces never touch Fiber.** Kivo Shop, Savings and the Dollar Card are simulated Test Dollar ledgers with zero `/api/fiber/pay` calls, and there is no merchant acquiring partner, card issuer or real yield yet. Cash out and the Developers API page are placeholders. Real acquiring, per-shop Fiber receiving, card issuing and cross-device terminal pairing are coming soon.
- **Cross-border is a quote plus Test Dollar settlement.** Rates are fixed Kivo reference rates for display; there is no FX execution, on-ramp, off-ramp or local payout, and the ~6% / 1–3 days remittance comparison is an illustrative estimate, not a live quote. Saved bank or mobile money details stay on the contact and only a masked last-4 snapshot appears on receipts; no bank or mobile money transfer is dispatched.
- **Recovery is real but local.** Phrase and backup file are both required; backups are snapshots; the phrase is kept in this device's local ledger for re-view; restoring replaces the wallet in that browser and old passkeys are not revoked remotely. Social guardian recovery and on-chain recovery contracts are roadmap.
- **Household sync is partial.** Profiles on the same browser share one ledger and sync across tabs; a device booted from an invite link holds a standalone snapshot of caps, expiry, allowlist and freeze state. Remote freeze, revocation and cross-device ledger sync are not built.
- **Fiber wallet addresses are placeholders.** Each wallet and shop gets a generated 66-hex Fiber-style test address with QR and copy (not a node public key, not a spendable channel and not a static deposit address); real per-user Fiber nodes and spendable channels are coming soon.
- **Not a bank.** Kivo is a hackathon prototype: no real card issuing, cash out, custody of real funds or regulated money transmission. Testnet only.

**Roadmap.** Next 3 months: a hosted Fiber node and LSP with managed liquidity; server-side policy state with authenticated sessions; encrypted cross-device household sync with live freeze and revocation; cross-device shop terminal pairing and real shop settlement through Fiber invoices; a licensed on-ramp partner; a pilot with 100 families in the US and UK to Nigeria. 3 to 9 months: UDT stablecoin channels on Fiber (testnet cWBTC first); non-custodial client-side signing with `fiber-js` WASM and CKB `secp256r1` lock scripts; verifiable policy cells or receipts on CKB; per-user Fiber nodes with reusable addresses; card issuing through a licensed partner; developer API with keys and webhooks. 9 to 18 months: corridor expansion to Kenya and Indonesia; local payout and FX partners; Kivo Plus (scheduled weekly top-ups, monthly spending digest, multi-device recovery); a server-side scheduler for family payouts.

## Docs

| Doc | What it covers |
| --- | --- |
| [DEMO_VIDEO.md](docs/DEMO_VIDEO.md) | Film story, full script with timecodes, honesty notes, production notes |
| [RECOVERY.md](docs/RECOVERY.md) | 12-word phrase, encrypted backup format, restore flow, honest limits |
| [LIVE_FIBER_DEMO.md](docs/LIVE_FIBER_DEMO.md) | Two-node `fnn` topology, funding, restart commands, live evidence |
| [SHOP.md](docs/SHOP.md) | Kivo Shop, terminals, stall, limits and the test-shop model |
| [SAVINGS.md](docs/SAVINGS.md) | Personal and Family pots, test yield and family payout plan |
| [DOLLAR_CARD.md](docs/DOLLAR_CARD.md) | Test card, subscriptions, limits and the simulated ledger |
| [CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md) | Two-currency quote, dual-currency receipt and request flow |
| [RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md) | Receive on Fiber with one-time invoices, Cash out roadmap sheet |
| [CKB.md](docs/CKB.md) · [WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md) | CKB channel view; Fiber-style addresses and shop balance |
| [LANDING_PAGE.md](docs/LANDING_PAGE.md) | Landing page mapping, CTA wiring and verification |
| [PROJECT_IDEA.md](docs/PROJECT_IDEA.md) · [PRD_AND_TRD.md](docs/PRD_AND_TRD.md) · [POSITIONING.md](docs/POSITIONING.md) | Product thesis, requirements and positioning |

## Credits

Built for the **CKBoost Show Me the Use Case: Fiber Network Product Hackathon** (December 2026). Built with [Next.js 15](https://nextjs.org), [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), WebAuthn, Web Crypto, [Fiber `fnn` v0.10.1](https://www.fiber.world) JSON-RPC, Nervos CKB testnet and [Vercel](https://vercel.com). Remittance cost benchmarks come from the World Bank Remittance Prices Worldwide (Q3 2025); the remittance flow estimate comes from IFAD and the World Bank (2025). Demo film narration: ElevenLabs voice Sarah; original music synthesized for the film.

**Live app:** [kivo-ashen.vercel.app](https://kivo-ashen.vercel.app) · **Film:** [demo/kivo-demo.mp4](demo/kivo-demo.mp4) (4:15) · **Source:** [github.com/kaelah971/kivo](https://github.com/kaelah971/kivo)
