# Kivo demo film (4:15): story, script and positioning

A four-minute product film for the CKBoost Fiber Network hackathon: part spec ad, part carousel, part calm end-to-end walkthrough of the real Kivo app, with **Fiber as the key** in both the story and the product, plus the two features that make the product a real family wallet: **a 12-word recovery phrase with encrypted backup/restore** and **Kivo Shop for families with a business back home**.

| File | What it is |
|---|---|
| [kivo-demo.mp4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) | The final film (GitHub Release asset): 4:15 (255.5 s), 1920×1080, 25 fps, H.264 + AAC stereo, 60 MiB |
| [kivo-demo.srt](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt) (also [local copy](../demo/kivo-demo.srt)) | Sidecar captions (also burned into the film on a soft pill) |
| [kivo-demo-poster.png](../demo/kivo-demo-poster.png) | End-card poster: “Give out a key, not your wallet. · kivo-ashen.vercel.app” |
| [kivo-demo-storyboard.jpg](../demo/kivo-demo-storyboard.jpg) | One-sheet storyboard (every 6 seconds) |
| [kivo-demo-voiceover.mp3](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3) | Voiceover-only track for reuse or re-edits (Release asset) |

> **Audit note (19 December 2026).** The film was recorded before the post-audit copy and security pass and is kept as recorded. What changed after it: the landing hero no longer says "Live · Kivo settles on Fiber Testnet" (it says "Testnet build · Hosted demo runs in Interactive Sandbox" with a link to the film); the landing security heading is now "Your device, your passkey, your rules." with an explicit threat-model line; the developer sample is intent-only with a real full live-run hash and `recipientMode`; and the live payment path now requires an owner-authorized session, with every live-mode payment settling to the single configured recipient node (the payee is a policy label, not a routed destination). The film's Trust line ("Only you can move your money") is a statement of product intent, not a claim about the hosted sandbox. Use the corrected wording from [POSITIONING.md](POSITIONING.md) in new copy.

- **Voice:** calm American female narrator (ElevenLabs `eleven_multilingual_v2`, voice **Sarah**: mature, reassuring, confident), 39 beats, 587 words, 197.8 seconds of speech placed on a 255.5 second timeline.
- **Music:** warm original bed synthesized for the film (86 BPM, felt-piano arpeggio, soft pad, light shaker and kick, sparse bells, sub drone under the Fiber scene), mixed 15.5 dB under the voice. No licensed music.
- **Footage:** the six walkthrough chapters (`onboard`, `keys`, `family`, `pay`, `shop`, `recover`) are the **real Kivo app**, recorded live against the local two-node Fiber testnet (Fiber v0.10.1, `kivo-owner` / `kivo-recipient`, channel `ChannelReady`), inside a branded phone stage with a visible tap cursor, teaching rail, step bars 01–06 and captions. `hooks`, `reveal`, `fiber`, `every`, `trust`, `close` are hand-built motion-graphics scenes in Kivo’s brand.
- **Loudness:** −15.9 LUFS integrated, −2.8 dBTP true peak.
- **No em dashes** in the script, captions or on-screen copy.

---

## 1. The story: problem → product → Fiber → proof → trust

**Positioning in one line:** *Kivo is a passkey-secured family wallet on Fiber Network. Give out a key, not your wallet.*

