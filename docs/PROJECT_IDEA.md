# Kivo, Project Idea, Market Thesis & Compliance Overview

> **Status and assumptions note (19 December 2026).** This document is the product thesis and planning thesis, not a description of shipped production infrastructure. The hosted demo at https://kivo-ashen.vercel.app runs in **Interactive Sandbox** (deployed from `main` after the audit-fix merge, verified by 9/9 hosted HTTP probes and 61 hosted browser assertions); live Fiber mode runs on two local `fnn` v0.10.1 CKB testnet nodes (post-guard UI run on 2026-12-19 with 3 fresh synthetic test wallets and 3 live $1.50 payments) and, in this build, every live-mode payment settles to the single configured recipient node (the payee is a policy label, not a routed destination; multi-payee routing is roadmap). Testnet is the hackathon's expected environment. **Market sizing, revenue and unit-economics figures below are internal planning assumptions, not measured results or verified market research**; external figures are attributed inline and should be re-checked against the current source before reuse. Kivo has no revenue, no token and no real-money users today; the owner reports a small group of external real testnet users (exact external count and dates were not recorded in the repo; testnet only, no real funds), separately from the 3 synthetic verification test wallets used in the post-guard run.

## One-Line Summary
**Kivo** is a passkey-secured Fiber Network wallet for cross-border family allowances and everyday spending-letting senders fund one dollar-denominated balance, set custom spending rules, and issue capped, freezeable spending keys to dependents or AI agents.

