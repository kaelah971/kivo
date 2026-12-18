# Kivo demo film (3:07): story, script and positioning

A three-minute product film for the CKBoost Fiber Network hackathon: part spec ad, part carousel, part calm end-to-end walkthrough of the real Kivo app, with **Fiber as the key** in both the story and the product.

| File | What it is |
|---|---|
| [demo/kivo-demo-3min.mp4](../demo/kivo-demo-3min.mp4) | The final film: 3:07, 1920×1080, 25 fps, H.264 + AAC stereo, 45 MB |
| [demo/kivo-demo-3min.srt](../demo/kivo-demo-3min.srt) | Sidecar captions (also burned into the film on a soft pill) |
| [demo/kivo-demo-poster.png](../demo/kivo-demo-poster.png) | End-card poster: “Give out a key, not your wallet. · kivo-ashen.vercel.app” |
| [demo/kivo-demo-storyboard.jpg](../demo/kivo-demo-storyboard.jpg) | One-sheet storyboard (every 6 seconds) |
| [demo/kivo-demo-voiceover.mp3](../demo/kivo-demo-voiceover.mp3) | Voiceover-only track for reuse or re-edits |

- **Voice:** calm American female narrator (ElevenLabs `eleven_multilingual_v2`, voice **Sarah**: mature, reassuring, confident), 29 beats, 439 words, 150 seconds of speech placed on a 187.4 second timeline.
- **Music:** warm original bed synthesized for the film (86 BPM, felt-piano arpeggio, soft pad, light shaker and kick, sparse bells, sub drone under the Fiber scene), mixed 15.5 dB under the voice. No licensed music.
- **Footage:** the four walkthrough chapters are the **real Kivo app**, recorded live against the local two-node Fiber testnet (Fiber v0.10.1, `kivo-owner` / `kivo-recipient`, channel `ChannelReady`), inside a branded phone stage with a visible tap cursor, teaching rail and captions. The six non-app scenes are hand-built motion graphics in Kivo’s brand (warm paper, ink, butter, orange, lime, sky, teal).
- **Loudness:** −15.9 LUFS integrated, −2.9 dBTP true peak.
- **No em dashes** in the script, captions or on-screen copy.

---

## 1. The story: problem → product → solution

**Positioning in one line:** *Kivo is a passkey-secured family wallet on Fiber Network. Give out a key, not your wallet.*

| Act | Time | What the audience learns | Why it lands |
|---|---|---|---|
| **1. The gap (problem)** | 0:00–0:17 | Family money is still all or nothing. “Here’s my card” hands over everything; “call me if you need anything” hands over nothing; traditional cross-border transfers take days and cost around six percent. | Starts with a human truth, not a feature list. The two quote cards and the “all, or nothing” line frame Kivo’s whole reason to exist. |
| **2. The idea (product reveal)** | 0:17–0:34 | This is Kivo: a passkey-secured family wallet on Fiber Network. One wallet, many keys: each key has its own limit, end date and list of who it can pay. You keep your wallet; everyone else gets a key. | The product model is shown in a single visual: Amara’s wallet + three doors (Sam’s allowance, Claude the agent, the till phone). |
| **3. The walkthrough (proof)** | 0:34–1:57 | Step by step on the real app: create a wallet with a passkey; Home; give Sam an allowance; Policy Layer passes a $1.50 spend and Fiber settles it; $12 is blocked before a cent moves; freezing stops the key; open Sam’s wallet or invite by link; pay by Kivo Code; quote a corridor in two currencies; confirm with a passkey; settle and show the dual-currency receipt. | Mirrors the reference walkthrough: a calm narrator teaching the app end to end, one idea per chapter, every claim visible on screen while it is spoken. |
| **4. Fiber is the key (the turn)** | 1:57–2:22 | Here is the key: Fiber. A payment channel on Nervos CKB moving money off-chain in about a second, with a $0.00 measured routing fee on the direct channel. In live mode 1 Test Dollar sits on 1 test CKB, and every receipt carries the real payment hash from the node. **Kivo is the rules. Fiber is the settlement.** | Reframes Fiber from “infrastructure” to the hero ingredient: the reason a family allowance feels instant instead of like a bank transfer. The live channel numbers and the real receipt hash come from the recording itself. |
| **5. Every way money moves (carousel)** | 2:22–2:36 | One wallet for more than allowances: an AI agent budget, savings one slide away, a test-mode Dollar Card, and a shop that turns your phone into the till. | A brand-color carousel that advances sentence by sentence, clearly tagged “test-mode previews”. |
| **6. Trust (the values)** | 2:36–2:53 | Only you can move your money (passkey + backup). Anything still ahead is labelled plainly: Roadmap, Interactive Sandbox, Test mode. “Because trust isn’t a feature you add later. It’s the product.” | Pre-empts the judge’s question (“what is real?”) and turns honesty into a brand asset. |
| **7. Close (call to action)** | 2:53–3:07 | Kivo. Give out a key, not your wallet. Built on Fiber Network, for families who move money across borders. Try it at kivo-ashen.vercel.app. | Lands the slogan, Fiber, the audience and the link in one final frame with the honesty footnote. |