| Act | Time | What the audience learns | Why it lands |
|---|---|---|---|
| **1. The gap (problem)** | 0:00–0:17 | Family money is still all or nothing. “Here’s my card” hands over everything; “call me if you need anything” hands over nothing; traditional cross-border transfers take days and cost around six percent. | Starts with a human truth, not a feature list. The quote cards and “all, or nothing” frame Kivo’s whole reason to exist. |
| **2. The idea (product reveal)** | 0:17–0:34 | This is Kivo: a passkey-secured family wallet on Fiber Network. One wallet, many keys: each key has its own limit, end date and list of who it can pay. You keep your wallet; everyone else gets a key. | The product model in one visual: Amara’s wallet + three doors (Sam’s allowance, Claude the agent, the till phone). |
| **3. Step 01 · Create your wallet, then back it up** | 0:34–1:04 | Signing up starts with a passkey. Then, before the wallet opens, Kivo hands you a **12-word recovery phrase** and the **encrypted backup file** it unlocks: “Lose your phone, keep your wallet.” | Backup is part of onboarding, not a settings page nobody visits: every new wallet is shown its recovery kit on day one. |
| **4. Step 02 · Keys with limits** | 1:04–1:37 | Home at a glance; give Sam an allowance ($30/week, $10/tap, end date); **Policy Layer passes $1.50 and Fiber settles it live** with the real hash on the receipt; $12 is **blocked before a cent moves**; freezing stops the key instantly. | The core loop: rules first, Fiber second, refusals that move $0.00. |
| **5. Step 03 · Family** | 1:37–1:46 | Open Sam’s wallet right here (scoped view, no owner balance), or invite via link so family can join from their own phone. | Shows Kivo is a household wallet, not a single-user app. |
| **6. Step 04 · Pay across borders** | 1:46–2:10 | Pay by Kivo Code; Send quotes the corridor in both currencies: $30 → **≈ ₦48,000** at Kivo’s reference rate; confirm with a passkey; live settlement with a **dual-currency receipt** and payout details on file. | The corridor is the emotional cross-border moment, settled in Test Dollars over Fiber. |
| **7. Step 05 · Kivo Shop: the phone is the till** | 2:10–2:44 | **For families with a business back home**: open **Blos shop** with limits per sale ($25) and per day ($100); ring up a **$12.50** sale in a tap; **pair a staff phone** with a one-time code + QR and tighter limits ($20/sale, $25/day); **open a stall link** so customers can order and pay from their phone; sales land in the **shop balance** and **withdraw to Kivo** whenever you like. | Extends the story from sending money home to running the family business there: same wallet, one more way to earn into it. Clearly framed as a test shop. |
| **8. Step 06 · Recovery: lose your phone, keep your wallet** | 2:44–3:05 | A new phone starts empty. On **Restore**: enter the 12 words, load the encrypted backup file, **unlock the backup** to preview the wallet (Amara, same address, $100.00, Sam + Claude), then **create a new passkey** for this device. **Same address, same balance, same keys.** | Proves the backup phrase is real: the wallet actually comes back on a fresh device, with its own new passkey. |
| **9. Fiber is the key (the turn)** | 3:05–3:30 | Here is the key: Fiber. A payment channel on Nervos CKB moving money off-chain in about a second, with a $0.00 measured routing fee on the direct channel. In live mode **1 Test Dollar = 1 test CKB**, and every receipt carries the **real payment hash from the node**. **Kivo is the rules. Fiber is the settlement.** | Reframes Fiber as the hero ingredient: the reason a family allowance feels instant. Live channel numbers and the real receipt hash come from the recording itself. |
| **10. Every way money moves (carousel)** | 3:30–3:44 | One wallet for more than allowances: AI agent budget, savings one slide away, a test-mode Dollar Card, and a shop that turns your phone into the till. | Brand-color carousel advancing sentence by sentence, tagged “test-mode previews”. |
| **11. Trust (the values)** | 3:44–4:02 | Only you can move your money (passkey + backup). Anything still ahead is labelled plainly: Roadmap, Interactive Sandbox, Test mode. “Because trust isn’t a feature you add later. It’s the product.” | Pre-empts “what is real?” and turns honesty into a brand asset. |
| **12. Close** | 4:02–4:15 | Kivo. Give out a key, not your wallet. Built on Fiber Network, for families who move money across borders. Try it at kivo-ashen.vercel.app. | Lands the slogan, Fiber, the audience and the link with the honesty footnote. |

**Why Fiber is “the key” in the story, not a footnote:** the problem is that family money is slow and all-or-nothing. Kivo solves the *rules* side (who may spend what, where, until when; who may take payments at the till), and Fiber solves the *money* side (instant, off-chain, near-zero-cost settlement on CKB). The film says it out loud: **“Kivo is the rules. Fiber is the settlement.”** Every live receipt is badged **Live Fiber Testnet** with a real payment hash returned by the node.

---

## 2. Beat sheet (what is on screen)

