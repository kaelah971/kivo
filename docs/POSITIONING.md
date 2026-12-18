# Kivo — Positioning, Messaging & Demo Script

## Positioning Statement
For **diaspora senders and remote earners** who want to support family or students without losing 5–8% to remittance fees or handing over unrestricted access to their wallet, **Kivo** is a **passkey-secured Fiber Network allowance wallet**. Unlike single-purpose payment-link tools or AI API-metering apps, Kivo turns Fiber's near-zero-cost instant off-chain payments into **capped, freezeable weekly allowances** governed by user-defined spending rules.

## Copy & Honesty Guidelines
- **Consumer-first surface:** Speak in human outcomes (*"Give out a key, not your wallet"*, *"Unlock with Passkey"*, *"Freeze with one switch"*).
- **Zero false technical claims:**
  - Never say "Fiber channels enforce weekly/per-tap caps on-chain." Say: *"Your Fiber channel bounds total locked exposure; Kivo's Policy Layer checks your weekly cap, per-tap max, and freeze status before every Fiber payment."*
  - Never call testnet balances "real USD." Label them clearly as **Test Dollars (Demo USD units)** on Fiber Testnet.
  - Never hardcode fake latency or fee numbers. Display **actual measured settlement time (ms/s)** and **actual routing fee** returned by the live testnet receipt (or clearly labeled Sandbox Mode).
- **No risky absolutes:** Avoid claiming "nobody else built this." Focus on Kivo's clear differentiation as a consumer family-allowance & rules wallet.

## Core Pitch Copy

### 1-Sentence Pitch
> **Kivo** is a passkey-secured Fiber Network wallet where you set your own spending rules and give family members (or AI agents) capped, freezeable allowances instead of your wallet.

### 3-Sentence Pitch (Quest 3 Subtask 1)
> **Kivo** is a passkey-secured allowance wallet on Nervos Fiber Network built for cross-border families and everyday spending. Because traditional remittance fees force senders into risky monthly lump sums, Kivo uses Fiber's near-zero-cost instant off-chain payments to make daily and weekly micro-allowances viable—letting owners set custom spending rules, issue capped keys (e.g., $30/week, $10 max per tap), and freeze access with one switch. Combined with local currency display (NGN, KES, IDR, GBP, EUR, USD), instant receipts, and a secondary Agent Key option, Kivo delivers a practical consumer product that directly depends on Fiber's Layer-2 payment rails.

## Social / Launch Post Template (X / Telegram)
```text
Built Kivo for the Fiber Network Product Hackathon.

Sending money home shouldn't cost 7% in fees—and shouldn't force you to send one risky monthly lump sum.

Kivo is a passkey-secured wallet on Fiber Network:
- Unlock with Face ID / Touch ID / Windows Hello (no seed phrases)
- View Test Dollars in NGN, KES, IDR, GBP, EUR, or USD
- Set your own Wallet Rules (per-tap limits, passkey checks, panic freeze)
- Issue capped Family Allowance Keys ($30/week, $10 max per tap, 1-tap Freeze)
- Plus a secondary capped key for AI agents

Try the live demo (built-in Test Dollars faucet, no setup): [VERCEL_LINK]
Full 2.5-min demo showing live Fiber payment + rule refusals: [VIDEO_LINK]
```

## 2.5-Minute Demo Video Script (Quest 3 Subtask 2)
> **Goal:** Execute one unforgettable, tight flow that directly proves Functional Completeness, UX, Fiber Relevance, and Policy Enforcement.

1. **0:00–0:25 — Passkey Unlock & Fund:**
   - Open Kivo on mobile viewport. Tap **Unlock with Passkey** (show real Face ID / Touch ID prompt; note the Demo Passkey fallback for judges).
   - Switch display currency (`NGN` <-> `USD` <-> `IDR`).
   - Show the Fiber node status badge (`Live Fiber Testnet` when running locally) and tap **+ Add Test Dollars** to fund the demo balance.
2. **0:25–0:50 — Set Wallet Rules & Issue an Allowance Key:**
   - Open **Me -> Wallet Rules** briefly to show owner-configurable guardrails (default per-tap ceiling, passkey re-auth threshold, Panic Freeze).
   - Open **Keys -> Give an Allowance**. Create a key for **Sam (Uni Brother)**: `$30.00/week`, `$10.00 max per tap`, end date Dec 31.
3. **0:50–1:40 — The Hero Enforcement Proof (Allow -> Refuse -> Freeze):**
   - Tap **Simulate Sam's Spend** (dependent view):
     1. **Inside cap (`$1.50` — Lunch):** Passes Kivo's Policy Layer -> dispatches real Fiber off-chain payment -> instant receipt pops up showing **real measured latency**, **actual routing fee**, and **verifiable Fiber payment hash**.
     2. **Over per-tap cap (`$12.00` — Sneakers):** Immediately **REFUSED** by Kivo's Policy Layer (*"Blocked: exceeds $10.00 per-tap rule"*). Zero Fiber payment sent.
     3. **One-Tap Freeze:** Owner flips **Freeze** ON -> Sam tries **`$1.00` (Water)** -> immediately **REFUSED** (*"Blocked: key is frozen"*).
4. **1:40–2:05 — Everyday P2P Pay & Secondary Agent Key:**
   - Tap center **Pay** button to send `$2.00` to a saved contact (`Ada`) -> instant receipt.
   - Briefly show the secondary **New Agent Key** card under **Keys** (`$10/day, $2 max/tx`) without stealing focus from the family allowance hero.
5. **2:05–2:30 — Honest Architecture & Close:**
   - Show the live local Fiber testnet logs (`send_payment` / payment hash) and clearly state what is live on local Fiber Testnet vs. Interactive Sandbox on Vercel, plus the CKB anchoring & corridor-first GTM roadmap.