**Why Fiber is “the key” in the story, not a footnote:** the problem is that family money is slow and all-or-nothing. Kivo solves the *rules* side (who may spend what, where, until when), and Fiber solves the *money* side (instant, off-chain, near-zero-cost settlement on CKB). The film says it out loud: **“Kivo is the rules. Fiber is the settlement.”** Every receipt in the walkthrough is badged **Live Fiber Testnet** with a real payment hash returned by the node.

---

## 2. Beat sheet (what is on screen)

| Time | Beat | On screen | Voiceover |
|---|---|---|---|
| 0:00–0:17 | Hook | Paper background, quote cards “here’s my card.” / “call me if you need anything.”, black “the gap” pill; then “Sending money home is still slow. And it costs.” with carousel cards **1–3 days** (butter) and **≈ 6%** (orange), footnote “Illustrative … Not a live quote”; then “Handing over your wallet is still **all, or nothing.**” with an ink “All of it” card and a dashed “Or nothing” card | Beats 1–3 |
| 0:17–0:34 | Reveal | Kivo logo, “Give out a key, not your wallet.”, subtitle, chips (Passkey-secured, No seed phrase, Settles on Fiber), three check lines; right side: ink “Amara’s wallet · Owner” chip and three key cards sliding in: **Sam (Uni Brother)** butter ($30.00 / week, $10.00 max per tap, ends Dec 31, 2026, can pay Campus Cafe, Mia’s Bakery), **Claude** lime ($20.00 / day, $5.00 max per payment, asks you above $1.00), **Till phone** teal ($25.00 / sale, $25.00 per day, takes payments only); butter tag “Everyone else gets a key” | Beats 4–6 |
| 0:34–0:51 | Step 01 · Create your wallet | Walkthrough stage: Kivo logo, “Product walkthrough”, **Live Fiber Testnet** chip, step bars; phone shows the real landing page. Tap **Create my wallet** → onboarding form → type **Amara** → tap **Create with my passkey** → Home opens at **$0.00**. Teaching rail: intro checklist → “A wallet in three taps.” with Passkey first card (Face ID / Touch ID / Windows Hello, no seed phrase, backup passkey in Me) | Beats 7–9 |
| 0:51–1:24 | Step 02 · Keys with limits | Phone starts on Home ($100.00, Live Fiber Testnet, add money / send / receive / cash out, Savings card, Give an allowance card). Tap **Keys** → **Give an Allowance** → type **Sam (Uni Brother)** → **Create key** → card appears. Tap **Spend $1.50** → real live settlement → receipt opens (“Payment settled −$1.50”, **Live Fiber Testnet**, hash, fee $0.00 measured, latency in ms) → scroll receipt → **Done** → page scrolls → tap **Try $12.00** → red refusal “Blocked: Exceeds Sam (Uni Brother)’s $10.00 max per tap” → tap **Freeze Sam’s key** switch → tap **Spend $1.50** → red refusal “Blocked: Sam (Uni Brother)’s key is frozen”. Rail phases: “Your wallet, at a glance.” (Fiber channel card with live ≈ 0.2 s, $0.00 measured fee, live CKB sides) → “Give an allowance, not a wallet.” (Sam’s key rules card) → “Checked first. Settled on Fiber.” (live receipt card) → “Blocked before a cent moves.” → “One switch. It stops.” | Beats 10–14 |
| 1:24–1:34 | Step 03 · Family | Phone on Keys → tap **Open Sam’s wallet** → dependent wallet (“Sam’s wallet”, own allowance card, Scan to pay, “Overseen by Amara”, read-only family savings) → scroll → **Back to Amara’s wallet** → Keys → **Invite via link** sheet with QR, link, Share / Copy link, and “On this browser / On another device” notes. Rail: “Family, by key.” with scoped-wallet card (Sees: own allowance only; Owner balance: hidden; Settings · invites: none) | Beat 15 |
| 1:34–1:57 | Step 04 · Pay across borders | Phone on **Pay → Scan** → tap demo Kivo Code **Campus Cafe $1.50** → sheet → **Pay $1.50 from Sam’s key** → live receipt. **Done** → **Send** tab → tap saved contact **Ada · Lagos (NGN)** → type **30** → quote **≈ ₦48,000** (1 USD = ₦1,600, “Shown at Kivo reference rate”) → scroll to fee strip (Fiber $0.00 fee · instant vs Traditional remittance ~6% · 1–3 days) and **Payout details on file** (Bank account · GTBank · •••• 6789) → **Send $30.00 → ₦48,000** → passkey sheet **Confirm $30.00 to Ada** (“Ada receives ≈ ₦48,000 ($30.00 Test Dollars) at the Kivo reference rate.”) → **Confirm with Passkey** → live settle → receipt “Payment settled −$30.00” with **CROSS-BORDER CORRIDOR USD → NGN** band ($30.00 → ₦48,000), green **Live Fiber Testnet** banner, real hash, 1 USD = ₦1,600, payout details, mode **Live Fiber Testnet**, settlement in ms. Rail phases: “Scan. Tap. Paid.” → “Across borders, in two currencies.” (corridor card $30.00 → ≈ ₦48,000, 1 USD = ₦1,600, GTBank · •••• 6789, “Display only. Settles in Test Dollars over Fiber.”) → “One passkey. Settled.” | Beats 16–18 |
| 1:57–2:22 | Fiber is the key | Ink scene: “Here is the key · **Fiber.**” with a glowing channel line; “One channel. Off-chain. Instant.” with **kivo-owner** and **kivo-recipient** node cards, a channel line with travelling payment sparks and an “Fiber channel · off-chain” badge; stat cards **≈ 0.2 s** (settlement), **$0.00** (measured routing fee), **1 channel** (on Nervos CKB testnet); then “**1 Test Dollar = 1 test CKB**”, a live channel card read from `/api/fiber/status` (Your side / Other side / In channel in CKB, ChannelReady, short channel id) and a **Live receipt** card with the real payment hash, fee and latency from the recorded session; then “**Kivo is the rules. Fiber is the settlement.**” with rule pills (weekly & daily caps, per-tap limits, expiry, freeze & allowlist) and Fiber pills (off-chain CKB, ≈ 0.2 s, $0.00 measured fee) | Beats 19–22 |
| 2:22–2:36 | Every way money moves | Heading + chip “Savings · Dollar Card · Shop are test-mode previews”; 4-card carousel sliding one card per sentence: **AI agents** lime (Give an AI agent a budget), **Savings** orange (Savings, one slide away), **Dollar Card** butter (A test card for subscriptions), **Kivo Shop** sky (Your phone is the till), each with a real app screen inside a phone; progress bar + 01 / 04 + arrows | Beats 23–24 |
| 2:36–2:53 | Trust | “Only you can move your money.” + passkey card (Face ID / Touch ID / Windows Hello, no seed phrase, backup in Me, Kivo never sees it) + stamp “Kivo never sees your passkey”; then “Anything still ahead? Kivo labels it plainly.” with three tags: **Roadmap · Coming soon.** (real card issuing · cash out · cross-device sync), **Hosted demo · Interactive Sandbox.** (no local Fiber nodes), **Test mode · Test Dollars.** (Dollar Card · Savings · Shop); then “Because trust isn’t a feature you add later. **It’s the product.**” | Beats 25–27 |
| 2:53–3:07 | Close | Giant “Give out a key, not your wallet.”, “Built on Fiber Network, for families who move money across borders.”, butter URL pill **kivo-ashen.vercel.app**, chips (Passkey-secured · Keys with limits · Settles in ≈ 0.2 s on Fiber · Test Dollars only), footnote: “Recorded live on Kivo’s local two-node Fiber testnet (Fiber v0.10.1 on Nervos CKB Testnet). The hosted app runs in Interactive Sandbox. Kivo is a hackathon prototype, not a bank. Test Dollars are demo USD units with no real value.” | Beats 28–29 |

