# Live Fiber Testnet demo, local setup notes

Kivo's hosted Vercel demo runs in **Interactive Sandbox** mode. This document records the **local two-node Fiber Testnet setup** used to verify **Live Fiber Testnet** mode end-to-end (receipts with real payment hashes, measured latency, and a funded channel on Nervos CKB Testnet).

> Everything here is **Testnet** only. "Test Dollars" are demo USD units; in this live configuration **1 Test Dollar maps to 1 CKB base unit** (`FIBER_LIVE_UNITS_PER_USD=100000000`). No real money is involved.

## Topology

| Role | Node name | RPC | P2P | Testnet address (secp256k1) |
|---|---|---|---|---|
| Owner (payer) | `kivo-owner` | `http://127.0.0.1:8227` | `/ip4/0.0.0.0/tcp/8228` | `ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsq2whsr57dh294mjcsnz46mydzj6936q6rc9z9378` |
| Recipient (payee) | `kivo-recipient` | `http://127.0.0.1:8237` | `/ip4/127.0.0.1/tcp/8238` | `ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqtatw95kssefucs7p27wlshku5qf7gq73s2uqus5` |

- Node software: **Fiber `fnn` v0.10.1** (Windows x86_64 release).
- Node public keys: owner `0261629850f02820bb19dabc09ae85f93ac169a83325555fc05442cfff11fa3fce`, recipient `022c1cd1333b60fb2397540b98bdb21c28b120f654f9976025e0c9021661b2ed52`.
- Channel: `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b`, outpoint `0x13f021518af36a59e5f2a8fac8994b6b48bc1a66c286e41eb71d47c09a12111100000000`, state `ChannelReady`, capacity **500 CKB** (V2 reserve 100 CKB deducted from opener spendable side).
- Funding: owner address claimed **100,000 test CKB** from `https://faucet.nervos.org`; recipient address received **20,000 test CKB** via an on-chain testnet transfer from the owner key.
- Balances after the initial four live Kivo payments ($1.00 owner send + $1.50 × 3 allowance spends): owner local **396 CKB**, recipient local **4 CKB**. After the later feature + onboarding/household + card + savings + shop + address + terminal-pairing, Add money (receive on Fiber), saved contacts + cross-border corridor and demo-verification runs the channel reads **owner local 69.65 CKB / remote 330.35 CKB**, still plenty of room for demo spends.

Private key files live outside this repository, in `C:\dev\kivo-fiber\node1\ckb\key` and `C:\dev\kivo-fiber\node2\ckb\key`, never commit them.

## Files outside the repo (local machine)

```text
C:\dev\kivo-fiber\
├── tools\            # fnn.exe, fnn-cli.exe, ckb-cli, transfer helper, setup scripts
├── node1\            # owner: fnn.exe, fnn-cli.exe, config.yml, ckb\key, fiber\ store
└── node2\            # recipient: same layout, RPC 8237 / P2P 8238
```

Node configs are copies of the release's `config/testnet/config.yml` with only these edits:

- **node1:** `announced_node_name: "kivo-owner"` (RPC `127.0.0.1:8227`, P2P `0.0.0.0:8228` unchanged).
- **node2:** `listening_addr: "/ip4/127.0.0.1/tcp/8238"`, `rpc.listening_addr: "127.0.0.1:8237"`, `announced_node_name: "kivo-recipient"`.

## Starting the demo from cold

1. **Start both nodes** (two terminals):

```powershell
# Terminal 1, owner
cd C:\dev\kivo-fiber\node1
$env:FIBER_SECRET_KEY_PASSWORD='kivo-demo-pass'; $env:RUST_LOG='info'
.\fnn.exe -c config.yml -d .

# Terminal 2, recipient
cd C:\dev\kivo-fiber\node2
$env:FIBER_SECRET_KEY_PASSWORD='kivo-demo-pass'; $env:RUST_LOG='info'
.\fnn.exe -c config.yml -d .
```