## The Problem
Diaspora workers and remote earners send money home every month to support siblings at university, parents, or household dependents across corridors like UK/US -> Nigeria, Kenya, and Indonesia; remittance flows to low- and middle-income countries remain a household lifeline (IFAD and World Bank, 2025; World Bank Migration and Development / remittances topic: https://www.worldbank.org/en/topic/migrationremittancesdiasporaissues). Today's rails force two painful compromises:
1. **Fixed Fees Force Lump Sums:** Remittance providers and wires charge around **5–8% in combined fees and FX spreads** in the corridors Kivo targets (World Bank Remittance Prices Worldwide, Q3 2025: https://remittanceprices.worldbank.org/; the ~6% figure used in the app preview is an illustrative estimate, not a live quote). Because small frequent transfers are uneconomic, senders wire one large monthly lump sum, leading to rapid overspending, zero visibility, and stressful mid-month top-up requests.
2. **Sharing Access Means Unlimited Risk:** Handing over a debit card, bank login, or traditional crypto wallet gives the recipient unrestricted access to the sender's entire balance.
3. **Crypto UX Friction:** Seed phrases, gas tokens, and slow Layer-1 confirmations make mainstream family adoption unrealistic.

## The Solution
Kivo pairs a consumer-simple **WebAuthn Passkey** wallet (Face ID, Touch ID, Windows Hello-no seed phrases) with **Nervos Fiber Network's** fast, low-cost off-chain payment channels:
- **View in the Currency You Think In:** Underlying testnet balances use **Test Dollars (Demo USD units)** backed by Fiber testnet assets (`CKB` / `cWBTC` UDT), displayed in **NGN, KES, IDR, GBP, EUR, or USD** at reference rates.
- **Hero Feature, Programmable Family Allowances ("Give Out a Key, Not Your Wallet"):** Issue a scoped allowance key to a family member or student (e.g., `$30/week`, `$10 max per tap`, end date, optional payee rules). They pay `$1.50` for lunch or `$3.50` at a local shop directly from the sender's Fiber channel. Any spend over `$10` is immediately refused; toggling **Freeze** blocks further spending instantly.
- **User-Configurable Wallet Rules (Settings):** Owners control global safety rules in-app-default per-tap ceiling, passkey re-verification threshold (e.g., confirm with biometrics above `$25`), default weekly cap for new keys, and a one-tap **Panic Freeze All Keys** switch.
- **Everyday Send & Receive:** Pay friends or scan a QR code directly from the same balance, with instant verifiable receipts showing **actual measured settlement latency** and the **Fiber payment hash**.
- **Secondary Key Type, Delegated Agent Key:** Using the exact same policy architecture, owners can also issue a capped spending key for an autonomous AI agent (e.g., `$10/day`, `$2 max per call`), kept cleanly as a secondary option under the **Keys** tab so Family Allowances remains the hero.

## Why Fiber Network Specifically?
Fixed per-transfer costs on traditional remittance rails (and Layer-1 blockchain gas fees + confirmation times) make daily or weekly **$1–$5 micro-allowances** economically unviable.
**Fiber Network is the enabling primitive:**
- **Near-zero-cost, instant off-chain payments** make frequent everyday allowance taps viable without burning fees on every meal or transit ride.
- **Channel funding & settlement anchored on Nervos CKB (Layer 1)** provides trust-minimized base-layer security and multi-asset (UDT/RGB++) support for future regulated stablecoins.
- **Honest Architecture Boundary:** A Fiber channel bounds *total locked exposure* on-chain, while **Kivo's Policy Enforcement Layer** validates every scoped key's rules (weekly cap, per-tap limit, end date, freeze status, and global wallet rules) *before* dispatching a Fiber payment.

## Differentiation
Unlike single-purpose merchant payment-link tools or AI API-metering wrappers, Kivo is a **consumer-first family spending and allowance wallet** built around recurring human relationships, user-defined safety rules, and everyday micro-payments.

## Target Audience & Corridor-First Go-To-Market
- **Primary Audience:** Diaspora senders and remote earners (ages 24–45) in the UK, US, and Europe supporting students/family in **Nigeria (UK/US -> NGN)** and **Indonesia (SG/MY/US -> IDR)**, plus local parents managing university student allowances.
- **Not For:** Active DeFi traders, yield farmers, or institutional treasury desks.
- **Corridor-First GTM:** Launch with one tight wedge-**university students and young diaspora earners** (e.g., Nigerian students in Lagos/Abuja receiving weekly allowances from siblings abroad)-partnering with campus fintech ambassadors and licensed regional fiat on/off-ramp providers rather than attempting a global launch on day one.
- **Bottom-Up Market Sizing (internal planning assumptions for Quest 2, not verified research):**
  - **TAM (internal assumption):** Global personal remittances to low- and middle-income countries. World Bank reporting has put this above $650B/year; re-check the latest World Bank Migration and Development Brief before quoting a specific figure.
  - **SAM (internal assumption, unverified):** Digital-first diaspora and student allowance corridors into Nigeria, Kenya and Indonesia; the ~$35B+ annual inflows estimate has not been sourced or independently verified.
  - **SOM (internal illustrative arithmetic, Year 1–2):** 10,000 active sender-dependent pairs averaging $200/month in allowances = **$24M annualized payment volume** (10,000 x $200 x 12). This is a planning target, not a forecast or traction.

## Revenue Model (roadmap assumptions; no revenue today)

> None of the revenue below is live. It is a planning model consistent with the $0.00 per-tap UX.

Kivo would never charge per-tap fees on everyday allowance spending. Planned revenue comes from:
1. **Sender Top-Up / FX Conversion Spread (0.5%–0.9%):** Charged transparently when the sender funds their balance from fiat via regulated on-ramp partners (still 5–10x cheaper than traditional 5–8% remittance rails).
2. **Off-Ramp / Merchant Partner Revenue Share:** Referral/liquidity share with licensed local off-ramp and merchant checkout partners.
3. **Kivo Plus Family Plan ($3.99/month, Roadmap):** Unlimited allowance keys, automated weekly allowance top-ups, multi-device guardian recovery, and monthly spending digests. No token-incentive reliance.

## Security, Regulation & Risk Analysis (Quest 2 Reference)
- **Money Transmission & KYC/AML:** Kivo does not act as an unlicensed money transmitter. In production, fiat on/off-ramps, KYC/AML, and sanctions screening are handled by licensed corridor partners (e.g., regulated EMI/MSB partners in UK/US; licensed PSPs/VASPs in Nigeria/Indonesia) with strict tiered allowance limits.
- **Custody Model:** Funds sit in the owner's Fiber channel (bounding total exposure). In the hackathon prototype the two local testnet `fnn` nodes hold channel keys outside this repository; the owner's browser syncs key and rule edits to a sealed server session (`kivo_session`), and the server Policy Layer enforces rules before `send_payment`. There are no owner accounts yet and the hosted demo is sandbox-only. Production moves toward authenticated accounts, server-side policy storage and non-custodial client-side signing (`fiber-js` WASM + CKB `secp256r1` lock scripts) and verifiable CKB policy cells.
- **Payment Finality & Disputes:** Fiber payments are final with no card chargebacks. Kivo mitigates accidental/unauthorized spend *preventatively* via per-tap caps, owner-defined Wallet Rules, passkey re-auth above high thresholds, and instant Freeze.
- **Minors, Dependents & Account Recovery:** Allowance keys are scoped spending credentials owned by the adult account holder (who bears KYC responsibility). In this build, passkeys can sync through the platform password manager and an optional backup passkey can be added; every real wallet also gets a 12-word BIP39 recovery phrase and an AES-256-GCM encrypted backup file that restore the wallet on a new device with a new passkey. CKB social-guardian recovery and on-chain recovery contracts are roadmap.
- **FX Exposure & Liquidity:** Testnet uses labeled demo USD units backed by testnet `CKB`/`cWBTC`. Production relies on regulated USD stablecoin UDTs + dedicated Fiber LSP liquidity (mitigating public testnet node limits such as 500 CKB / 10 cWBTC funding minimums and 100 CKB per-side V2 channel reserves).
- **Privacy of Family Spending Data:** Off-chain Fiber channel payments are not broadcast publicly to Layer 1; Kivo keeps family transaction memos private to the owner and dependent, never exposing household spending patterns on a public ledger.
