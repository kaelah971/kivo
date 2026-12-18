# Kivo, Give out a key, not your wallet

A passkey-secured **Fiber Network allowance wallet** for cross-border families and everyday spending.  
Set your own Wallet Rules, issue capped & freezeable keys to family members (or an AI agent), and watch the Policy Layer allow, refuse, or freeze every payment before it ever reaches Fiber.

Built for the CKBoost *Show Me the Use Case: Fiber Network Product Hackathon*.

- **Live demo:** https://kivo-ashen.vercel.app
- **Source:** https://github.com/kaelah971/kivo
- **Demo film (4:15):** [demo/kivo-demo.mp4](demo/kivo-demo.mp4) · story, full script and positioning: [docs/DEMO_VIDEO.md](docs/DEMO_VIDEO.md) · poster: [demo/kivo-demo-poster.png](demo/kivo-demo-poster.png) · storyboard: [demo/kivo-demo-storyboard.jpg](demo/kivo-demo-storyboard.jpg) · captions: [demo/kivo-demo.srt](demo/kivo-demo.srt) · voiceover track: [demo/kivo-demo-voiceover.mp3](demo/kivo-demo-voiceover.mp3)

### Demo film: problem → product → Fiber → proof

A 4:15 spec-ad-meets-walkthrough film with a calm American female narrator (Sarah), original music and six live chapters recorded in the real app on the local two-node Fiber testnet. **Hook (0:00):** “here’s my card” vs “call me if you need anything”, the gap, 1–3 days and ≈ 6% (illustrative), all or nothing. **Reveal (0:17):** This is Kivo, one wallet, many keys (Sam’s allowance, Claude the agent, the till phone). **Step 01 · Create + back up (0:34):** create a wallet with a passkey → **“Lose your phone, keep your wallet.”** gate with the 12-word recovery phrase → download the encrypted backup → Home. **Step 02 · Keys (1:04):** give Sam an allowance → Policy Layer passes $1.50 and Fiber settles it with a real hash → $12 blocked → freeze stops the key. **Step 03 · Family (1:37):** open Sam’s wallet / invite by link. **Step 04 · Pay across borders (1:46):** scan Campus Cafe → quote $30 → ≈ ₦48,000 → passkey confirm → live dual-currency receipt. **Step 05 · Kivo Shop (2:10):** for families with a business back home: open Blos shop, set $25/$100 limits, ring up a $12.50 sale, pair a staff phone with a one-time code + QR ($20/$25 limits), open a stall link, withdraw to Kivo. **Step 06 · Recovery (2:44):** a new phone on `/restore` enters the 12 words + backup file, previews the wallet and restores it at the same address with a new passkey. **Fiber is the key (3:05):** “Kivo is the rules. Fiber is the settlement.” with the live channel card and real receipt hash. **Carousel (3:30):** AI agents, Savings, test-mode Dollar Card, Kivo Shop. **Trust (3:44):** passkeys, and Roadmap / Interactive Sandbox / Test mode labelled plainly. **Close (4:02):** “Give out a key, not your wallet. Built on Fiber Network.” and kivo-ashen.vercel.app.

| | |
|---|---|
| **Stack** | Next.js 15 (App Router) · TypeScript strict · Tailwind CSS · lucide-react · qrcode.react · qr-scanner |
| **Auth** | Native WebAuthn passkeys (ES256 / Face ID / Touch ID / Windows Hello) + Backup passkey; explicit Demo Passkey demo mode |
| **Recovery** | Every new real wallet gets a **12-word BIP39 recovery phrase** + **AES-256-GCM encrypted backup file** (PBKDF2-SHA256 key from the phrase): confirm/backup gate after onboarding, Home banner until backed up, **Me → Recovery phrase** to reveal/copy/download, and **`/restore`** on a new device (phrase + backup file or backup code → preview → new passkey → wallet back at the same address). No servers; phrase + file both required |
| **Payments** | Local Fiber (`fnn`) JSON-RPC via `/api/fiber/*` with automatic, clearly-labelled **Interactive Sandbox** fallback |
| **Household** | Owner wallet + dependent wallets (same-browser profiles, invite links/QRs, standalone scoped wallets on other devices) |
| **Dollar Card** | **Kivo Dollar Card (test)** for subscriptions, top up from Kivo balance, up to $150/day, freeze in one tap, one simulated ID check; DSTV, Netflix, Spotify & more; **real card issuing coming soon** |
| **Savings** | **Personal + Family savings pots** with simulated test yield (~1.2% a year lately, not a promise), Save/Withdraw, and a **family payout plan**, how much, which day and what time moves to the Kivo wallet to use |
| **Shop** | **Kivo Shop (test)**, family-run shop with owner-set **per-sale + daily limits**, **Terminals: pair a phone** with a one-time **6-char code + QR** and its **own tighter limits** (take payments only; no settings/pairing/withdraw; remove in one tap), till keypad, stall onboarding + link & QR menu, **own shop balance + address**, withdraw shop balance to main Kivo balance, pause, **Developers (coming soon)** |
| **Addresses** | Every signup / wallet / shop gets its own **Fiber-style address** (`0x02…`/`0x03…` 66 hex, short like `0x9C71…525c`) with QR + Copy, shown on Me (“You” card), Pay → Receive and the Shop page |
| **State** | React Context + `localStorage` (`kivo.wallet.v3` real wallet, `kivo.wallet.demo.v3` demo) · `sessionStorage` (unlock session + active profile per tab) |
| **Design** | Full-width **Ren-style landing page on locked `/`** in Kivo brand colors (warm paper, ink, butter / orange / lime / sky / teal stickers) + light, playful warm-paper inside shell for the app, centered `max-w-[430px]` on desktop |

> **Honesty rule:** Test Dollars are demo USD units, not real money. Every receipt is labelled **Live Fiber Testnet** or **Interactive Sandbox**. Kivo never claims Fiber enforces weekly/per-tap caps itself: channel capacity bounds total locked exposure on CKB; Kivo's Policy Layer checks every rule before dispatching a payment.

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

1. Open the app → **Create my wallet** → enter your name, pick your display currency, confirm with your passkey (Face ID / Touch ID / Windows Hello) → a **fresh $0.00 wallet** with zero keys and no demo data. Or tap **Try the demo** to explore the clearly-labelled sample wallet instead, the two never mix.
2. **Home** → the light, playful owner home: sticker avatar (tap to pick a sticker), date + **Hi, {name}**, a big **Available balance** with smaller decimals and a playful tick dial, four action pills (**Add money · Send · Receive · Cash out**), an orange **Savings · test yield** card with a piggy sticker and a **Slide to save $5** coin you drag to move Test Dollars into Personal savings, a lime **Active allowances** card + **Wallet Rules** pill, a yellow **Kivo Dollar Card** tile (**Get card**) and a sky **Kivo Shop** tile (**Open a shop while family helps**), **Send again**, and **This week**. **Add money** opens your own Fiber address with QR + Copy (live mode: a real one-time Fiber receive invoice with auto-credit when paid; hosted demo: a **Demo mode** banner + Add Test Dollars). Switch display currency with the pill; **Scan to pay** opens the Pay scanner.
3. **Keys → Give an Allowance** → e.g. `Sam (Uni Brother)`, weekly cap `$30`, max/tap `$10`, end date → **Create key**. Then:
   - **Spend $1.50** → Policy Layer passes → receipt opens with measured latency, fee, payment hash and mode badge.
   - **Try $12.00** → refused instantly: *"Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap."* No payment dispatched.
   - Flip **Freeze key** → **Spend $1.50** → *"Blocked: Sam (Uni Brother)'s key is frozen."*
   - Custom tester: `Campus Cafe` (allowlisted) vs `Quick Mart` (blocked by allowlist), or any amount.
   - **Open Sam’s wallet** → switches to Sam’s own dependent wallet on this browser (allowance card, Scan to pay locked to Sam’s key, read-only My Key, scoped Activity, no owner balance). **Back to {owner}’s wallet** returns.
   - **Invite via link** → QR + `/join?i=…` invite. On this browser it opens the shared-ledger dependent wallet (new tab syncs live); on a device without a Kivo wallet it runs dependent onboarding into a standalone scoped allowance wallet.
4. **Pay → Scan** (default tab; dependent wallets get Scan only, locked to their own key) → **tap a demo Kivo Code**:
   - `Campus Cafe · $1.50` → Pay from Sam's key → Policy Layer passes → settled live/sandbox → receipt.
   - `Sneaker Store · $12.00` → Pay from Sam's key → **refused by the Policy Layer** before any payment (moves $0.00, logged as refused).
   - Also: **paste a Kivo link**, **upload a QR image**, or point a real camera at a QR, and tap **Show QR codes** to display the demo codes for scanning from another device.