2. **Check both RPCs answer** `node_info` (ports 8227 and 8237). The channel reconnects automatically (peers reconnect; both nodes still know each other via channel); if it does not, connect and reopen using `C:\dev\kivo-fiber\tools\setup_channel.py`.

3. **`.env.local`** in `C:\dev\kivo` (gitignored):

```bash
FIBER_OWNER_RPC_URL=http://127.0.0.1:8227
FIBER_RECIPIENT_RPC_URL=http://127.0.0.1:8237
FIBER_LIVE_UNITS_PER_USD=100000000
FIBER_LIVE_CURRENCY=Fibt
```

4. **Start Kivo** (`npm run build && npm start`, or `npm run dev`). Open http://localhost:3000. The header badge shows **Live Fiber Testnet**; **Me → Fiber Network** shows both nodes reachable with 1/1 channels ready.

5. Use the **Keys** tab → `Spend $1.50` → real Fiber payment settles; the receipt shows **Live Fiber Testnet**, measured latency (~200 ms), measured routing fee and the node's payment hash.

## Verification evidence (local live run)

- `GET /api/fiber/status` → `"mode": "live"`, owner `kivo-owner` v0.10.1 / recipient `kivo-recipient` v0.10.1, `channelCount: 1`, `readyChannels: 1`.
- Owner send $1.00 → `{"status":"settled","mode":"live","paymentHash":"0x7fd9a84870ba8ebee6419fca345ae37aa506fc8af41e611bcf8e8dbbd9d5eeee","latencyMs":226,"routingFeeUsd":0}`.
- Allowance spend $1.50 (Sam → Campus Cafe) → `{"status":"settled","mode":"live","paymentHash":"0x48e56b718226c18d0f190f1608c062e39bb4b271ec5858942f469a4af93d0483","latencyMs":203,"routingFeeUsd":0}`.
- Browser E2E (Playwright, `shots/live-01-home.png` … `live-06-me.png`): live badge on Home → `Spend $1.50` → receipt shows **Live Fiber Testnet**, 205 ms, hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e` → `Try $12.00` refused by Policy Layer with no payment → live Fiber invoice generated for the Receive QR (`fibt1…`, 368 chars) → Me shows both nodes reachable.
- Channel balances on CKB Testnet moved from `local 400 / remote 0` to `local 396 / remote 4` CKB after the first four live payments.
- **Feature verification run (same live channel):** scanned `Campus Cafe · $1.50` from Sam's key (`0xf46ebace53f9223b68c6153e…` settled live), scanned `Sneaker Store · $12.00` (refused by Policy Layer, nothing sent), pasted `Mia's Bakery · $3.50` (settled live), uploaded a QR image for `Bookshop · $2.25` paid from Wallet (settled live), and a `$26.00` Wallet scan confirmed with a real WebAuthn passkey assertion (settled live). After the run the channel read **local 362.75 CKB / remote 37.25 CKB**.
- **Onboarding + household verification run (same live channel, Playwright + virtual WebAuthn authenticator):** fresh onboarding created "Amara" (NGN) with a real passkey and a **$0.00 wallet with zero keys** (demo storage untouched) → faucet +$25 → created `Sam (Uni Brother)` ($30/week, $10/tap) → opened Sam’s wallet → scanned `Campus Cafe · $1.50` **settled live from Sam’s key** (hash `0x9b2d2abd2a485bf9919970b8…`) → scanned `Sneaker Store · $12.00` refused by max/tap → invited via `/join?i=…` QR/link → second tab opened Sam’s wallet on the shared ledger and paid `Campus Cafe · $1.50` live, syncing the owner tab balance to `$22.00` via `storage` events → fresh browser context accepted the invite and ran dependent onboarding with a passkey into a standalone scoped wallet, which also paid `Campus Cafe · $1.50` live ($30.00 → $28.50 left). A browser with a different wallet (Bola) safely refused the invite. Final channel balances after the household verification runs: **owner local 338.75 CKB / remote 61.25 CKB**.
- **Dollar Card + subscriptions verification run (Playwright, live-mode local app):** issued the test Dollar Card via simulated one-tap ID check, topped up $25 from Kivo balance (faucet +$25), paid `DSTV Compact · $24.99` with the test card, confirmed low-balance and frozen-card refusals were logged with $0.00 moved, verified the daily limit in demo mode ($114.97 settled today → next $44.99 refused over $150/day), and confirmed **zero `/api/fiber/pay` requests** during card operations. Card receipts are labelled **Test card · simulated**, not Fiber. Channel balances after the card verification run: **owner local 334.25 CKB / remote 65.75 CKB**.
- **Savings verification run (Playwright, live-mode local app + demo):** saved/withdrew Personal savings, simulated 30 days of test yield, set a Family payout plan ($20 on the 25th at 9:00 AM), released payouts with the test control and verified auto-release when due after reload in demo mode; Activity summary excluded internal savings moves; **zero `/api/fiber/pay` requests** were made by savings operations. After the savings household regression run the live channel balances read **owner local 329.75 CKB / remote 70.25 CKB**.
- **Kivo Shop + terminal pairing verification run (Playwright, live-mode local app + demo):** opened `Blos shop` (default $25/$100 shop limits, own Fiber address + shop balance), took till sales into the shop balance ($100; main Kivo balance $0), refused $30 (per-sale), $15 (daily cap) and $5 (paused), edited limits to $40/$150, completed the **stall onboarding** (Open your first stall → Open a stall) and added two products + public `/stall` page → Kivo Pay sheet, created Sam's allowance key, **paired a phone** via Terminals (one-time 6-char code + QR, limits $20/$25; pending pairing → Sam entered code on Me → Shop terminal → `/shop` guard), verified terminal refusals ($25 over per-sale, $15 over daily cap) and accepted $15 + $10 → shop balance $125, removed the terminal in one tap (Sam lost card/till), withdrew **$50 + full $75 = $125 from shop balance to main Kivo balance**, and verified Activity net +$125.00 with 7 settled sales + 2 withdrawals labelled SHOP (withdrawals not double-counted). Zero `/api/fiber/pay` calls. Final household regression run after the saved-contacts + corridor tests brings the live channel to **owner local 69.65 CKB / remote 330.35 CKB**.

