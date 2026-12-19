# Kivo, Product & Technical Requirements Document (PRD + TRD)

> **Status note (19 Dec 2026):** requirements document from the build sprint, kept for history. Current implementation notes that supersede anything below: the hosted demo runs in Interactive Sandbox; live Fiber runs on two local `fnn` v0.10.1 testnet nodes; `/api/fiber/pay` accepts intent only and reads policy state from the sealed `kivo_session` cookie; live dispatch requires an owner-authorized session; every live payment settles to the single configured recipient node (multi-payee routing is roadmap). See the README and `evidence/README.md` for verified claims.

## 1. Product Requirements (PRD)

### 1.1 Core User Flows & Acceptance Criteria

| ID | Feature | User Story | Acceptance Criteria |
|---|---|---|---|
| **F1** | **WebAuthn Passkey Auth** | As a user, I want to unlock Kivo with Face ID, Touch ID, or Windows Hello without seed phrases. | Uses browser WebAuthn (`ES256` / `secp256r1`) to create/authenticate a passkey. Includes a frictionless **"Continue with Demo Passkey"** button for judges on unsupported browsers. Documents platform passkey sync + backup passkey recovery roadmap. |
| **F2** | **Local Currency Display** | As a sender or dependent, I want to view amounts in the currency I think in. | Supports `USD`, `NGN`, `KES`, `IDR`, `EUR`, `GBP` with reference rates. Clearly labels underlying testnet units as **Test Dollars (Demo USD units)** backed by Fiber testnet assets (`CKB`/`cWBTC`). |
| **F3** | **Built-In Test Dollars Faucet** | As a judge, I want to fund my demo wallet in one tap without external faucets. | Dedicated `/faucet` screen credits Test Dollars (Demo USD units) and logs a receipt. In Live Local Fiber mode, reflects real local channel balance; in Sandbox mode, credits simulated channel capacity. |
| **F4** | **Wallet Rules (Settings)** | As a wallet owner, I want to set my own global spending rules in Settings. | Dedicated **Wallet Rules** panel in `Me` (and linked from `Keys`): (1) Global Max Per-Tap Ceiling (`$X`), (2) Default Weekly Allowance Cap (`$Y`), (3) Require Passkey Re-Verify Above (`$Z`), (4) **Panic Switch: Freeze All Keys**, (5) Allowed Spend Categories / Payee Restriction toggle. All rules actively govern payments and allowance checks. |
| **F5** | **Family Allowance Keys (Hero)** | As a sender, I want to give a family member a capped weekly allowance with a per-tap limit, end date, and 1-tap Freeze. | Create key (Recipient Name, Weekly/Daily Limit, Max Per Tap, End Date, Optional Allowed Payees). Includes **"Test Dependent Spend"** simulator on the key detail card: (a) spend inside cap -> succeeds & triggers Fiber payment + receipt; (b) spend above per-tap/weekly/global rule -> **refused with exact rule reason**; (c) spend while frozen -> **refused**. |
| **F6** | **Delegated Agent Key (Secondary)** | As a builder, I want to issue a capped spending key to an AI agent under the same Keys model. | Clean secondary key type (`New Agent Key`) with daily cap, max per request, and 1-tap Freeze + single test spend button. Kept compact so Family Allowances remains the focal point. |
| **F7** | **Everyday Send & Receive (`Pay`)** | As a user, I want to pay a friend or scan/share a QR code from the same balance. | Center `Pay` tab supports **Send** (quick contacts, handle, or paste Fiber invoice) and **Receive** (personal QR + copyable Fiber invoice). Respects global Wallet Rules (e.g., prompts passkey confirmation above owner's threshold). |
| **F8** | **Activity & Verifiable Receipts** | As a user, I want transparent receipts with real latency, fee, and payment hash. | Chronological feed filterable by `All`, `My Spend`, `Allowances`, and `Refused Attempts`. Tapping any settled item opens a Receipt Modal showing **actual measured settlement time**, **actual routing fee**, remaining balance, Fiber payment hash, and `Live Fiber Testnet` vs. `Interactive Sandbox` badge. |

---

## 2. Technical Requirements (TRD)

### 2.1 Honest Enforcement Architecture (Critical)
Kivo strictly separates **on-chain/channel exposure bounds** from **application-level policy enforcement**:

```text
[Kivo Mobile-First Next.js UI]
        │
        ├──► WebAuthn Passkey (Face ID / Touch ID / Windows Hello, secp256r1)
        │
        └──► Policy Enforcement Layer (src/lib/policy.ts + /api/fiber/pay)
                   │  Checks BEFORE any Fiber payment is dispatched:
                   │  1. Global Panic Freeze == false
                   │  2. Key status == active (not frozen, not expired)
                   │  3. Amount <= Key maxPerTap AND <= Global maxPerTap
                   │  4. (Key spent + Amount) <= Key periodLimit
                   │  5. Payee allowed (if allowlist enabled)
                   │  ---> If ANY check fails: returns HTTP 403 PolicyRefusal (0 funds moved)
                   │
                   └──► Fiber Payment Dispatch (/api/fiber/*)
                          ├── LIVE MODE (Local fnn RPC or fiber-js WSS):
                          │     - Owner Channel bounds total locked exposure on CKB L1
                          │     - Calls new_invoice (Recipient) -> send_payment (Owner)
                          │     - Measures exact latency (Date.now() delta) & returns real payment_hash
                          │
                          └── SANDBOX MODE (Hosted Vercel fallback, explicitly labeled):
                                - Deterministic Fiber invoice & payment_hash simulator
                                - Enforces the exact same Policy Layer & refusal logic
```

### 2.2 Real Fiber Testnet Constraints & Integration Notes
- **Public Testnet Nodes (`bottle` / `bracer`):** Require minimum channel funding of **500 CKB** or **10 cWBTC** (test UDT; faucet grants 100 cWBTC). V2 channels reserve **100 CKB per side**.
- **Two Supported Live Paths:**
  1. **Local Two-Node `fnn` Setup (Recommended for Demo Video):** Run Node A (Owner, `http://127.0.0.1:8227`) and Node B (Merchant/Recipient, `http://127.0.0.1:8228`) connected via a funded testnet channel. Next.js API routes call `node_info`, `list_channels`, `new_invoice`, and `send_payment` directly.
  2. **Browser WASM (`fiber-js` via WSS):** Documented as the non-custodial production path connecting browser clients directly to public/LSP nodes over WebSockets.
- **CKB Layer-1 Relevance:**
  - Every Fiber channel funding and cooperative/force-close settlement is anchored on **Nervos CKB**.
  - **Roadmap / Stretch:** Anchor a hash of the owner's Wallet Rules & Allowance Policy metadata in a lightweight CKB cell for verifiable auditability, and bind WebAuthn `secp256r1` passkeys directly to CKB lock scripts (following the JoyID pattern).

### 2.3 Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript (strict)
- **Styling:** Tailwind CSS + `lucide-react` + `qrcode.react`
- **Auth:** Native WebAuthn API (`window.PublicKeyCredential`, `alg: -7` / `ES256`) + Demo Passkey fallback
- **State:** React Context (`WalletContext.tsx`) persisted in `localStorage` so rules, keys, balances, and receipts survive page reloads
- **Deployment:** Vercel (hosted demo in clearly labeled Interactive Sandbox Mode) + Localhost (Live Fiber Testnet for video proof)