5. **Pay → Receive** (owner wallet) → edit *Show as* + amount in **They pay in** (USD Test Dollars, or a local currency like **NGN**, e.g. `16000` → *“≈ $10.00 Test Dollars at the Kivo reference rate”*) + optional *What’s it for?* (`Textbooks`) → **Update Kivo Code** → QR + copyable link for your own Kivo Code (local requests add `cur=NGN&local=16000` to the link), with the raw live/sandbox Fiber invoice below. **Show my code instead** on the Scan tab jumps here.
6. **Pay → Send** (owner wallet) → **cross-border corridor**. Real wallets start with **no saved contacts**, tap **Add contact** to save your own recipient: name, **Bank account** or **Mobile money**, bank/provider (`GTBank`), account / mobile money number, destination currency, optional city & country (e.g. **Ada** · Bank account · GTBank · `0123456789` · NGN · Lagos, Nigeria) → the contact appears tagged `Ada · Lagos (NGN)` and the send shows **Payout details on file** (`Bank account · GTBank · •••• 6789`, with “payout rail is coming soon, settles in Test Dollars over Fiber”). **Manage** lists saved contacts with masked details, Edit and Delete; Home “Send again” lists them too. (The **demo wallet**, Try the demo, comes pre-seeded with Sam, Ada, Budi and Wanjiku for the tour.) Tap a **corridor chip** (`US → Nigeria`, `UK → Kenya`, `SG → Indonesia`, `EU → Nigeria`) to flip currencies live → **You send** `$25` → **They receive** `≈ ₦40,000` at the Kivo reference rate (`1 USD = ₦1,600 · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet`) → fee strip: **Fiber** `$0.00 fee · instant` vs **Traditional remittance** `~6% · 1–3 days`, “Would lose ≈ $1.50 … ≈ ₦37,600 instead of ≈ ₦40,000” (illustrative, not a live quote) → above the $25 threshold a **Confirm with passkey** sheet shows `Ada receives ≈ ₦48,000 ($30.00 Test Dollars)` → live Fiber send → **dual-currency receipt**: corridor band `USD → NGN`, `You send $30.00 → Ada receives ₦48,000`, **Payout details** `Bank account · GTBank · •••• 6789` (“payout rail coming soon”), measured latency, actual routing fee, payment hash, Live/Sandbox badge. Opening a local-currency request link shows “Sam requested ₦16,000 for “Textbooks” ≈ $10.00” → **Pay $10.00 from Wallet** → same dual-currency receipt.
7. **Me → Wallet Rules** (owner wallet) → change global per-tap ceiling, default weekly allowance, passkey threshold, payee allowlist, or hit **Panic Switch: Freeze All Keys**. Dependent profiles can’t open this page.
8. **Me → Backup passkey** (real owner wallets) → add a second passkey (security key / another phone / password manager); **Lock Kivo** then unlock with either credential.
9. **Faucet** (owner wallet) → one-tap **Test Dollars** top-up with a receipt; dependent profiles see an owner-only guard card instead.
10. **Activity** → monthly net summary, Money in / Money out, 7-day money-out bars, filters; dependent profiles see only receipts on their own allowance key.
11. **Dollar Card (test)** → Home’s **Kivo Dollar Card** card (or Me → Kivo Dollar Card) → **Get my card** → simulated **One ID check** → **Top up from Kivo** (e.g. faucet $25 → top up $25) → pick **DSTV Compact** (or Netflix/Spotify/Showmax/GOtv/YouTube/Apple Music) → **Pay with test card** → receipt labelled **Test card · simulated**. Tap **Freeze card** → next charge refused; **Unfreeze card** restores. The $150/day cap, low card balance and frozen checks all refuse before any simulated charge and log refused receipts. Real card issuing is shown as **coming soon**; card operations never touch Fiber.
12. **Savings** → Home’s **Savings · test yield** card (or Me → Savings) → **Personal | Family** pots with a teal savings card, “About 1.2% a year lately” pill and *“What it paid over the last 7 days. It changes, and isn’t a promise.”* → **Save** from Kivo balance, **Simulate 30 days** of test yield, **Withdraw** (Personal) back to Kivo balance. On **Family**, save from Kivo balance and open **Withdraw** to set the **Family payout plan**, how much each month, which day and what time it moves into the Kivo wallet to use (e.g. $20 on the 25th at 9:00 AM), then **Release payout now (test)** or let it auto-release when due while Kivo is open. Dependents see a read-only Family savings view. All yield is simulated test yield; background payouts while Kivo is closed are coming soon.
13. **Shop** → Home’s **Kivo Shop · Test shop** card (or Me → Kivo Shop) → **Open my shop** (e.g. *Blos shop*, default **$25 per sale / $100 per day**; gets its **own Fiber address + shop balance**) → **Today** shows **Taken today**, Payments, Average, Fees $0.00, teal **Shop balance** with **Withdraw to Kivo**, teal **Shop address on Fiber** with QR/copy, checklist (**Shop opened · Phone paired · Stall open · First payment**). **Charge** uses the keypad + optional note → receipt **Shop sale recorded** credited to the **shop balance** (test shop, not Fiber); over per-sale/daily/paused sales are refused and logged. **Withdraw to Kivo** moves the shop balance to your main Kivo balance (full by default, **Use full balance**, receipt **Shop balance withdrawn**). **Stall** starts with **Open your first stall** onboarding → **Open a stall** sheet → QR/link + menu products (e.g. Jollof rice $8.50) → public `/stall?s=…` menu with **Pay with Kivo**. **More** is a reference-style menu: **Products · Terminals · Developers (coming soon) · Back to my wallet**, then Settings (details, limits, status + pause) and This browser. **Terminals → Pair a phone**: pick a Family Allowance profile (e.g. Sam), phone name and **tighter limits** (e.g. $20/sale · $25/day) → one-time **6-character code + QR** (“Works once, for 09:59”, **New code**). On Sam’s profile → Me → **Shop terminal** → enter code → terminal till: can take payments/sales, **no More/settings/menu edits/withdraw**; over its tighter limits refused. Owner **Remove** in Terminals = instant revocation. Test shop in demo & live; cross-device phone pairing, real acquiring and developer webhooks are coming soon.
14. **Me → You card & Receive**: every signup (real wallet, demo, invited dependent) gets its own **Fiber-style address**, name, **Member since**, *Your address on Fiber* with `Fiber Testnet` chip, short `0x….…....`, **Copy** (full address) and **QR**, plus **Payments / Keys / Moved** stats; Passkey & lock sits below. **Pay → Receive** also shows the wallet address with QR + copy. Test address for this build; real per-user Fiber nodes/channels are coming soon.
15. **Add money & Cash out** → Home tiles under the balance card. **Add money**: mode banner on top (`Live Fiber Testnet` or `Demo mode`), “Send USD on Fiber to your address”, teal address card (your unique Fiber address, chip, short `0x…`, Copy, QR) and, in live mode, **Receive on Fiber**, enter an amount (e.g. `$0.50`) → **Create receive invoice** → real `fibt5…` invoice on Kivo’s recipient node with QR, **Copy invoice**, “Expires in mm:ss” (15 min) and “Waiting for payment on Fiber…”. When another Fiber wallet on testnet pays the invoice, the node reports `Paid` and your Kivo balance is credited automatically (**“Received on Fiber”**, real payment hash, Activity label **Live**). On the hosted demo the sheet shows **Demo mode** and **Add Test Dollars** instead. **Cash out**: Kova-style sheet with a **Demo mode** banner at the top, “From your Kivo dollars”, **Where to?** search + 12 roadmap countries (UK, Ghana, Kenya, Nigeria, South Africa, Indonesia, Canada, Europe, US, Australia, Hong Kong, China) with **Soon** chips → tap a country for the roadmap detail (licensed payout partner + one-time ID check needed; nothing is sent, no money moves). Card/bank/exchange top-ups and real cash out are coming soon.
16. **Demo mode** (only via **Try the demo**) → sample wallet with Sam’s seeded allowance and **Me → Reset demo data**; the same test Dollar Card, Savings and Shop flows work in demo storage; real wallets never show the reset control and dependents never see owner controls.

---

## Kivo Codes & Scan to pay

A **Kivo Code** is a self-describing payment request shared as a QR or link:

```
https://<host>/pay?to=Campus%20Cafe&amount=1.50&memo=Lunch
```

- **Scan (default Pay tab)**, live camera viewfinder via `getUserMedia` + `qr-scanner` (`facingMode: environment`, native `BarcodeDetector` with worker/WASM fallback). Fallbacks: paste a Kivo link, upload a QR image, tap a demo code, or show demo QR codes for scanning on another device. Unknown QRs show a clear message and never auto-pay; camera stops when you leave the tab or a sheet/receipt opens.
- **Scanned confirmation sheet**, shows payee, memo and amount, then **Pay from**: every allowance/agent key (defaults to the first active Family Allowance key) or Wallet. Key scans run the full Policy Layer (caps, allowlist for Family Allowances, expiry, freeze, balance), refused scans move $0.00 and still log a refused receipt. Wallet scans above the passkey threshold switch to the passkey-confirmation step.
- **Receive, "Show my code"**, edit the payee label (your name, or a shop name) and amount → QR encodes your Kivo Code link (copy/share) with the live/sandbox Fiber invoice string below. When a payer confirms a Kivo Code, Kivo creates a fresh Fiber invoice for that amount on the recipient node and settles over Fiber, live or Interactive Sandbox.
- **Safety**, codes carry only payee, amount and memo (never keys); links are strictly validated (`/pay` URLs or `kivo://pay`, positive amount, capped at $10,000); nothing pays without explicit confirmation.