---

## 3. Full voiceover script with timecodes

| Start | Beat | Line |
|---|---|---|
| 0:00.7 | hook1 | Somewhere between "here's my card" and "call me if you need anything," there's a gap. |
| 0:06.0 | hook2 | A traditional transfer to family across borders can take days, and cost around six percent. |
| 0:12.1 | hook3 | And handing over your wallet is still all, or nothing. |
| 0:17.4 | reveal1 | This is Kivo: a passkey-secured family wallet, built on Fiber Network. |
| 0:22.3 | reveal2 | One wallet, many keys. Each key gets its own limit, its own end date, and its own list of who it can pay. |
| 0:29.9 | reveal3 | You keep your wallet. Everyone else gets a key. |
| 0:34.6 | intro | Let's walk through the whole app, end to end, on live Fiber testnet. |
| 0:39.5 | onboard1 | Signing up starts with a passkey. No seed phrase, nothing to download. |
| 0:44.4 | onboard2 | Pick your name and the currency you think in, and Kivo opens a fresh wallet. |
| 0:51.7 | home | Home is your wallet at a glance: balance, active allowances, and all the ways to move money. |
| 0:58.2 | key1 | Open Keys, and give someone an allowance. Set the name, the weekly cap, the most per tap, and an end date. |
| 1:06.0 | key2 | Spend a dollar fifty, and the Policy Layer checks the rules first. Then Fiber settles it in a fraction of a second, with the real payment hash on the receipt. |
| 1:15.6 | key3 | Try twelve dollars, and it's blocked before a cent moves. |
| 1:19.4 | key4 | Freeze the key, and it stops instantly. |
| 1:24.7 | family | Open a family member's wallet right here, or send a link so they can join from their own phone. |
| 1:34.3 | pay1 | To pay, scan a Kivo Code, or tap a link, and say yes with your passkey. |
| 1:39.6 | pay2 | And for family abroad, Send quotes the corridor in both currencies: thirty dollars shows as about forty-eight thousand naira at Kivo's reference rate. |
| 1:49.5 | pay3 | Confirm, and it settles in Test Dollars over Fiber, with both currencies on the receipt. |
| 1:57.5 | fiber0 | Here is the key: Fiber. |
| 1:59.9 | fiber1 | Fiber is a payment channel on Nervos CKB, moving money off-chain in about a second, with zero measured routing fee on the direct channel. |
| 2:09.2 | fiber2 | In live mode, one Test Dollar sits on one test CKB, and every receipt carries the real payment hash from the node. |
| 2:17.4 | fiber3 | Kivo is the rules. Fiber is the settlement. |
| 2:22.6 | every0 | And it's one wallet for every way money moves. |
| 2:25.9 | every1 | A daily budget for an AI agent. Savings one slide away. A test-mode Dollar Card. And a shop that turns your phone into the till. |
| 2:37.0 | trust1 | Only you can move your money, with your passkey and a backup. |
| 2:40.8 | trust2 | And anything still ahead, like real cards, cash-out, or the hosted sandbox, Kivo labels plainly. |
| 2:47.9 | trust3 | Because trust isn't a feature you add later. It's the product. |
| 2:54.3 | close1 | Kivo. Give out a key, not your wallet. Built on Fiber Network, for families who move money across borders. |
| 3:01.8 | close2 | Try it at kivo-ashen dot vercel dot app. |