- **Add money (receive on Fiber) + Cash out verification run (Playwright, live-mode local app):** Home → **Add money** showed the Live Fiber Testnet banner, the teal address card (Copy copied the full wallet address) and **Receive on Fiber**; requested a **$0.50** invoice → `fibt500000001peq…` (50,000,000 base units = 0.5 CKB), real payment hash, QR, **Copy invoice**, “Expires in 15:00”, waiting state. Paid the invoice from the owner Fiber node (`send_payment` returned the same payment hash); the sheet polled `get_invoice` (`Open` → `Paid`) and credited **+$0.50** automatically (tx `receive`, settled, `mode: 'live'`, real payment hash; Activity labelled **Live**, receipt “Received on Fiber” with “Paid on Fiber Testnet · confirmed by node” and no measured-fee claim). The channel moved **0.5 CKB** in the passing run: **owner local 315.65 → 315.15 CKB / remote 84.35 → 84.85 CKB**. **Cash out** sheet showed the **Demo mode** banner at the top, Kivo dollars balance, **Where to?** with 12 roadmap countries, search filtering and the Nigeria roadmap detail (licensed payout partner + ID check needed), **no transaction logged, $0.00 moved**. Zero `/api/fiber/pay` calls. Regressions (address, shop, dollar card, savings, onboarding-household 17 steps, which moved 4.5 CKB) all passed, leaving the channel at **owner local 310.65 CKB / remote 89.35 CKB** at that point.

