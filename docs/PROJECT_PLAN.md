# Kivo, 21-Hour Final Sprint Plan

**Hard Deadline:** Friday, December 18, 2026 at 23:59 UTC (Saturday, Dec 19, 00:59 AM WAT).
**Target Submission Time:** **20:00 UTC** (21:00 WAT), leaving a 4-hour safety buffer.
**Current Clock:** ~01:26 UTC -> ~18.5 hours to target submission (~22.5 hours to hard cutoff).

---

## Step 0: Immediate Check (First 15 Minutes)
- [ ] Confirm **Quest 1 (Registration)** is completed on CKBoost (Telegram handle + email).
- [ ] Note whether you are claiming the **$20 AI tooling allowance** (keep receipt/usage note ready).
- [ ] Unzip `kivo-docs-v2.zip` into your repo's `/docs` folder.

## Step 1: Verify Real Fiber Testnet Path First (Hours 0.5–1.5)
- [ ] Test **local two-node `fnn` v0.10.1** (or `fiber-js` WSS to public testnet node `bottle`/`bracer`).
- [ ] Remember real testnet constraints: **500 CKB or 10 cWBTC** minimum channel funding, **100 CKB per side** V2 channel reserve. Fund via Nervos Pudge Faucet / cWBTC faucet.
- [ ] Confirm one real `new_invoice` + `send_payment` returns a real `payment_hash` and measured latency. *(If public nodes/faucet stall past 45 mins, lock in the dual-mode Sandbox fallback with explicit UI labeling and circle back for live local `fnn` before recording the video.)*

## Step 2: Build the Hero Flow End-to-End (Hours 1.5–6.5)
Feed `docs/BUILD_SPEC.md` and `docs/PRD_AND_TRD.md` to your coding agent and ship in strict priority order:
1. `PasskeyGate` (WebAuthn ES256 + Demo Passkey fallback) + `MobileShell` + `BottomNav`.
2. `WalletContext` + `policy.ts` + `BalanceCard` (local currency display + clearly labeled **Test Dollars**).
3. `/faucet` (1-tap Test Dollars) + `/me/rules` (user-configurable **Wallet Rules** + Panic Freeze).
4. `/keys` (**Family Allowances** hero + interactive Spend Tester: `$1.50` allow -> `$12.00` over-cap refusal -> **Freeze** refusal -> instant `ReceiptModal`).
5. `/pay` (Send to contact/invoice + Receive QR) + `/activity` (Settled + Refused log).
6. Wire `/api/fiber/{status,invoice,pay}` with real `fnn` RPC + automatic Sandbox fallback.

## Step 3: Secondary Agent Key, Polish & Vercel Deploy (Hours 6.5–8.5)
- [ ] Add compact **New Agent Key** option under `/keys` (do not let it overshadow Family Allowances).
- [ ] Deploy to **Vercel** and test every tap on your physical phone over HTTPS (verify Face ID / Touch ID triggers cleanly).
- [ ] Verify every receipt shows measured latency, actual fee, payment hash, and accurate mode badge (`Live Fiber Testnet` vs. `Interactive Sandbox`).

## Step 4: Quick Real User Validation (Hours 8.5–10.5)
- [ ] Share the live Vercel link with **5 real friends/family/students** (diaspora senders or uni students in Lagos/Nairobi/Jakarta).
- [ ] Have them test unlocking, setting a Wallet Rule, creating an allowance, and triggering an over-cap refusal.
- [ ] Capture 3–5 authentic quotes + 1–2 UX tweaks you made based on their feedback for **Quest 2 Subtask 10**.

## Step 5: Record Demo Video (Hours 10.5–12.5)
- [x] Film delivered as the **4:15 demo film v2** (GitHub Release `demo-v2`; script and honesty notes in `docs/DEMO_VIDEO.md`). Positioning and corrected copy rules are in `docs/POSITIONING.md` (the old 2.5-minute script is retired).
- [ ] Show: Passkey unlock -> Wallet Rules -> Issue `$30/week, $10 max/tap` key -> `$1.50` live Fiber payment + real receipt/hash -> `$12.00` refused -> Freeze -> `$1.00` refused -> brief P2P send & Agent Key -> local `fnn` logs.
- [ ] Upload to YouTube (Unlisted) or Loom; verify it plays cleanly in an incognito browser.

## Step 6: Quest 2 & Quest 3 Submissions (Hours 12.5–17.5)
- [ ] **CRITICAL NOSTR RULE:** Keep every CKBoost text submission **plain text and well under 100 KB**. Host all screenshots, architecture diagrams, and video externally on GitHub/YouTube/Loom and paste only the links.
- [ ] Fill all **15 Quest 2 subtasks** in your own direct voice (use the compliance, recovery, enforcement, GTM, and revenue sections in `PROJECT_IDEA.md` as your factual backbone-rewrite naturally, no unedited AI paste).
- [ ] Fill **Quest 3** (3-sentence pitch, video link, hosted Vercel URL + 30-second judge testing steps, honest breakdown of what is live on local Fiber Testnet vs. simulated on Vercel + next steps).
- [ ] Ensure judges have access to the GitHub repo and a clean `README.md`.

## Step 7: Submit by 20:00 UTC & Final QA (Hours 17.5–18.5)
- [ ] Open every submitted URL (Vercel, GitHub, Video, Diagram) in an incognito tab to confirm zero 404s or access blocks.
- [ ] Submit **Quest 2** and **Quest 3** before **20:00 UTC**.
- [ ] Share your demo post in the **Build on CKB Telegram group** and X using `docs/POSITIONING.md`.