| Time | Beat | On screen | Voiceover |
|---|---|---|---|
| 0:00–0:17 | Hook | Paper background, quote cards “here’s my card.” / “call me if you need anything.”, black “the gap” pill; then “Sending money home is still slow. And it costs.” with carousel cards **1–3 days** (butter) and **≈ 6%** (orange), footnote “Illustrative … Not a live quote”; then “Handing over your wallet is still **all, or nothing.**” with an ink “All of it” card and a dashed “Or nothing” card | Beats 1–3 |
| 0:17–0:34 | Reveal | Kivo logo, “Give out a key, not your wallet.”, chips (Passkey-secured, **12-word backup phrase**, Settles on Fiber), checks; right: ink “Amara’s wallet” chip + **Sam** butter ($30/week, $10/tap, ends Dec 31, 2026, can pay Campus Cafe, Mia’s Bakery), **Claude** lime ($20/day, $5 max per payment), **Till phone** teal ($25/sale, $25/day, takes payments only); butter tag “Everyone else gets a key” | Beats 4–6 |
| 0:34–1:04 | Step 01 · Create your wallet + back up | Landing → **Create my wallet** → form → type **Amara** → **Create with my passkey** → **Back up your wallet** screen: *“Lose your phone, keep your wallet.”* with the 12 numbered words → **Download backup** (real encrypted file), **Copy phrase**, **Copy backup code instead** → **I’ve saved my recovery phrase** → Home ($0.00). Rail phases: “The whole app, end to end.” → “A wallet in three taps.” (Passkey first card) → “Lose your phone, keep your wallet.” (recovery kit card: 12 words · BIP39, backup file AES-256-GCM, unlocked by phrase + file) | Beats 7–11 |
| 1:04–1:37 | Step 02 · Keys with limits | Home ($100.00, Live Fiber Testnet) → **Keys** → **Give an Allowance** → **Sam (Uni Brother)** → **Create key** → **Spend $1.50** → live receipt (hash, fee, latency) → **Done** → **Try $12.00** → red “Blocked: Exceeds … $10.00 max per tap” → **Freeze** → **Spend $1.50** → red “Blocked: … key is frozen”. Rail: Home glance (Fiber channel ≈ 0.2 s, $0.00 measured fee) → Sam’s rules card → “Checked first. Settled on Fiber.” → “Blocked before a cent moves.” → “One switch. It stops.” | Beats 12–16 |
| 1:37–1:46 | Step 03 · Family | Keys → **Open Sam’s wallet** → dependent wallet (own allowance, Scan to pay, Overseen by Amara) → scroll → **Back to Amara’s wallet** → Keys → **Invite via link** sheet (QR, link, Share / Copy, on-this-browser / on-another-device notes). Rail: “Family, by key.” with scoped-wallet card | Beat 17 |
| 1:46–2:10 | Step 04 · Pay across borders | Pay → Scan → demo Kivo Code **Campus Cafe $1.50** → **Pay $1.50 from Sam’s key** → live receipt → **Send** tab → **Ada · Lagos (NGN)** → type **30** → quote **≈ ₦48,000** (1 USD = ₦1,600) → scroll to fee strip + payout details (GTBank · •••• 6789) → **Send $30.00 → ₦48,000** → passkey sheet **Confirm $30.00 to Ada** → **Confirm with Passkey** → live receipt with **CROSS-BORDER CORRIDOR USD → NGN** band, $30.00 → ₦48,000, green Live Fiber Testnet banner, real hash, settlement ms → scroll receipt. Rail: “Scan. Tap. Paid.” → “Across borders, in two currencies.” → “One passkey. Settled.” | Beats 18–20 |
| 2:10–2:44 | Step 05 · Kivo Shop | `/shop` landing → **Open my shop** sheet → name **Blos shop** → workspace Today ($0.00, checklist) → **Charge** tab → keypad **12.50** → **Charge $12.50** → receipt **Shop sale recorded +$12.50** (Shop · test (simulated)) → **Done** → **More → Terminals → Pair a phone** → limits **$20/sale, $25/day** → **Create pairing code** → sheet “Pair Sam’s phone” with **6-character code + QR** (“Works once, for 09:xx”) → close → **Stall** tab → **Open a stall** → **Open my stall** → stall page with stall link + QR → **Today** ($12.50 taken, shop balance $12.50, 2 of 4 set up) → **Withdraw to Kivo** → **Withdraw $12.50 to Kivo balance** → receipt **Shop balance withdrawn +$12.50** → Done. Rail phases: “Your phone is the till.” (Blos shop limits card) → “Pair a phone. Share a stall link.” (terminal card: $20/sale, $25/day, take payments only) → “Sales land in your shop balance.” (shop balance $12.50 → Kivo wallet) | Beats 21–25 |
| 2:44–3:05 | Step 06 · Recovery | Fresh phone on `/restore`: **“Lose your phone, keep your wallet.”** → type the 12-word phrase (live checksum check passes) → choose backup file (`kivo-backup-amara.kivo.txt`, hint “Backup for Amara · 0x… · same address”) → **Unlock my backup** → **Backup unlocked** preview: Amara, same address, **$100.00** balance, **2** keys, **1** receipt → **Create my passkey & restore wallet** → Home restored at **$100.00** with Sam + Claude, toast “Welcome back, Amara”. Rail phases: “Lose your phone, keep your wallet.” (recovery kit card) → “Same wallet. New passkey.” (restored wallet card: Amara, same as before, $100.00 Test Dollars, Sam + Claude) | Beats 26–28 |
| 3:05–3:30 | Fiber is the key | Ink scene: “Here is the key · **Fiber.**” → “One channel. Off-chain. Instant.” with **kivo-owner** / **kivo-recipient** nodes, channel line and traveling sparks, stat cards **≈ 0.2 s**, **$0.00** measured fee, **1 channel** on Nervos CKB testnet → “**1 Test Dollar = 1 test CKB**” + live channel card (Your side **179.65 CKB** · Other side **220.35 CKB** · In channel **400.00 CKB**, ChannelReady) + **Live receipt** card (−$1.50, hash `0xc4794581…0d9c72e`, $0.00 measured, 0.39 s) → “**Kivo is the rules. Fiber is the settlement.**” with rule pills and Fiber pills | Beats 29–32 |
| 3:30–3:44 | Every way money moves | Heading + chip “Savings · Dollar Card · Shop are test-mode previews”; 4-card carousel: **AI agents** lime, **Savings** orange, **Dollar Card** butter, **Kivo Shop** sky | Beats 33–34 |
| 3:44–4:02 | Trust | “Only you can move your money.” + passkey card + stamp “Kivo never sees your passkey”; “Anything still ahead? Kivo labels it plainly.” with **Roadmap · Coming soon.**, **Hosted demo · Interactive Sandbox.**, **Test mode · Test Dollars.**; then “Because trust isn’t a feature you add later. **It’s the product.**” | Beats 35–37 |
| 4:02–4:15 | Close | Giant “Give out a key, not your wallet.”, URL pill **kivo-ashen.vercel.app**, chips, footnote “Recorded live on Kivo’s local two-node Fiber testnet … The hosted app runs in Interactive Sandbox … Test Dollars are demo USD units with no real value.” | Beats 38–39 |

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
| 0:39.5 | onboard1 | Signing up starts with a passkey. Nothing to download, no app to install. |
| 0:44.5 | onboard2 | Pick your name and the currency you think in, and Kivo opens a fresh wallet. |
| 0:49.7 | backup1 | Next, Kivo gives you a twelve-word recovery phrase. Write it down, then download the encrypted backup file it unlocks. |
| 0:57.2 | backup2 | Lose your phone? Those two bring your wallet back on a new phone. |
| 1:04.4 | home | Home is your wallet at a glance: balance, active allowances, and all the ways to move money. |
| 1:11.0 | key1 | Open Keys, and give someone an allowance. Set the name, the weekly cap, the most per tap, and an end date. |
| 1:18.8 | key2 | Spend a dollar fifty, and the Policy Layer checks the rules first. Then Fiber settles it in a fraction of a second, with the real payment hash on the receipt. |
| 1:28.3 | key3 | Try twelve dollars, and it's blocked before a cent moves. |
| 1:32.2 | key4 | Freeze the key, and it stops instantly. |
| 1:37.4 | family | Open a family member's wallet right here, or send a link so they can join from their own phone. |
| 1:47.0 | pay1 | To pay, scan a Kivo Code, or tap a link, and say yes with your passkey. |
| 1:52.3 | pay2 | And for family abroad, Send quotes the corridor in both currencies: thirty dollars shows as about forty-eight thousand naira at Kivo's reference rate. |
| 2:02.2 | pay3 | Confirm, and it settles in Test Dollars over Fiber, with both currencies on the receipt. |
| 2:10.1 | shop0 | And for families with a business back home, Kivo turns a phone into the till. |
| 2:16.4 | shop1 | Set limits per sale and per day, then ring up a sale in a tap. |
| 2:22.6 | shop2 | Pair a staff phone, with its own tighter limits. |
| 2:29.3 | shop3 | Or open a stall link, so customers can order and pay from their phone. |
| 2:36.2 | shop4 | Every sale lands in your shop balance, and you withdraw it to Kivo whenever you like. |
| 2:44.9 | rec0 | What if your phone is lost? Kivo already planned for that. |
| 2:48.8 | rec1 | Open Restore on a new phone, enter your twelve words, and load the backup file. |
| 2:54.1 | rec2 | Unlock it to preview the wallet, then add a new passkey for this device. Same address, same balance, same keys. |
| 3:05.6 | fiber0 | Here is the key: Fiber. |
| 3:08.0 | fiber1 | Fiber is a payment channel on Nervos CKB, moving money off-chain in about a second, with zero measured routing fee on the direct channel. |
| 3:17.3 | fiber2 | In live mode, one Test Dollar sits on one test CKB, and every receipt carries the real payment hash from the node. |
| 3:25.5 | fiber3 | Kivo is the rules. Fiber is the settlement. |
| 3:30.7 | every0 | And it's one wallet for every way money moves. |
| 3:34.0 | every1 | A daily budget for an AI agent. Savings one slide away. A test-mode Dollar Card. And a shop that turns your phone into the till. |
| 3:45.1 | trust1 | Only you can move your money, with your passkey and a backup. |
| 3:48.9 | trust2 | And anything still ahead, like real cards, cash-out, or the hosted sandbox, Kivo labels plainly. |
| 3:56.0 | trust3 | Because trust isn't a feature you add later. It's the product. |
| 4:02.4 | close1 | Kivo. Give out a key, not your wallet. Built on Fiber Network, for families who move money across borders. |
| 4:10.0 | close2 | Try it at kivo-ashen dot vercel dot app. |