- **Saved contacts + cross-border corridor verification run (Playwright, live-mode local app, fresh $100 real wallet):** confirmed a fresh real wallet starts with **zero saved contacts** (Home “Send again” → “Add a saved contact to send again”; Send → “No saved contacts yet”). Saved **Ada** via the Add contact form (Bank account · GTBank · 0123456789 · NGN · Lagos, Nigeria; validation alerts for empty name / missing account), then **Budi** (Mobile money · GoPay · 0812 3456 7890 · IDR · Jakarta, Indonesia); contacts appeared tagged `Ada · Lagos (NGN)` / `Budi · Jakarta (IDR)` with **Payout details on file** (`Bank account · GTBank · •••• 6789`); **Manage** listed both masked (full numbers never shown) and deleted Budi. Select **Ada**, `$25` → **≈ ₦40,000** with `1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet` and the fee/speed strip (`Fiber Network $0.00 fee · instant` vs `Traditional remittance ~6% · 1–3 days`, `Would lose ≈ $1.50 … ≈ ₦37,600 instead of ≈ ₦40,000`, labelled not a live quote). Corridor chips flipped the quote live: `UK → Kenya` → `£25 ≈ KSh4,099`; `SG → Indonesia` → `S$25 ≈ Rp302,292`. Sending **$30 → ≈ ₦48,000** triggered the passkey sheet (“Confirm $30.00 to Ada” / “Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.”) → virtual passkey → **live Fiber settlement** (measured 343 ms, routing fee `$0.00 (measured)`, real payment hash) → receipt with corridor band `USD → NGN` + **Payout details** `Bank account · GTBank · •••• 6789` (“payout rail coming soon”); tx stored `corridor {USD→NGN, 30, 48000}` + masked `payout {bank, GTBank, 6789}` (full account number never on the tx or receipt); balance $100 → $70; **channel moved 30 CKB**. The corridor + payout details reopened from Activity after reload. **Receive** request **₦16,000 NGN for “Textbooks”** → `≈ $10.00 Test Dollars`, link `/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000` → sender sheet “Sam requested ₦16,000 for “Textbooks”” → **Pay $10.00 from Wallet** → live Fiber → corridor receipt `$10.00 → ₦16,000`; balance $70 → $60, **channel moved 10 CKB**. **Demo wallet** (`Try the demo`) showed the 4 seeded demo contacts (never written to the real wallet). In the passing run the channel moved **40 CKB**: **owner local 205.65 → 165.65 CKB / remote 194.35 → 234.35 CKB**; after the regression suites (money 0.5 CKB + household 4.5 CKB) it reads **owner local 69.65 CKB / remote 330.35 CKB**.
- **Light playful UI redesign verification run (Playwright, ui-test.mjs + all regressions + prod checks):** Home rebuilt in the light playful style: sticker avatar + "Hi, Amara", big balance with split decimals + tick dial, four action pills (Add money / Send / Receive / Cash out), orange dotted Savings card with floating piggy + real **Slide to save $5** control, lime Active allowances card + Wallet Rules pill, yellow Kivo Dollar Card tile + sky Kivo Shop tile, Send again and This week. Sticker picker: chose 🦊 → shown on Home → persisted in ledger across reload. Slide-to-save: dragged the coin → "Moved to savings" receipt → Personal savings +$5.00, balance $25.00 → $20.00 (zero /api/fiber/pay calls). Zero em dashes across 11 rendered pages. Regressions re-run: address, money, corridor (live 40 CKB), shop, dollar-card, savings, onboarding-household (live 4.5 CKB) all passed; prod checks (money, corridor, onboarding, shop, savings, card) passed on the new deploy. Channel after these runs: **owner local 69.65 CKB / remote 330.35 CKB**.
- **CKB & Fiber channel verification run (Playwright, local live-mode app + prod sandbox):** Home hero **Fiber Channel** → `/ckb`. Status API `channel` matched `fnn list_channels`; the gold card showed **115.65 CKB** your side, **284.35 CKB** other side, **400.00 CKB** in channel, `ChannelReady`, “1 Test Dollar = 1 test CKB”; “What CKB is used for” (Settlement / Channel liquidity / Fees); **Fund with CKB** showed the owner node `ckt1…` L1 address, QR, Copy (copied the full address) and the official Nervos testnet faucet link; Me → **CKB & Fiber channel** row showed the same numbers. A live **$1.00** send moved exactly **1 CKB** across the channel (115.65 → 114.65 your side, 284.35 → 285.35 other side) and `/ckb` reflected it; the live receipt banner said “settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB)”. Regressions after the change (ui-test incl. `/ckb` em-dash check, money 0.5 CKB, corridor 40 CKB, onboarding-household 4.5 CKB) all passed → channel **owner local 69.65 CKB / remote 330.35 CKB**. Prod `prod-ckb-check.mjs`: hosted `/ckb` shows the sandbox explanation with no fake balance or `ckt1` address; status omits `channel` / `ownerCkbAddress`.
- **Wallet address verification (Playwright):** fresh signup generated a Fiber-style test address (`0x02…` + 64 hex) with `createdAt`; Me teal "You" card showed name, Member since, Fiber Testnet chip, short `0x….…....`, QR, Copy (full address) and Payments/Keys/Moved stats; Receive showed address + QR + Copy; invited standalone dependent and demo wallet each got distinct addresses; shop got its own separate address. All zero `/api/fiber/pay` calls.