---

## 4. Honesty notes (what the film claims and does not claim)

- **Live vs hosted.** The walkthrough was recorded on Kivo’s **local two-node Fiber testnet** (`kivo-owner` RPC 8227, `kivo-recipient` RPC 8237, Fiber v0.10.1, channel `ChannelReady`, 1 Test Dollar = 1 test CKB). The hosted link `kivo-ashen.vercel.app` runs in **Interactive Sandbox**; the end card and the Trust scene both say so.
- **Test Dollars** are demo USD units with no real value. The close footnote repeats it.
- **1–3 days and ≈ 6%** are illustrative traditional-remittance figures (shown with “Illustrative … Not a live quote” on screen).
- **The corridor quote** ($30.00 → ≈ ₦48,000 at 1 USD = ₦1,600) is a **reference-rate display**; the payment settles in **Test Dollars over Fiber**. On-screen copy says “Shown at Kivo reference rate” and “Display only. Settles in Test Dollars over Fiber.” The payout rail is labelled “coming soon” on the receipt.
- **Savings, Dollar Card and Shop** are shown as test-mode previews in the carousel; real card issuing, cash out and cross-device sync appear only as Roadmap / coming soon in the Trust scene.
- **What was real in the recording:** every live receipt shown came from the local Fiber nodes. Hashes include `0xc4794581…0d9c72e` ($1.50, Sam’s key → Campus Cafe, 391 ms), `0xddc61cda…f94fd3` ($30.00, Wallet → Ada, 346 ms) and `0x99d346e0…7d9f30` ($1.50, Sam’s key → Campus Cafe, 969 ms). The Fiber scene’s channel card read `Your side 225.65 CKB · Other side 174.35 CKB · In channel 400.00 CKB` from `/api/fiber/status` at render time, and the receipt card used the first recorded live receipt.
- **Nothing is described as live if it is not.** Refusals ($12.00 over the cap, frozen key) moved $0.00 and are shown as red Policy Layer refusals on the Keys page.

