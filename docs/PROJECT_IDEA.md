# Kivo — Project Idea, Market Thesis & Compliance Overview

## One-Line Summary
**Kivo** is a passkey-secured Fiber Network wallet for cross-border family allowances and everyday spending—letting senders fund one dollar-denominated balance, set custom spending rules, and issue capped, freezeable spending keys to dependents or AI agents.

## The Problem
Millions of diaspora workers and remote earners send money home every month to support siblings at university, parents, or household dependents across corridors like UK/US -> Nigeria, Kenya, and Indonesia. Today's rails force two painful compromises:
1. **Fixed Fees Force Lump Sums:** Remittance providers and wires charge **5–8% in combined fees and FX spreads**. Because small frequent transfers are uneconomic, senders wire one large monthly lump sum—leading to rapid overspending, zero visibility, and stressful mid-month top-up requests.
2. **Sharing Access Means Unlimited Risk:** Handing over a debit card, bank login, or traditional crypto wallet gives the recipient unrestricted access to the sender's entire balance.
3. **Crypto UX Friction:** Seed phrases, gas tokens, and slow Layer-1 confirmations make mainstream family adoption unrealistic.

## The Solution
Kivo pairs a consumer-simple **WebAuthn Passkey** wallet (Face ID, Touch ID, Windows Hello—no seed phrases) with **Nervos Fiber Network's** fast, low-cost off-chain payment channels:
- **View in the Currency You Think In:** Underlying testnet balances use **Test Dollars (Demo USD units)** backed by Fiber testnet assets (`CKB` / `cWBTC` UDT), displayed in **NGN, KES, IDR, GBP, EUR, or USD** at reference rates.
- **Hero Feature — Programmable Family Allowances ("Give Out a Key, Not Your Wallet"):** Issue a scoped allowance key to a family member or student (e.g., `$30/week`, `$10 max per tap`, end date, optional payee rules). They pay `$1.50` for lunch or `$3.50` at a local shop directly from the sender's Fiber channel. Any spend over `$10` is immediately refused; toggling **Freeze** blocks further spending instantly.
- **User-Configurable Wallet Rules (Settings):** Owners control global safety rules in-app—default per-tap ceiling, passkey re-verification threshold (e.g., confirm with biometrics above `$25`), default weekly cap for new keys, and a one-tap **Panic Freeze All Keys** switch.
- **Everyday Send & Receive:** Pay friends or scan a QR code directly from the same balance, with instant verifiable receipts showing **actual measured settlement latency** and the **Fiber payment hash**.
- **Secondary Key Type — Delegated Agent Key:** Using the exact same policy architecture, owners can also issue a capped spending key for an autonomous AI agent (e.g., `$10/day`, `$2 max per call`), kept cleanly as a secondary option under the **Keys** tab so Family Allowances remains the hero.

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
- **Corridor-First GTM:** Launch with one tight wedge—**university students and young diaspora earners** (e.g., Nigerian students in Lagos/Abuja receiving weekly allowances from siblings abroad)—partnering with campus fintech ambassadors and licensed regional fiat on/off-ramp providers rather than attempting a global launch on day one.
- **Bottom-Up Market Sizing (Assumptions for Quest 2):**
  - **TAM:** Global personal remittances to low- and middle-income countries (~$650B+/year; World Bank).
  - **SAM:** Digital-first diaspora & student allowance corridors into Nigeria, Kenya, and Indonesia (~$35B+ annual inflows across these three markets).
  - **SOM (Year 1–2):** 10,000 active sender-dependent pairs in the UK/US -> Nigeria & Indonesia corridors averaging $200/month in allowances = **$24M annualized payment volume**.

## Revenue Model (Consistent with $0.00 Per-Tap UX)
Kivo never charges per-tap fees on everyday allowance spending. Revenue comes from:
1. **Sender Top-Up / FX Conversion Spread (0.5%–0.9%):** Charged transparently when the sender funds their balance from fiat via regulated on-ramp partners (still 5–10x cheaper than traditional 5–8% remittance rails).
2. **Off-Ramp / Merchant Partner Revenue Share:** Referral/liquidity share with licensed local off-ramp and merchant checkout partners.
3. **Kivo Plus Family Plan ($3.99/month, Roadmap):** Unlimited allowance keys, automated weekly allowance top-ups, multi-device guardian recovery, and monthly spending digests. No token-incentive reliance.

## Security, Regulation & Risk Analysis (Quest 2 Reference)
- **Money Transmission & KYC/AML:** Kivo does not act as an unlicensed money transmitter. In production, fiat on/off-ramps, KYC/AML, and sanctions screening are handled by licensed corridor partners (e.g., regulated EMI/MSB partners in UK/US; licensed PSPs/VASPs in Nigeria/Indonesia) with strict tiered allowance limits.
- **Custody Model:** Funds sit in the owner's Fiber channel (bounding total exposure). In the hackathon prototype, the owner's local/sandbox node holds channel keys and enforces policy rules prior to `send_payment`; production moves toward non-custodial client-side signing (`fiber-js` WASM + CKB `secp256r1` lock scripts) and verifiable CKB policy cells.
- **Payment Finality & Disputes:** Fiber payments are final with no card chargebacks. Kivo mitigates accidental/unauthorized spend *preventatively* via per-tap caps, owner-defined Wallet Rules, passkey re-auth above high thresholds, and instant Freeze.
- **Minors, Dependents & Account Recovery:** Allowance keys are scoped spending credentials owned by the adult account holder (who bears KYC responsibility). To solve the "lost phone / zero seed phrase" risk, Kivo relies on synced platform passkeys (iCloud Keychain / Google Password Manager) today, with a production roadmap for secondary backup passkeys and CKB social-guardian recovery.
- **FX Exposure & Liquidity:** Testnet uses labeled demo USD units backed by testnet `CKB`/`cWBTC`. Production relies on regulated USD stablecoin UDTs + dedicated Fiber LSP liquidity (mitigating public testnet node limits such as 500 CKB / 10 cWBTC funding minimums and 100 CKB per-side V2 channel reserves).
- **Privacy of Family Spending Data:** Off-chain Fiber channel payments are not broadcast publicly to Layer 1; Kivo keeps family transaction memos private to the owner and dependent, never exposing household spending patterns on a public ledger.