---

## 4. Honesty notes (what the film claims and does not claim)

- **Live vs hosted.** The walkthrough was recorded on Kivo’s **local two-node Fiber testnet** (`kivo-owner` RPC 8227, `kivo-recipient` RPC 8237, Fiber v0.10.1, channel `ChannelReady`, 1 Test Dollar = 1 test CKB). The hosted link `kivo-ashen.vercel.app` runs in **Interactive Sandbox**; the end card and the Trust scene both say so.
- **Test Dollars** are demo USD units with no real value. The close footnote repeats it.
- **1–3 days and ≈ 6%** are illustrative traditional-remittance figures (shown with “Illustrative … Not a live quote” on screen).
- **The corridor quote** ($30.00 → ≈ ₦48,000 at 1 USD = ₦1,600) is a **reference-rate display**; the payment settles in **Test Dollars over Fiber**. On-screen copy says “Shown at Kivo reference rate” and “Display only. Settles in Test Dollars over Fiber.” The payout rail is labelled “coming soon” on the receipt.
- **Recovery phrase & backup.** The onboarding screen shows the real generated 12-word BIP39 phrase and downloads the real AES-256-GCM encrypted backup file (`kivo-backup-amara.kivo.txt`, PBKDF2-SHA256 210,000 iterations). The Recovery chapter is a **real restore on a fresh browser** using that phrase and a backup file from a wallet holding $100.00, Sam’s allowance key and Claude’s agent key; the restored Home shows the same address and balance with a newly registered passkey. Honest limits are in [RECOVERY.md](RECOVERY.md): the phrase and file are both required, the backup is a snapshot, and the phrase lives in the device’s local wallet ledger so it can be re-opened in Me.
- **Kivo Shop is a test shop.** Sales, terminal limits, stall link and the $12.50 withdrawal are simulated Test Dollar ledger movements labelled **Shop · test (simulated)** on the receipt; there is no merchant acquiring partner yet. Phone pairing binds a Family Allowance profile on this browser’s shared ledger (cross-device pairing is coming soon, as noted in the app). The film says “test shop” in the receipt and the rail card.
- **Savings, Dollar Card and Shop** are shown as test-mode previews in the carousel; real card issuing, cash out and cross-device sync appear only as Roadmap / coming soon in the Trust scene.
- **What was real in the recording:** every live receipt came from the local Fiber nodes, and every live payment settled to the single configured recipient node (`kivo-recipient`); payees are policy labels, not routed destinations. Hashes quoted in the film include `0xc4794581…0d9c72e` ($1.50, Sam’s key → Campus Cafe, 391 ms) and `0xddc61cda…f94fd3` ($30.00, Wallet → Ada, 346 ms). The Fiber scene re-read `/api/fiber/status` at render time: `Your side 179.65 CKB · Other side 220.35 CKB · In channel 400.00 CKB`, and the receipt card used the first recorded live receipt ($1.50, 391 ms). Full 64-hex hashes for the audit-quoted runs (including the $1.50 spend in 205 ms, `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e`) are in [evidence/live-runs.md](../evidence/live-runs.md).