- **Landing page verification run + channel rebalance (18 Dec 2026):** the locked `/` was replaced by the full-width Ren-style landing page in Kivo brand colors (`docs/LANDING_PAGE.md`), and `landing-test.mjs` passed 50 assertions locally (0 console errors) plus all ten live-mode regressions (onboarding-household, ui, fix-ui, address, money, corridor, ckb, dollar-card, savings, shop) and nine prod checks. Before those runs the owner side of the channel had fallen to **69.15 CKB / remote 330.85 CKB**, so `scripts/rebalance_local_channel.py 240` paid a 240 CKB invoice from the recipient node to the owner node on the same channel (payment hash `0x5d38f04fa696dfc69323f795f8c529c73cc93c0fb673da93f542480e6d1aa090`, status `Success`) → **owner local 309.15 CKB / remote 90.85 CKB**. The live regression runs then moved 46 CKB in ordinary owner → recipient payments ($40 corridor + $4.5 household + $1 CKB page + $0.5 receive-invoice payment), leaving the channel at **owner local 263.15 CKB / remote 136.85 CKB**. The hosted Vercel deploy (`kivo-78meuq3eq-kaelah-s-projects.vercel.app`, aliased to https://kivo-ashen.vercel.app) passed `prod-landing-check.mjs` and the other eight prod checks in Interactive Sandbox mode.

## Limits / notes for the demo video

- The hosted Vercel demo (https://kivo-ashen.vercel.app) cannot reach local nodes and stays in **Interactive Sandbox** mode. Live mode is the same app running locally with the two `fnn` nodes above.
- The owner's side of the channel is **263.15 CKB** after the 18 Dec landing verification runs (recipient side 136.85 CKB, same 400 CKB channel); that is far more than the $1.50–$12 demo spends (Test Dollars are cents-scale in CKB terms under the 1:1 unit mapping). If it ever runs low, `python scripts/rebalance_local_channel.py 150` moves testnet CKB back from the recipient node on the same channel.
- Amounts sent over the live channel are CKB (native testnet); currency code is `Fibt`. The sandbox/test receipts are labelled; live receipts show the real `payment_hash` returned by `payment.get_payment`.
- Pudge faucet limits claims to one per IP per 24h (100,000 CKB max per claim option); the recipient was funded by a normal testnet transfer from the owner key instead of a second claim.