---

## 5. How it was produced

- **Script and timing:** 29 voice beats generated one at a time with character-level timestamps, then placed on a 187.4 s timeline (`kivo-demo/build_timeline.py`), giving exact caption and scene timing.
- **Voice:** ElevenLabs `eleven_multilingual_v2`, voice **Sarah** (`EXAVITQu4vr4xnSDxMaL`), settings: stability 0.5, similarity 0.8, style 0.1, speaker boost on, speed 1.0.
- **Music:** `kivo-demo/make_music.py` synthesizes the full bed with numpy (no samples): 86 BPM, Cmaj9–Am9–Fmaj9–G6/9 loop, felt-piano arpeggio, pad, soft kick and shaker, sparse bells, and a sub drone for the Fiber scene; mixed at −15.5 dB under the voice.
- **Spec-ad scenes (`hook`, `reveal`, `fiber`, `every`, `trust`, `close`):** hand-built HTML/CSS/JS in `kivo-demo/film/scenes/` using Manrope and JetBrains Mono in Kivo’s palette, recorded at 1920×1080 in headless Chromium (DPR 2 supersampled, 25 fps) and trimmed from a slate.
- **Walkthrough chapters (`onboard`, `keys`, `family`, `pay`):** a branded stage (`kivo-demo/film/walk.html`) frames the real app in an iframe with a visible tap cursor and click ripple injected into the app, a teaching rail that changes phase with the narration, and the live captions. Playwright drives the real UI in real time; a virtual WebAuthn authenticator supplies the passkey create/assert gestures. Wallet seeds were produced by the real UI (`capture_states.mjs`): onboarding Amara, $100 faucet, Sam’s allowance key, one live $1.50 spend, two refusals, Ada contact.
- **Assembly:** each scene is rendered to H.264 CRF 16, concatenated, and muxed with the voice master (loudnorm to −16 LUFS) and music (AAC 192 kbps, stereo 48 kHz).
- **Source on this machine:** `C:\dev\kivo-demo\` (film sources under `film/`, drivers under `scripts/`, raw and clipped recordings under `raw/` and `clips/`, voice stem plus per-beat audio under `voice/`).

## 6. Ready-to-post caption

> Family money shouldn’t be all or nothing.
>
> Meet Kivo: a passkey-secured family wallet on Fiber Network. Give Sam an allowance with a $10 per-tap limit. Watch the Policy Layer block a $12 spend before a cent moves. Send $30 across borders, settled in Test Dollars over Fiber in about a third of a second, with the real payment hash on the receipt.
>
> Kivo is the rules. Fiber is the settlement.
>
> 3-minute walkthrough: kivo-ashen.vercel.app (hosted demo runs in Interactive Sandbox; the film was recorded live on Kivo’s local two-node Fiber testnet; Test Dollars are demo units).