---

## 5. How it was produced

- **Script and timing:** 39 voice beats generated one at a time with character-level timestamps, then placed on a 255.52 s timeline (`kivo-demo/build_timeline.py`), giving exact caption and scene timing.
- **Voice:** ElevenLabs `eleven_multilingual_v2`, voice **Sarah** (`EXAVITQu4vr4xnSDxMaL`), settings: stability 0.5, similarity 0.8, style 0.1, speaker boost on, speed 1.0.
- **Music:** `kivo-demo/make_music.py` synthesizes the full bed with numpy (no samples): 86 BPM, Cmaj9–Am9–Fmaj9–G6/9 loop, felt-piano arpeggio, pad, soft kick and shaker, sparse bells, sub drone during the Fiber scene; mixed at −15.5 dB under the voice.
- **Spec-ad scenes (`hook`, `reveal`, `fiber`, `every`, `trust`, `close`):** hand-built HTML/CSS/JS in `kivo-demo/film/scenes/` using Manrope and JetBrains Mono in Kivo’s palette, recorded at 1920×1080 in headless Chromium (DPR 2 supersampled, 25 fps) and trimmed from a slate.
- **Walkthrough chapters (`onboard`, `keys`, `family`, `pay`, `shop`, `recover`):** a branded stage (`kivo-demo/film/walk.html`) frames the real app in an iframe with a visible tap cursor and click ripple injected into the app, a teaching rail that changes phase with the narration, step bars 01–06 and the live captions. Playwright drives the real UI in real time; a virtual WebAuthn authenticator supplies the passkey create/assert gestures. Seeds were produced by the real UI (`capture_states.mjs`): onboarding, faucet, Sam’s allowance key, Ada contact, and a “lost phone” wallet with $100, Sam + Claude keys and a fresh encrypted backup (`make_recover_wallet.mjs`). The onboarding backup download is captured as a real browser download event.
- **Assembly:** each scene is rendered to H.264 CRF 16, concatenated in order (`hook → reveal → onboard → keys → family → pay → shop → recover → fiber → every → trust → close`), and muxed with the voice master (loudnorm to −16 LUFS) and music (AAC 192 kbps, stereo 48 kHz).
- **Source on this machine:** `C:\dev\kivo-demo\` (film sources under `film/`, drivers under `scripts/`, raw and clipped recordings under `raw/` and `clips/`, voice stems under `voice/`).

## 6. Ready-to-post caption

> Family money shouldn’t be all or nothing. And family business shouldn’t stop at borders.
>
> Meet Kivo: a passkey-secured family wallet on Fiber Network. Give Sam an allowance with a $10 per-tap limit. Watch the Policy Layer block a $12 spend before a cent moves. Send $30 across borders, settled in Test Dollars over Fiber in about a third of a second, with the real payment hash on the receipt.
>
> Backed up from day one: every new wallet gets a 12-word recovery phrase and an encrypted backup file. Lose your phone, enter the phrase, and the wallet comes back at the same address with a new passkey.
>
> And for families with a business back home: turn a phone into the till. Set limits per sale and per day, pair a staff phone with tighter limits, open a stall link, and withdraw sales to Kivo whenever you like.
>
> Kivo is the rules. Fiber is the settlement.
>
> 4-minute walkthrough: kivo-ashen.vercel.app (hosted demo runs in Interactive Sandbox; the film was recorded live on Kivo’s local two-node Fiber testnet; every live payment settles to the single configured recipient node; Shop is a test shop and Test Dollars are demo units with no real value).