---

## Onboarding & household wallets (family / contacts)

### New-user onboarding (real wallet, not the demo seed)

- The locked `/` route opens with a **full-width landing page** laid out screen by screen after [renpay.app](https://renpay.app/) in Kivo brand colors. Its hero offers **Create my wallet** (fresh browsers), **Open my wallet** (a passkey already exists), **Try the demo** (explicit secondary; sample data, no passkey) and **Open a shop**.
- **Create my wallet** → opens *What should people call you?* directly (`#onboard-name`) + display currency + **Create with my passkey** (WebAuthn) → stores a brand-new **fresh** wallet in `kivo.wallet.v3`: your name, your currency, `$0.00` balance, zero keys, zero receipts, plus a generated 12-word recovery phrase. It never loads the demo seed. **Back** returns to the landing.
- **Back up your wallet.** Right after creation a new wallet lands on the recovery screen: *“Lose your phone, keep your wallet.”*, the 12 numbered words, **Copy phrase**, **Download backup** (encrypted `.kivo.txt`), **Copy backup code instead**, **I’ve saved my recovery phrase** and **Do this later in Me**. Confirming (or skipping for this tab) opens Home; until the phrase is confirmed and a backup downloaded, Home shows a **Back up your wallet** nudge and Me shows **Recovery phrase · Not set / Backup pending**. Full details: [docs/RECOVERY.md](docs/RECOVERY.md).
- Demo data lives under its own key (`kivo.wallet.demo.v3`) and is only entered by tapping **Try the demo**. Demo wallets have no recovery phrase and never show the backup gate or banner. Onboarding a passkey never writes or opens demo storage.
- Returning owners see **Open my wallet** in the landing hero (and **Log in** in the header): passkey verification via `verifyAnyPasskey`, accepting the primary or backup credential. A legacy passkey with no wallet yet finishes onboarding first.
- **Lost your phone?** On the landing hero, footer, or the compact welcome gate choose **Restore a wallet with your recovery phrase** → `/restore`: enter the 12 words, load the encrypted backup file (or paste the `KIVO-BACKUP-1.` code), **Unlock my backup** → preview (name, same address, balance, keys, receipts) → **Create my passkey & restore wallet** → the wallet is back on this device with a new passkey.
- **Lock Kivo** clears the session. Locked routes other than `/` (for example `/me` straight after locking) keep the compact welcome gate with **Open my wallet** / **Create my wallet** / **Try the demo** / **Restore a wallet with a recovery phrase**; real wallets can only re-open with a passkey.

### Owner ↔ dependent model

| Piece | How it works |
|---|---|
| **Allowance key** | The owner creates a Family Allowance key (label like `Sam (Uni Brother)`, cap, per-tap limit, end date). It is the only thing a dependent can spend from. |
| **Open {name}’s wallet** | Key card action that switches the browser to that dependent’s household profile (`sessionStorage` active-profile per tab, shared ledger). Home becomes the dependent’s allowance hero; Pay is Scan-only locked to that key; `/keys` becomes read-only **My Key**; Activity is filtered to that key’s receipts; Me hides owner controls; `/faucet` and `/me/rules` show guard cards. **Back to {owner}’s wallet** returns to owner. |
| **Invite via link** | Builds `/join?i=<base64url>` plus a QR. The payload carries only `{ v, ownerName, key snapshot, rules snapshot, issuedAt }`, **never** balance, other keys, receipts, or passkey material. |
| **Invite on the same browser** | `/join` detects the matching local ledger (owner wallet on this browser) and offers **Open {name}’s wallet**, opens the dependent profile over the shared ledger. Tabs stay in sync through `storage` events, so a dependent spend updates the owner tab live. |
| **Invite on a new device** | `/join` shows the invited key summary and a dependent onboarding form (name + currency + passkey). Confirming runs **Create my passkey & join** → a **standalone scoped allowance wallet** (`standalone: true`) holding only that allowance key and its rules snapshot. It never shows an owner balance or a back-to-owner switch. |
| **Existing different wallet** | If the browser already has a Kivo wallet that does not contain the invited key, `/join` refuses to overwrite it and explains where to open the link instead. Re-opening an invite for the wallet already on the device goes straight to the passkey unlock. |
| **Owner oversight** | Only the owner profile can add/remove keys, freeze/unfreeze, edit Wallet Rules, change payees, top up Test Dollars, or use the owner Wallet on scan. Dependent profiles have no freeze switch, no invite action, no rules editor, no faucet, no backup-passkey controls and no owner balance card. |

### Honest limits of the household model

- **Same-browser profiles are a shared-device convenience, not separate authentication.** Profile switching is scoped per tab (`sessionStorage`) and anyone using that unlocked browser profile can switch back to the owner view. Passkey unlock protects the wallet when the session is locked; it is not a per-profile login.
- **No cross-device sync backend yet.** On a device booted from an invite link, the standalone wallet enforces its snapshot of caps, expiry, allowlist and freeze state locally on every spend (server-side Policy Layer + `/api/fiber/pay`). Freezing the key or editing rules from the owner’s device does **not** push to that standalone device, and its spending does not update the owner’s ledger. On the same browser the shared ledger keeps everything in sync instantly.
- **No recovery/revocation of an invite link** beyond the key’s own expiry, caps and allowlist snapshot.

---

## Recovery phrase & encrypted backup

**Lose your phone, keep your wallet.** Every new real Kivo wallet gets a **12-word BIP39 recovery phrase** and can export an **AES-256-GCM encrypted backup file** (`kivo-backup-<name>.kivo.txt`, or a `KIVO-BACKUP-1.…` backup code) locked under that phrase (PBKDF2-SHA256, 210,000 iterations, random salt). Both are needed to bring the wallet back on another device, and everything happens locally in the browser (Web Crypto, no servers).

- **Onboarding gate:** after **Create with my passkey**, the new wallet shows *“Lose your phone, keep your wallet.”* with the 12 numbered words, copy/download actions, **I’ve saved my recovery phrase** and **Do this later in Me**.
- **Me → Recovery phrase** (`/recovery`): masked words behind **Reveal recovery phrase**, copy phrase, download a fresh backup (latest balance, keys, receipts, contacts, savings, card, shop), copy a backup code, created / last-backup timestamps, and a 3-step “How recovery works”. Older wallets get **Create recovery phrase**.
- **Restore** (`/restore`, public while locked): live 12-word counter with wordlist + checksum validation, backup file upload or backup-code paste, decrypted preview (name, same address, balance, keys, receipts), warning before replacing a wallet already on this browser, then **Create my passkey & restore wallet** → Home, restored at the same address with a new passkey for this device.
- **Honest limits:** the phrase alone does not fetch a wallet (phrase + backup file are both required); the backup is a snapshot, so download a fresh one after big changes; the phrase is stored in this device’s local wallet ledger so it can be re-opened in Me (lock Kivo when stepping away); restoring replaces this browser’s wallet and creates a new passkey here (old passkeys stay on the old device). Live cross-device sync of changes is still on the roadmap.

Full mechanism, data model, honest limits and verification: [docs/RECOVERY.md](docs/RECOVERY.md) · screenshots: [shots/recovery-01-onboarding.png](shots/recovery-01-onboarding.png), [shots/recovery-05-page-revealed.png](shots/recovery-05-page-revealed.png), [shots/recovery-08-restore-preview.png](shots/recovery-08-restore-preview.png), [shots/recovery-09-restored-home.png](shots/recovery-09-restored-home.png), [shots/recovery-10-home-banner.png](shots/recovery-10-home-banner.png).

---

## Kivo Dollar Card (test) & subscriptions

A virtual **Dollar Card for subscriptions**, the reference feature set adapted to Kivo:

- **Get my card** (landing hero with a butter-yellow test card) → **One ID check** sheet (simulated test check, name on card) → test card issued (`···· last4`, expiry, `$150.00` daily limit, active).
- **Top up from Kivo**: move Test Dollars from your Kivo balance to the card ledger ($10/$25/$50/$100 presets or custom); clear error when Kivo balance is too low.
- **Up to $150 a day**: daily card limit with a spent-today meter; a charge over the remaining daily limit is refused.
- **Freeze in one tap**: frozen overlay + every subscription charge refused until unfrozen.
- **Subscriptions like DSTV**: catalog with sample monthly Test Dollar prices, DSTV Compact $24.99, DSTV Premium $44.99, GOtv Max $12.99, Netflix Standard $15.49, Showmax Entertainment $8.99, YouTube Premium $13.99, Spotify Family $16.99, Apple Music Family $10.99. Pay a plan with the test card → it appears in **My subscriptions** (next due date, **Pay now with card**, **Remove**).
- **Test card in demo & live, real issuing coming soon.** There is no card issuer or card network partner yet, so both the demo wallet and the live app treat the Dollar Card as a test card: top-ups and card payments are simulated Test Dollar ledger entries, never real card charges and never Fiber payments. **Zero `/api/fiber/pay` calls** happen during card operations, and card receipts always read **Test card · simulated**, never “Live Fiber Testnet, settled over Fiber channels”. Automatic background renewals and real merchant billing are also marked coming soon; today each cycle is paid in one tap.
- **Owner-only**: dependent profiles get a guard card on `/card` and no top-up/freeze/subscribe controls. Card receipts are labelled **TEST CARD** in Activity; Activity summary counts card spends as money out and excludes card top-ups (internal Kivo → card move) so nothing is double-counted.

Full spec, checks, data model and verification: [docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md) · screenshots: [shots/card-01-landing.png](shots/card-01-landing.png), [shots/card-02-issued.png](shots/card-02-issued.png), [shots/card-06-subscription-receipt.png](shots/card-06-subscription-receipt.png), [shots/card-09-frozen.png](shots/card-09-frozen.png).

---

## Savings, Personal + Family (test yield)

Reference-inspired savings flow adapted to Kivo, in both the demo and live wallets:

- **Personal savings** (owner): teal pot card (`In personal savings`, balance, `+$X earned on $Y`, “About 1.2% a year lately” pill, “Test yield · simulated” chip), caption *“What it paid over the last 7 days. It changes, and isn’t a promise. Test yield only.”* **Save** from Kivo balance, **Withdraw** back to Kivo balance anytime, **Use max**, over-balance/over-pot errors.
- **Family savings** (owner saves; dependents view read-only): same pot card; withdrawals happen only through the **Family payout plan**, owner sets **how much each month**, **which day (1st–28th)** and **what time** it moves into the Kivo wallet to use (e.g. *$20 every month on the 25th at 9:00 AM · next Dec 25, 2026 · 9:00 AM*). Auto payout runs when Kivo is open at/after the scheduled time (capped by the Family balance at payout time; rest keeps earning); **Release payout now (test)** simulates it immediately; Edit/Remove plan. Background payouts while Kivo is closed are **coming soon**.
- **Simulated test yield:** accrues at an indicative **~1.2% a year lately** (test rate, changes, not a promise, no real interest/deposit insurance/investment product). **Simulate 30 days** is a clearly-labelled test control (e.g. +$0.04 on $40). Savings receipts say **Savings · test (simulated)** and never claim Fiber settlement; **zero `/api/fiber/pay` calls**.
- **Activity:** rows labelled **SAVINGS**; summary excludes savings moves (and card top-ups) so deposits/withdrawals/payouts aren’t double-counted.
- **Owner-only controls:** dependents/standalone wallets get a read-only `/savings` view (Family pot + payout plan + who can move money) and a compact **Family savings · read-only** card on the dependent Home.

Full spec, formulas, data model and verification: [docs/SAVINGS.md](docs/SAVINGS.md) · screenshots: [shots/savings-01-personal-empty.png](shots/savings-01-personal-empty.png), [shots/savings-04-yield.png](shots/savings-04-yield.png), [shots/savings-08-family-plan.png](shots/savings-08-family-plan.png), [shots/savings-14-dependent-view.png](shots/savings-14-dependent-view.png).

---

## Kivo Shop (test), family-run shop with limits & oversight

Reference-inspired Shop / Stall flow for families running a business for someone abroad or busy, in both demo and live wallets:

- **Open a shop** (name, tagline, per-sale + daily limits; defaults **$25 / $100**): owner Home card and Me shortcut → `/shop`; shop gets its own **shop balance** and Fiber-style test address.
- **Today** dashboard: **Taken today**, Payments, Average, Fees $0.00, 4-step checklist (**Shop opened · Phone paired · Stall open · First payment**), recent sales, limits summary with remaining today (plus your terminal limits for a paired phone).
- **Charge (till)**: big amount, product quick-picks, optional note, 3×4 keypad, **Charge $X**. Every sale is checked first: shop not paused → `amount ≤ shop per-sale limit` → `settled today + amount ≤ shop daily limit` → for a paired terminal `amount ≤ terminal per-sale limit` → `terminal sales today + amount ≤ terminal daily limit`; allowed sales credit the **shop balance** (withdrawable to your main Kivo balance) and log a `shop_sale` receipt; refusals move $0.00 and are logged as refused. **Pause / Reopen in one tap.**
- **Terminals, pair a phone (handover authority with limits)**: More → **Terminals** → **Pair a phone**: pick a Family Allowance profile (e.g. Sam), phone name, and **tighter per-sale + daily limits** (must be within shop limits; e.g. $20 / $25) → one-time **6-character code** (6 boxes, 10-minute countdown “Works once, for 09:59”, **New code**) + **QR** (`/shop?pair=CODE`). Helper opens their profile → Me → **Shop terminal** → enters code (`/shop` guard, wrong/expired/other-member errors) → **terminal workspace** (Today / Sales / Charge / Stall read-only): can take payments up to both shop + terminal limits and **no** settings/limits/products/pairing/pause/**withdraw** controls; memo `· by {phone name}`, sales credit the shop balance, never the helper. **Remove** in Terminals = instant revocation. Legacy `helperKeyId` migrates to a terminal. Cross-device phone pairing coming soon (works on the shared browser ledger today).
- **Stall onboarding + QR menu**: Stall starts closed with **Open your first stall** onboarding (3 steps) → **Open a stall** sheet (name/tagline prefilled) → then stall **QR + shareable link** (`/stall?s=…`) and menu products (owner add/remove; terminal read-only). `/stall` is public; customers tap **Pay with Kivo** to open Kivo Pay for that shop/item/amount. External stall orders don't sync back to the shop ledger yet (coming soon).
- **Shop balance, withdraw & address**: teal **Shop balance** card (owner only) with **Withdraw to Kivo** → sheet (amount defaults to full balance, **Use full balance**, preview of main Kivo balance after) → **Withdraw $X to Kivo balance** → receipt **Shop balance withdrawn** (`shop_withdraw`). Terminals can't withdraw and don't see the card/button. Activity excludes shop withdrawals from the summary so they aren't double-counted. Teal **Shop address on Fiber** card with QR + copy.
- **More menu (reference-style)** + Settings: **Products** (→ Stall), **Terminals**, **Developers** (coming-soon sheet: secret keys, webhooks, recent events, nothing issued/stored), **Back to my wallet**; then Shop details, Limits, Shop status & payouts (balance, withdrawals, mode, fees, address, Shop ID, pause), **This browser**.
- **Honest test-shop model:** no merchant acquiring partner yet, till sales and withdrawals are **simulated Test Dollar ledger moves** in both demo and live mode, never real customer payments and never Fiber payments (**zero `/api/fiber/pay` calls**); receipts say **Shop · test (simulated)** / “Test shop sale…” / “Test shop withdrawal…”. Shop addresses are generated test addresses (not yet per-shop Fiber nodes). Real merchant acquiring, per-shop Fiber receiving, cross-device phone pairing and developer tools are coming soon. Activity rows are labelled **SHOP**; settled sales count as money in, refusals are excluded from the summary.

Full spec, checks, data model and verification: [docs/SHOP.md](docs/SHOP.md) · [docs/WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md) · screenshots: [shots/shop-01-landing.png](shots/shop-01-landing.png), [shots/shop-09-stall-onboarding.png](shots/shop-09-stall-onboarding.png), [shots/shop-15-pair-code.png](shots/shop-15-pair-code.png), [shots/shop-16-terminal-today.png](shots/shop-16-terminal-today.png), [shots/shop-22-shop-address.png](shots/shop-22-shop-address.png), [shots/shop-23-withdraw-receipt.png](shots/shop-23-withdraw-receipt.png).

---

## Fiber wallet addresses & shop balance

Every signup, demo wallet, invited dependent wallet and shop gets its **own Fiber-style address**, inspired by the reference profile screen:

- **Format:** compressed secp256k1 public-key style `0x02…` / `0x03…` + 64 hex chars (33 bytes), displayed short as `0x028b…cc16` with a **Fiber Testnet** chip. **Test addresses** for this build: generated per wallet/shop, QR + Copy work, but not yet backed by per-user Fiber nodes/channels or spendable keys, real per-user Fiber nodes, receiving and channels are coming soon (stated on the card).
- **Me → You card** (reference layout): name + initials, `Member since Dec 2026`, **Your address on Fiber**, chip, short address, **Copy** (copies full address), **QR code**, and **Payments · Keys · Moved** stats; Passkey & lock card below. Dependent profiles on a shared ledger show the household address + stats scoped to their key; standalone invited wallets show their own.
- **Pay → Receive** also shows **Your wallet address on Fiber** with QR + Copy address.
- **Shop** has its own separate address (Today → teal Shop address on Fiber; More → Shop status) and its own **shop balance**, with **Withdraw to Kivo** to move it to the main Kivo balance.
- **Card designs:** the teal savings-card look (gradient `#A9E3D8 → #7CC7BA → #58AFA1`, dark ink text, decorative rings, dark pills) runs across **Savings pots, the Kivo Dollar Card visual, the Me You/address card, the Receive address card, and the Shop balance + Shop address cards**, via `src/components/TealCard.tsx` (`TEAL_CARD_CLASS`, `TealRings`, `TEAL_DARK_BUTTON_CLASS`). The Home balance now uses the light playful hero (big number + tick dial) instead of a teal card.
- Wallet storage adds `address` + `createdAt` on `WalletData`; Shop storage adds `balanceUsd` + `address` on `ShopState`.

Full spec, data model and verification: [docs/WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md) · screenshots: [shots/address-01-me.png](shots/address-01-me.png), [shots/address-02-receive.png](shots/address-02-receive.png), [shots/address-03-standalone-dependent.png](shots/address-03-standalone-dependent.png).

---

## Light, playful design & interactions

The inside pages moved from the dark fintech shell to a **light, playful style** (inspired by kids' money apps):

- **Theme:** warm paper background with soft yellow/lime blobs, white rounded cards with soft shadows, heavy black ink text, bright butter/orange CTAs, lime/sky/teal/yellow accent cards, floating white bottom nav (black active pill, orange **Pay** button), light bottom sheets, pink/yellow/pastel avatars. Huge balances use big whole numbers with smaller decimals.
- **Action pills (stolen from the second reference set):** **Add money** (orange pill) · **Send** · **Receive** · **Cash out** sit right under the balance on Home.
- **Fit for big currencies:** the hero amount auto-shrinks for long amounts (e.g. ₦160,000, Rp1,620,000) so it never covers the tick dial; the **Cash out** pill keeps its label on one line with a small **Soon** badge on the pill.
- **Sticker picker:** tap the avatar on Home → **Pick your sticker** sheet ("Change it whenever you like") with a big preview, a 12-sticker grid and a black **Use this sticker** CTA; the chosen sticker is stored in the wallet ledger (`data.sticker`) and survives reloads.
- **Slide to save:** drag the coin on the orange Savings card (or press ArrowRight/Enter on it) → **Moved to savings** receipt and $5.00 moves into Personal savings via the existing `saveToSavings` flow.
- **No em dashes:** every long dash (U+2014) was removed from the app copy, API messages, comments, tests and docs (replaced with commas/colons or dropped).
- **Structure kept:** same routes, same feature logic and honesty labels (Live Fiber Testnet / Interactive Sandbox, Test card · simulated, Shop · test (simulated), Savings · test (simulated)).

## Landing page (Ren-style layout, Kivo brand colors)

The locked `/` is a **full-width, responsive landing page replicated screen by screen from [renpay.app](https://renpay.app/)** (sticky pill nav with Personal / Shops / Developers / Help dropdowns, Log in + **Open Kivo**, live pill, huge hero, three-phone stage, Keys with limits, Pay, horizontal feature carousel, “Dollars, shown in your own money.” tabs + tiles, Security 2×2, Kivo for shops with 3 steps + 4 features, For developers code tabs, Help FAQ accordion, giant “Get started. Open Kivo.” CTA and an ink rounded footer), rendered entirely in Kivo's palette: warm paper `#F3EFE8`, ink `#16130F`, white cards, butter `#FFC531` primary pills, burnt orange `#C2410C` accent text, orange, lime, sky and teal sticker cards.

- **Wired to the real flows:** **Create my wallet** opens `#onboard-name` + **Create with my passkey** directly; **Open my wallet** / **Log in** run the passkey unlock; **Try the demo** opens the demo wallet only; **Open a shop** goes to `/shop`. Locked routes other than `/` keep the compact gate, and `/join` and `/stall` are untouched.
- **Honest copy:** hosted Vercel = Interactive Sandbox, live Fiber = local two-node testnet, Shop / Savings / Dollar Card = test-mode previews, Cash out + API keys/webhooks + cross-device sync = roadmap, “not a bank”.
- Full screen-by-screen mapping, CTA wiring, accessibility notes and verification: [docs/LANDING_PAGE.md](docs/LANDING_PAGE.md) · screenshots: [shots/landing/desktop-hero.png](shots/landing/desktop-hero.png), [shots/landing/desktop-full.png](shots/landing/desktop-full.png), [shots/landing/desktop-more.png](shots/landing/desktop-more.png), [shots/landing/desktop-business.png](shots/landing/desktop-business.png), [shots/landing/mobile-hero.png](shots/landing/mobile-hero.png), [shots/landing/mobile-full.png](shots/landing/mobile-full.png), [shots/landing-test-02-onboard.png](shots/landing-test-02-onboard.png), [shots/landing-test-04-locked-with-wallet.png](shots/landing-test-04-locked-with-wallet.png).

## CKB & the Fiber channel (testnet)

Test Dollars are what you think in; **CKB is the testnet coin that actually carries them**. In live mode every Test Dollar is backed **1:1 by testnet CKB** in the Fiber channel, and every live payment moves real CKB across it off-chain.

- **`/ckb` page** (linked from Home’s **Fiber Channel** chip, from **Me → CKB & Fiber channel**, and from the live Faucet note):
  - **Gold CKB card**, `Testnet CKB` + channel state (`ChannelReady`), big **your side of the Fiber channel** in CKB (e.g. `115.65 CKB`), tiles for **Your side · Other side · In channel**, and “1 Test Dollar = 1 test CKB, moving over Fiber off-chain”.
  - **What CKB is used for**, Settlement (allowances, corridor sends, Kivo Pay move test CKB across the channel), Channel liquidity (your side = how much your node can still send; other side = what has moved to the other node), Fees (routing fees returned by the node on settlement, 0 CKB on the direct channel).
  - **Fund with CKB**, the owner node’s on-chain testnet address (`ckt1…`) with QR, **Copy address**, and **Open the Nervos testnet faucet** (`https://faucet.nervos.org`). On-chain CKB funds the node; channel rebalancing is done on the node for now. Testnet only, no real value.
  - **Sandbox (hosted demo):** honest explanation only, no fake CKB numbers, no L1 address (“Interactive Sandbox · no live CKB data”).
- **Live receipts** now say “settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB)”.
- **No fake faucet:** Kivo does not mint “CKB” from a button; it links to the official testnet faucet. The page is read-only (reads `list_channels` via `/api/fiber/status` → `channel { localCkb, remoteCkb, totalCkb, state, channelId, peerPubkey }`, `ownerCkbAddress` from `FIBER_OWNER_CKB_ADDRESS`).

Full spec and verification: [docs/CKB.md](docs/CKB.md) · screenshots: [shots/ckb-01-live-page.png](shots/ckb-01-live-page.png), [shots/ckb-02-fund-with-ckb.png](shots/ckb-02-fund-with-ckb.png), [shots/prod-ckb-01-sandbox.png](shots/prod-ckb-01-sandbox.png).

---

## Cross-border corridor flow (two currencies, Test Dollars underneath)

A remittance-style corridor layered onto the existing send + request flows, sender thinks in **USD / GBP / EUR / SGD**, recipient receives in **NGN / KES / IDR (or GBP/EUR/USD)**, Fiber settles **Test Dollars**:

- **Saved contacts, real wallets save real recipients; demo contacts live only in the demo wallet:** on **Send → Saved contacts**, the owner saves their own contacts, name, **Bank account** or **Mobile money**, bank / provider, account or mobile money number, destination currency, optional city & country, stored in the wallet ledger (`contacts`), editable/deletable via **Manage**, also listed on Home **Send again**. Real wallets start with **zero** contacts (“No saved contacts yet” → **Add contact**) and show a **Payout details on file** block + masked receipt row (`Bank account · GTBank · •••• 6789`, “payout rail coming soon, settles in Test Dollars over Fiber”) for the selected contact; the full account number stays on the contact and never on transactions or receipts. **Only the demo wallet** (“Try the demo”) carries the seeded demo contacts `Sam · Lagos (NGN)`, `Ada · Lagos (NGN)`, `Budi · Jakarta (IDR)`, `Wanjiku · Nairobi (KES)` (“Demo wallet · sample contacts seeded for the tour”).
- **Corridor chips & sender/receiver currencies:** **US → Nigeria (USD → NGN)**, **UK → Kenya (GBP → KES)**, **SG → Indonesia (SGD → IDR)**, **EU → Nigeria (EUR → NGN)** flip both currencies live (the “switch view” demo); destination pills `NGN · KES · IDR · GBP · EUR · USD` and sender pills `USD · GBP · EUR · SGD`.
- **Dual-currency amount screen:** **You send** in your currency (`USD/GBP/EUR/SGD` pills) → live **They receive** box (`$25 → ≈ ₦40,000`; `£25 → ≈ KSh4,099`; `S$25 → ≈ Rp302,292`) with destination pills `NGN · KES · IDR · GBP · EUR · USD` and the footnote **“1 USD = ₦1,600 · ≈ $25.00 Test Dollars · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet”** (sandbox: “Simulated in Interactive Sandbox”).
- **Fee & speed comparison strip:** **Fiber Network** `$0.00 fee · instant` (actual routing fee returned by the node on settlement) vs **Traditional remittance (~6%, illustrative)** `~6% · 1–3 days`, “Would lose ≈ $1.50 … your contact would get ≈ ₦37,600 instead of ≈ ₦40,000”, labelled *not a live quote*.
- **Rule check:** the passkey threshold is compared against the USD settlement amount; the confirm sheet shows **“Confirm $30.00 to Ada”** + “Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.” → WebAuthn passkey → `/api/fiber/pay` (live or sandbox, unchanged).
- **Dual-currency receipt:** a **Cross-border corridor** band right on the receipt, chip `USD → NGN`, **You send $30.00 → Ada receives ₦48,000**, “≈ $30.00 Test Dollars · 1 USD = ₦1,600 · Shown at Kivo reference rate · Settles in Test Dollars over Fiber Testnet” + measured latency, actual routing fee, real payment hash and mode badge; Type **Cross-border send**; plus a **Payout details** row (`Bank account · GTBank · •••• 6789`, “Saved contact · bank / mobile money payout rail coming soon”) when sending to a saved contact. Persisted on the transaction (`corridor`, masked `payout`), so it reopens from Activity after reload.
- **Request across a corridor:** `Pay → Receive` → **They pay in** `NGN` → `16000` + “What’s it for? `Textbooks`” → shows `≈ $10.00 Test Dollars` → Kivo Code QR/link with `amount=10.00&cur=NGN&local=16000`. Sender opens it → **“Sam requested ₦16,000 for “Textbooks” ≈ $10.00”** with corridor band `USD → NGN · You send ≈ $10.00 → Sam receives ₦16,000` → **Pay $10.00 from Wallet** (or an allowance key) → dual-currency receipt.
- **Honest boundary:** reference rates are fixed illustrative demo rates; **no FX conversion, local payout or real cross-border settlement happens**, Test Dollars settle over Fiber at the reference-rate display, and the remittance comparison is an explicitly illustrative estimate. Saved bank / mobile money numbers are stored on the contact only for the coming payout rail, **no bank or mobile money transfer is dispatched**; the Send screen and receipts show only the masked last 4 digits.

Full spec, quote math, payload changes and verification: [docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md) · screenshots: [shots/corridor-02-send-quote-25.png](shots/corridor-02-send-quote-25.png), [shots/corridor-07-receipt.png](shots/corridor-07-receipt.png), [shots/corridor-11-request-sheet.png](shots/corridor-11-request-sheet.png), [shots/corridor-12-request-receipt.png](shots/corridor-12-request-receipt.png).

---

## Add money (receive on Fiber) & Cash out (roadmap · demo mode)

The two ends of the money rail, Ren/Kova-style, on Home under the balance card:

- **Add money**, every wallet already has its own **unique Fiber-style address** (teal card, QR, **Copy**). Each open also states the mode at the top:
  - **Live Fiber Testnet:** the **Receive on Fiber** card creates a **real, single-use Fiber invoice** on Kivo’s recipient node for the amount you choose (15-minute expiry) → QR + invoice string + Copy + countdown + “Waiting for payment on Fiber…”. Kivo polls `get_invoice` every 2 s; when another Fiber wallet on testnet pays it (`Open` → `Received` → `Paid`), the Kivo balance is credited automatically (+$X, tx `receive`, `mode: 'live'`, real payment hash, idempotent per payment hash) and a **“Received on Fiber”** receipt is logged. In verification, a $0.50 invoice paid from the owner Fiber node moved **0.5 CKB** across the live channel and credited the wallet.
  - **Demo mode (hosted Vercel / Interactive Sandbox):** clearly labelled banner at the top, nothing can arrive at your address from outside; **Add Test Dollars** opens the faucet instead. No sandbox invoice is faked as payable.
  - **Honest limits:** the address is a generated Fiber-style identifier, **not** a static exchange deposit address (Fiber receives are per-payment invoices; exchanges, cards and banks don’t send to Fiber testnet yet). A permanent reusable address needs per-user Fiber nodes/channels, coming soon. Receiving works only from Fiber wallets that can route to Kivo’s recipient node on testnet (in the demo: Kivo’s other local `fnn` node).
- **Cash out** (Kova-style), **Demo mode** banner on top: “Cash out to a bank or mobile money isn’t connected yet. No payout is started and nothing leaves your Kivo balance.” Shows **From your Kivo dollars** + balance, then **Where to?** with search and **12 roadmap countries** (United Kingdom, Ghana, Kenya, Nigeria, South Africa, Indonesia, Canada, Europe, United States, Australia, Hong Kong, China), each with planned rails, currency code medallion and a **Soon** chip. Tapping a country shows its detail: planned rails, currency, **On the roadmap · coming soon**, “needs a licensed payout partner and a one-time ID check first”, and nothing is sent or logged.
- **Owner-only:** dependents don’t see the tiles; **zero `/api/fiber/pay` calls** for Add money / receive / Cash out.

Full spec, API, data model and verification: [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md) · screenshots: [shots/money-01-home-tiles.png](shots/money-01-home-tiles.png), [shots/money-04-invoice-waiting.png](shots/money-04-invoice-waiting.png), [shots/money-05-received.png](shots/money-05-received.png), [shots/money-08-cashout-demo.png](shots/money-08-cashout-demo.png), [shots/money-09-cashout-country.png](shots/money-09-cashout-country.png).

---

## Live Fiber Testnet vs Interactive Sandbox

Kivo probes the owner node's `node_info` (2-second timeout).

- **Live Fiber Testnet**, a local `fnn` node answers `node_info`. `/api/fiber/pay` calls `new_invoice` on the recipient node, then `send_payment` on the owner node, polls `get_payment` until `Success`/`Failed`, and returns the node's real `payment_hash`, fee and measured end-to-end latency. Live failures are surfaced honestly (HTTP 502), Kivo never silently settles a failed live payment in the sandbox.
- **Interactive Sandbox**, no node reachable (e.g., on Vercel or without a local `fnn`). `/api/fiber/pay` runs the exact same Policy Layer first, then simulates dispatch and returns a demo `payment_hash` with measured latency. Every receipt, screen badge and README says Sandbox.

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
6. If many live sends have moved most of the channel's CKB to the recipient side, run `python scripts/rebalance_local_channel.py 240`: the recipient node pays an invoice created on the owner node, moving testnet CKB back to the owner's side of the same channel (ordinary Fiber payment in the other direction; our own two nodes only, no secrets). On 18 Dec 2026 this moved 240 CKB back in one payment and left the channel at owner local 309.15 / remote 90.85 CKB before the landing regression runs.

> The live path is wired to the documented v0.10.1 RPC shapes and degrades to the labelled sandbox whenever a node is unreachable. If you plan to record a live demo, verify your own local node setup first and keep the channel funded inside the cap you want to test.

### Why does the ledger balance differ in live mode?

Live mode settles from your connected owner node's channel; the displayed Test Dollar balance is Kivo's demo ledger. The **Faucet** page states this plainly: in sandbox mode it credits the demo balance instantly; in live mode real spendable funds come from your `fnn` channel, and a payment only settles if the node can route it.

---

## Honest enforcement architecture

```text
[Kivo mobile-first UI]
   │  WebAuthn passkey (Face ID / Touch ID / Windows Hello) + 12-word recovery phrase backup
   │  Owner sends above threshold → passkey confirmation
   ▼
[Policy Layer, src/lib/policy.ts]  ← same pure function in UI + API
   │  1. Panic Freeze off
   │  2. Key not frozen
   │  3. Key not expired
   │  4. amount ≤ global max per tap
   │  5. amount ≤ key max per tap
   │  6. spent + amount ≤ period cap
   │  7. payee on allowlist (when enabled, Family Allowance keys)
   │  8. amount ≤ available channel balance
   │  → any failure: HTTP 403 PolicyRefusal, zero funds move, attempt logged in Activity
   ▼
[Fiber dispatch, /api/fiber/pay]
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
| `/` | **Locked:** full-width Ren-style landing page in Kivo colors (hero **Create my wallet** / **Open my wallet**, **Open a shop**, **Try the demo**, **Lost your device? Restore a wallet with your recovery phrase**; Keys with limits · Pay · feature carousel · currency/settlement tiles · Security · Kivo for shops · Developers · FAQ · Get started CTA · footer). **Unlocked:** back up gate for new wallets (**Lose your phone, keep your wallet.** → 12 words, download backup, confirm/skip), then the light playful owner Home (sticker avatar + Hi greeting, big balance + tick dial, recovery nudge until backed up, action pills Add money/Send/Receive/Cash out, orange Savings card with Slide to save $5, lime Active allowances card + Wallet Rules pill, Kivo Dollar Card + Kivo Shop tiles, Send again, This week), or the dependent allowance home when a dependent profile is active |
| `/keys` | Owner: Family Allowances + Agent Keys, Freeze, Spend Tester, **Open {name}’s wallet**, **Invite via link** (QR + link). Dependent: read-only **My Key** view (limits, allowlist, receipts, no freeze/invite) |
| `/join?i=…` | Household invite landing: matching local ledger → open dependent profile; new device → dependent onboarding (passkey → standalone scoped wallet, with its own recovery phrase); different existing wallet → safe refusal; same-device standalone → passkey unlock |
| `/restore` | **Public restore flow** (locked or unlocked): 12-word recovery phrase with live validation + BIP39 checksum, encrypted backup file or `KIVO-BACKUP-1.` code, decrypted preview, existing-wallet warning, **Create my passkey & restore wallet** → wallet back at the same address |
| `/recovery` | **Recovery phrase page** (owner or standalone wallet): create (older wallets) / reveal / copy phrase, download fresh encrypted backup, copy backup code, timestamps, how recovery works. Dependent profiles get an owner-only guard; demo wallets get an explanatory card |
| `/activity` | Monthly net summary + Money in / Money out + 7-day bars; All / My Spend / Allowances / Refused filters; dependent profiles see only their key’s receipts |
| `/pay` | **Scan** (camera, paste link, upload QR image, demo codes, demo QR sheet) · **Send** (owner; **saved contacts** with payout details, add/edit/delete sheets, empty state for real wallets, `?to=Name` / `?add=1`; **cross-border corridor**: corridor chips, You send in USD/GBP/EUR/SGD, live They receive conversion box + reference-rate footnote, Fiber vs remittance fee/speed strip, passkey confirm, dual-currency send with masked payout details) · **Receive** (owner; editable Kivo Code QR + link, **request in local currency** NGN/KES/IDR/GBP/EUR with USD equivalent + `cur`/`local` link context, note, **Fiber wallet address card with QR + Copy**, raw Fiber invoice). Dependents get Scan only, locked to their allowance key |
| `/card` | **Kivo Dollar Card (test)** (owner): landing + Get my card + simulated One ID check, card visual, **Top up from Kivo**, **Freeze / Unfreeze card**, $150/day meter, **My subscriptions** (pay now / remove), subscription catalog (DSTV, GOtv, Netflix, Showmax, YouTube, Spotify, Apple Music). Dependent guard card |
| `/savings` | **Savings** (owner): Personal | Family pots, teal pot card + sleeping coin, **Save / Withdraw** toggle, amount input, **Simulate 30 days** test yield, Family payout plan (amount + day 1–28 + time, next payout, Release payout now (test), Edit/Remove). Dependent: read-only Family savings + payout view |
| `/shop` | **Kivo Shop (test)**: owner landing/Open shop, workspace tabs **Today · Sales · Charge · Stall · More** (stats, checklist Shop opened · Phone paired · Stall open · First payment, till keypad, stall onboarding + QR/link + products, limits, **Terminals: pair a phone with 6-char code + QR + tighter limits**, Developers coming-soon sheet, pause, teal **Shop balance + Withdraw to Kivo**, teal **Shop address on Fiber + QR/copy**). Paired terminal gets Today · Sales · Charge · Stall read-only (no withdraw/settings/menu edits); other dependents get a guard card with a Pair this phone code form |
| `/stall?s=…` | Public stall menu (no unlock needed): shop name, tagline and product list; each item links to `/pay?to=…&amount=…&memo=…` (Kivo Pay) |
| `/faucet` | 1-tap Test Dollars faucet with receipt + honest funding note; dependent profiles get an owner-only guard card |
| `/me` | **You profile card** (name, Member since, Fiber address + chip + short 0x + Copy + QR, Payments / Keys / Moved stats), Passkey & lock credential, **Recovery phrase** row (Backed up / Backup pending / Not set → `/recovery`), **Backup passkey** (real owner wallets), Lock, currency picker, Wallet Rules shortcut (owner) or owner-controls note (dependent), Savings/Card/Shop shortcuts (owner), Fiber Network status, Reset demo (demo mode only) |
| `/recovery` | **Recovery phrase** (owner or standalone wallet): create for older wallets, reveal masked 12 words, copy phrase, download fresh encrypted backup file, copy `KIVO-BACKUP-1.` backup code, timestamps, how recovery works, link to `/restore`. Dependent profiles get an owner-only guard; demo wallets get an explanatory card |
| `/restore` | **Public restore page** (works while locked; also linked from landing, compact gate and `/recovery`): 12-word phrase input with live count + BIP39 checksum validation, encrypted backup file upload or backup-code paste, **Unlock my backup** → decrypted preview (name, address, balance, keys, receipts), existing-wallet warning, **Create my passkey & restore wallet** → restored wallet at the same address, unlocked with a new passkey |
| `/ckb` | **CKB & Fiber channel** (live): real owner-node channel position in testnet CKB (your side / other side / in channel, state), what CKB is used for, Fund with CKB (node `ckt1…` L1 address + QR + Copy + Nervos testnet faucet link). Sandbox: honest explanation with no fake numbers or address |
| `/me/rules` | Owner-only: global max per tap, default weekly allowance, passkey threshold, payee allowlist, Panic Switch, reset; dependent guard card |
| `GET /api/fiber/status` | Probes owner/recipient `node_info` + `list_channels` (2 s timeout) → `{ mode, owner, recipient, endpoints, reason }` |
| `POST /api/fiber/invoice` | `new_invoice` on recipient node, or clearly-labelled sandbox invoice |
| `POST /api/fiber/receive` | **Add money → Receive on Fiber** (live only): real one-time `new_invoice` on the recipient node (amount + 15-min expiry) → `{ mode, invoice, paymentHash, amountUsd, expirySeconds, expiresAt }`; 503 in sandbox |
| `GET /api/fiber/receive?paymentHash=0x…` | Poll receive invoice status on the recipient node → `{ mode: 'live', status, paid }` (`paid` only when the node reports `Paid`) |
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
│   │   ├── activity/ · pay/ · keys/ · card/ · savings/ · shop/ · stall/ · faucet/ · join/ · me/ · me/rules/ · recovery/ · restore/
│   │   └── api/fiber/{status,invoice,pay}/route.ts
│   ├── components/
│   │   ├── landing/{LandingPage,PhoneMocks}.tsx   # locked `/` landing page (Ren layout, Kivo colors)
│   │   ├── RecoveryBackup · RecoveryKit            # onboarding backup gate + 12-word grid / copy / download actions
│   │   ├── MobileShell · BottomNav · PasskeyGate · BalanceCard · SendAgainRow
│   │   ├── KeyCard · KeyFormSheet · InviteSheet · DependentHome · DependentKeyView
│   │   ├── DollarCardVisual · ReceiptModal · ModeBadge · CurrencySelector
│   │   └── KivoMark · PageHeader · TxRow · ui (Switch, Sheet)
│   ├── context/WalletContext.tsx
│   └── lib/
│       ├── currency.ts · webauthn.ts · recovery.ts · bip39-wordlist.ts · policy.ts · format.ts · invite.ts · card.ts · savings.ts · shop.ts · address.ts
│       └── fiber/{types.ts, rpc.ts, sandbox.ts}
├── .env.example
├── next.config.ts · tailwind.config.ts · postcss.config.mjs · tsconfig.json
└── package.json
```

## Data & privacy

- Real wallet data (name, rules, keys, receipts, display currency) lives only in `localStorage` (`kivo.wallet.v3`) on this device. The explicit demo wallet uses a separate key (`kivo.wallet.demo.v3`); onboarding a real wallet never initializes or loads demo data.
- The session unlock flag (`kivo.session.v2`), session mode (`kivo.session.mode.v2`) and active household profile (`kivo.activeProfile.v2`) live in `sessionStorage` per tab. **Lock Kivo** clears them.
- A registered passkey's credential ID lives in `localStorage` (`kivo.passkey.v2`); the backup credential ID lives under `kivo.passkey.backup.v2`. Private keys never leave the device / password manager.
- The recovery phrase (`recovery.phrase`, with `createdAt` / `confirmedAt` / `backupAt`) lives inside the real wallet ledger in `localStorage` so the owner can reveal it again on `/recovery`; the demo wallet never has one. Encrypted backups (`kivo-backup-<name>.kivo.txt`, `KIVO-BACKUP-1.` codes) contain only ciphertext plus a plaintext name/address hint and are created and decrypted entirely in the browser with Web Crypto (PBKDF2-SHA256 210,000 iterations → AES-256-GCM). Nothing is uploaded; `kivo.recovery.skip.v1` in `sessionStorage` only remembers a per-tab “Do this later in Me”.
- Invite links carry only the owner display name, the allowance key snapshot and the rules snapshot (caps, expiry, allowlist), base64url JSON in the URL fragment/query `?i=`. No balance, other keys, receipts or passkey data is included.
- The Kivo Dollar Card (`state.card`) and subscriptions (`state.subscriptions`) live inside the same wallet ledger in `localStorage`; card receipts use `mode: 'test'` and never call Fiber APIs. Card test details (last4, expiry, test CVV, holder name) are fake and hold no real card network data.
- Savings pots and the family payout plan (`state.savings`: balances, simulated earned yield, `lastAccruedAt`, `familyPlan`) live in the same wallet ledger; savings receipts use `mode: 'test'` and never call Fiber APIs. Yield is simulated test yield, not real interest.
- The Kivo Shop (`state.shop`: name, tagline, limits, products, paused flag, `terminals` with paired key ids/names/tighter limits, `pendingPairing` one-time code, `stallOpen`, shop `balanceUsd`, shop Fiber test `address`) lives in the same wallet ledger; till sales are recorded as `shop_sale` (with optional `sellerKeyId`) and withdrawals to the main balance as `shop_withdraw` transactions with `mode: 'test'` and never call Fiber APIs. Stall links carry only the shop name, tagline and product menu (base64url `?s=`), no keys, balance, codes or receipts.
- Each wallet stores a generated Fiber-style test `address` (`0x02…`/`0x03…` + 64 hex) and `createdAt` in its own ledger; it is a display/QR test address for this build, not a spendable key. Public pages (stall links, invite links) carry no wallet address or secret.
- No accounts, no analytics, no backend database. Seed history exists only in the explicit demo wallet and is generated client-side.

## Known limits & roadmap

- **Household sync:** same-browser profiles share one ledger and sync across tabs via `storage` events; a device booted from an invite link holds a standalone scoped snapshot. Live cross-device sync (remote freeze/revocation and owner↔dependent ledger updates) needs a shared backend/sync service and is not built yet.
- **Dollar Card (test) & subscriptions:** there is **no card issuer or card network partner yet**, the card is a test card in demo and live mode; top-ups and subscription payments are simulated Test Dollar ledger entries (never real charges, never Fiber payments). Real virtual card issuing with a licensed partner is coming soon. Subscription prices are sample Test Dollar amounts (not live merchant tariffs); background auto-renew and real merchant billing are coming soon, each cycle is paid in one tap today. Card spending is simulated client-side (not in `/api/fiber/pay`); production moves card checks and issuing behind a licensed issuer + backend ledger.
- **Profile separation:** same-browser household profiles are a shared-device convenience, not independent authentication; anyone using that unlocked browser profile can switch profiles. Per-profile passkey/parental-PIN auth is a roadmap item.
- **Savings (test yield) & family payouts:** yield is **simulated test yield** at an indicative ~1.2% a year lately (test rate, changes, not a promise, no real interest, deposit insurance or investment product). Savings moves are internal Test Dollar ledger entries (`mode: 'test'`), never Fiber payments. Scheduled Family payouts auto-release only while Kivo is open (on unlock + 30s tick); background payouts while Kivo is closed, real yield-bearing accounts and a server-side scheduler are coming soon. Payout day is limited to the 1st–28th so every month is valid.
- **Kivo Shop (test shop), terminals & developers:** there is **no merchant acquiring partner yet**, till sales and shop withdrawals are simulated Test Dollar ledger moves (`shop_sale` credits the shop balance; `shop_withdraw` moves it to the main Kivo balance) in demo and live mode, never real customer payments, bank payouts or Fiber payments. Real merchant acquiring, per-shop Fiber receiving and external stall order sync are coming soon. **Phone pairing** (one-time 6-character code + QR, 10-minute TTL, tighter terminal limits) binds a Family Allowance profile on this browser’s shared ledger; standalone invite wallets can’t pair and cross-device phone pairing is coming soon. Limits prevent over-cap till sales (shop + terminal) on this device; they are not a substitute for a server-side acquiring policy engine. **Developers** (API keys, webhooks, recent events) is a coming-soon placeholder, nothing is issued or stored.
- **Cross-border corridor (two-currency display):** sender-side amounts (`USD/GBP/EUR/SGD`) and recipient-side amounts (`NGN/KES/IDR/GBP/EUR/USD`) are quoted at fixed **Kivo reference rates** for display only, no currency conversion, FX execution, on/off-ramp, local payout or real cross-border settlement happens; everything settles in **Test Dollars** over Fiber (or Interactive Sandbox on the hosted demo). The traditional-remittance comparison (~6% fee, 1–3 days) is an illustrative estimate, not a live quote. Real cross-border payments need licensed on/off-ramp partners and a fiat leg on each side (roadmap). **Saved contacts:** real wallets start with no contacts and store the owner-entered bank / mobile money details in this device’s wallet ledger (`contacts`); receipts/transactions only keep a masked last-4 snapshot and state that the payout rail is coming soon, no bank or mobile money transfer is started. The seeded demo contacts exist only in the demo wallet.
- **CKB (testnet):** `/ckb` is a read-only view of the local owner node’s Fiber channel in testnet CKB (1 Test Dollar = 1 CKB in live mode). It shows no real-value asset, does not open/close/rebalance channels from the browser, and the Fund with CKB address (node `ckt1…`) funds the node’s on-chain wallet; automatic channel rebalancing is done on the node for now. No in-app CKB faucet exists (it links to the official Nervos testnet faucet).
- **Fiber wallet addresses, Add money & Cash out:** every wallet, demo wallet, invited dependent wallet and shop gets a generated **Fiber-style test address** (`0x02…`/`0x03…` 66 hex) with QR + Copy, a display/identity placeholder for this build, not a static deposit address (exchanges, cards and banks can’t send to Fiber testnet; a reusable address needs per-user Fiber nodes, coming soon). **Add money → Receive on Fiber** is real only in local live mode: a one-time Fiber invoice on Kivo’s recipient node, credited when the node reports `Paid`. On Vercel/Sandbox the sheet shows **Demo mode** and offers Test Dollars. **Cash out** is a Demo-mode roadmap screen (12 countries, planned rails, no payout partner or ID check connected), no money leaves the balance and no transaction is logged.
- **Demo policy trust model:** `/api/fiber/pay` re-runs the exact policy function on the key/rules/balance snapshot supplied by the client so refusals are enforced server-side in this hackathon build. Production moves state server-side (authenticated sessions, per-owner policy storage) and signs client-side.
- **Custody:** the owner's local `fnn` node holds channel keys in Live mode; production roadmap is `fiber-js` WASM + CKB `secp256r1` lock scripts and verifiable CKB policy cells / receipts.
- **Real money rails:** testnet only (CKB / cWBTC UDT). Production relies on regulated stablecoin UDTs + corridor fiat on/off-ramp partners.
- **Recovery phrase & restore:** every new real wallet gets a 12-word BIP39 recovery phrase (official English wordlist) and an encrypted backup file (PBKDF2-SHA256 210k iterations → AES-256-GCM) or `KIVO-BACKUP-1.` backup code. The phrase and backup file are **both required** to restore on another device; Kivo has no servers and cannot recover wallets. Backups are snapshots (download a fresh one after big changes; live cross-device sync is still on the roadmap). The phrase is stored in this device’s local wallet ledger so the owner can reveal it again on `/recovery` (lock Kivo when stepping away). Restoring replaces the wallet on that browser and creates a new passkey for the device; old passkeys are not revoked remotely. **Me → Backup passkey** still adds a second credential for the same browser, and passkeys can sync via iCloud Keychain / Google Password Manager. Social guardian recovery and on-chain recovery contracts are roadmap.
- **Period resets:** `spentInPeriodUsd` is tracked per key; automatic weekly/daily rollover belongs in the production policy service.

See [docs/PROJECT_IDEA.md](docs/PROJECT_IDEA.md), [docs/POSITIONING.md](docs/POSITIONING.md), [docs/PRD_AND_TRD.md](docs/PRD_AND_TRD.md), [docs/BUILD_SPEC.md](docs/BUILD_SPEC.md), [docs/DOLLAR_CARD.md](docs/DOLLAR_CARD.md), [docs/SAVINGS.md](docs/SAVINGS.md), [docs/SHOP.md](docs/SHOP.md), [docs/WALLET_ADDRESS.md](docs/WALLET_ADDRESS.md), [docs/RECEIVE_AND_CASHOUT.md](docs/RECEIVE_AND_CASHOUT.md), [docs/CROSS_BORDER_CORRIDOR.md](docs/CROSS_BORDER_CORRIDOR.md), [docs/CKB.md](docs/CKB.md), [docs/LANDING_PAGE.md](docs/LANDING_PAGE.md), [docs/RECOVERY.md](docs/RECOVERY.md), [docs/DEMO_VIDEO.md](docs/DEMO_VIDEO.md) and [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) for the full product thesis and sprint plan.
