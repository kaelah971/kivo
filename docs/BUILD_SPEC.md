# Kivo, Complete Coding Agent Build Spec (v2: Allowances, Keys & Wallet Rules)

> **Historical note (19 Dec 2026):** this is the early sprint build spec, kept for history. Where it conflicts with the current code or README, the code and README win. In particular, `POST /api/fiber/pay` now accepts intent fields only (`amountUsd`, `payee`, optional `memo`, optional `keyId`); policy state (`key`, `rules`, `ownerBalanceUsd`, spent totals, `kind`, freeze, expiry) is loaded from the sealed `kivo_session` cookie issued by `/api/wallet/session`, live dispatch requires an owner-authorized session (`KIVO_LIVE_API_TOKEN`), and the hosted demo runs in Interactive Sandbox.

> **Instructions for Coding Agent:** Build **Kivo**, a mobile-first Next.js 15 (App Router, TypeScript, Tailwind CSS) consumer allowance wallet powered by Nervos Fiber Network. Render inside a centered `max-w-[430px]` dark fintech shell on desktop (full-bleed on mobile). Ensure **zero broken routes**, real **Policy Layer refusal testing**, and honest **Live Fiber Testnet vs. Interactive Sandbox** disclosure.

## 1. Exact Folder Structure

```text
kivo/
├── docs/
│   ├── PROJECT_IDEA.md
│   ├── POSITIONING.md
│   ├── PRD_AND_TRD.md
│   ├── BUILD_SPEC.md
│   └── PROJECT_PLAN.md
├── .env.example
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── src/
    ├── app/
    │   ├── layout.tsx                  # Root layout + WalletProvider + MobileShell
    │   ├── globals.css                 # Dark fintech theme tokens & animations
    │   ├── page.tsx                    # PasskeyGate -> Home Dashboard
    │   ├── activity/
    │   │   └── page.tsx                # Settled receipts + Refused attempts log
    │   ├── pay/
    │   │   └── page.tsx                # Center CTA: Send (P2P/Invoice) & Receive (QR)
    │   ├── keys/
    │   │   └── page.tsx                # Hero: Family Allowances + Secondary: Agent Key + Spend Tester
    │   ├── faucet/
    │   │   └── page.tsx                # 1-tap "Test Dollars (Demo USD)" faucet
    │   ├── me/
    │   │   ├── page.tsx                # Passkey status, Currency picker, Wallet Rules link, Fiber status
    │   │   └── rules/
    │   │       └── page.tsx            # User-configurable Wallet Rules & Panic Freeze
    │   └── api/
    │       └── fiber/
    │           ├── status/route.ts     # Calls node_info & list_channels (2s timeout -> sandbox)
    │           ├── invoice/route.ts    # Calls new_invoice on Recipient node (or sandbox)
    │           └── pay/route.ts        # Runs Policy Check -> send_payment on Owner node (or sandbox)
    ├── components/
    │   ├── MobileShell.tsx             # Centered phone container + BottomNav
    │   ├── BottomNav.tsx               # 5 tabs: Home, Activity, [Pay], Keys, Me
    │   ├── PasskeyGate.tsx             # WebAuthn Face ID / Touch ID / Windows Hello + Demo fallback
    │   ├── BalanceCard.tsx             # Balance in local currency + "Test Dollars" label + "+ Add"
    │   ├── SendAgainRow.tsx            # Quick contacts strip (Sam, Ada, Budi, Wanjiku)
    │   ├── KeyCard.tsx                 # Allowance / Agent key card with progress bar, Freeze toggle, & Spend Tester
    │   ├── ReceiptModal.tsx            # Measured latency, actual routing fee, Fiber payment hash, mode badge
    │   ├── ModeBadge.tsx               # "Live Fiber Testnet" vs "Interactive Sandbox" pill
    │   └── CurrencySelector.tsx        # USD / NGN / KES / IDR / EUR / GBP selector
    ├── context/
    │   └── WalletContext.tsx           # Balance, currency, walletRules, keys, txs, passkey state
    └── lib/
        ├── currency.ts                 # Reference FX rates & formatting
        ├── webauthn.ts                 # Native WebAuthn create/get helpers (ES256 / secp256r1)
        ├── policy.ts                   # Pure Policy Enforcement Engine (shared by UI + API)
        └── fiber/
            ├── types.ts                # TypeScript interfaces
            ├── rpc.ts                  # JSON-RPC 2.0 client for local fnn nodes
            └── sandbox.ts              # Deterministic Fiber invoice & payment_hash simulator
```

---

## 2. Core Data Models (`src/lib/fiber/types.ts`)

```typescript
export type CurrencyCode = 'USD' | 'NGN' | 'KES' | 'IDR' | 'EUR' | 'GBP';
export type FiberMode = 'live' | 'sandbox';
export type KeyKind = 'allowance' | 'agent';

export interface WalletRules {
  globalMaxPerTapUsd: number;         // e.g., 50.00 (hard ceiling across all keys)
  defaultWeeklyAllowanceUsd: number;  // e.g., 30.00
  requirePasskeyAboveUsd: number;     // e.g., 25.00 (prompts passkey confirm on owner sends)
  panicFreezeAll: boolean;            // One-tap emergency freeze for all issued keys
  restrictToAllowlist: boolean;       // Optional global payee restriction toggle
  allowedPayees: string[];            // e.g., ["Campus Cafe", "Mia's Bakery", "Transit", "Bookshop"]
}

export interface SpendingKey {
  id: string;
  kind: KeyKind;                      // 'allowance' (hero) or 'agent' (secondary)
  label: string;                      // e.g., "Sam (Uni Brother)" or "Claude Research Agent"
  period: 'daily' | 'weekly';
  periodLimitUsd: number;             // e.g., 30.00
  spentInPeriodUsd: number;           // e.g., 1.50
  maxPerTapUsd: number;               // e.g., 10.00
  expiresAt: string;                  // ISO date string, e.g., "2026-12-31"
  frozen: boolean;
  allowedPayees?: string[];           // Optional per-key payee allowlist
  keyFingerprint: string;             // Scoped credential ID (e.g., "kivo_key_9f2a...41d")
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  status: 'settled' | 'refused';
  type: 'send' | 'receive' | 'faucet' | 'allowance_spend' | 'agent_spend';
  title: string;                      // e.g., "Sam -> Campus Cafe"
  memo?: string;
  amountUsd: number;                  // Positive inbound, negative outbound (0 balance change if refused)
  routingFeeUsd: number;              // Measured routing fee from Fiber (0.00 in testnet direct channel)
  latencyMs: number;                  // Actual measured ms from API call
  timestamp: string;
  paymentHash?: string;               // Real Fiber payment_hash (settled only)
  refusalReason?: string;             // e.g., "Exceeds $10.00 max per-tap rule"
  keyId?: string;
  mode: FiberMode;
}
```

---

## 3. Policy Enforcement Engine (`src/lib/policy.ts`)

Run this exact pure function in BOTH the UI (for instant explanation) and `/api/fiber/pay` (before dispatching `send_payment`):

```typescript
import { SpendingKey, WalletRules } from './fiber/types';

export interface PolicyCheckResult {
  allowed: boolean;
  reason?: string;
  ruleTriggered?: 'PANIC_FREEZE' | 'KEY_FROZEN' | 'KEY_EXPIRED' | 'GLOBAL_TAP_LIMIT' | 'KEY_TAP_LIMIT' | 'PERIOD_LIMIT' | 'PAYEE_NOT_ALLOWED' | 'INSUFFICIENT_CHANNEL_BALANCE';
}

export function evaluateKeySpendPolicy(params: {
  amountUsd: number;
  payee: string;
  key: SpendingKey;
  rules: WalletRules;
  ownerBalanceUsd: number;
  now?: Date;
}): PolicyCheckResult {
  const { amountUsd, payee, key, rules, ownerBalanceUsd, now = new Date() } = params;

  if (rules.panicFreezeAll) {
    return { allowed: false, ruleTriggered: 'PANIC_FREEZE', reason: 'Blocked: Panic Freeze is active in Wallet Rules.' };
  }
  if (key.frozen) {
    return { allowed: false, ruleTriggered: 'KEY_FROZEN', reason: `Blocked: ${key.label}'s key is frozen.` };
  }
  if (new Date(key.expiresAt) < now) {
    return { allowed: false, ruleTriggered: 'KEY_EXPIRED', reason: `Blocked: Key expired on ${key.expiresAt}.` };
  }
  if (amountUsd > rules.globalMaxPerTapUsd) {
    return { allowed: false, ruleTriggered: 'GLOBAL_TAP_LIMIT', reason: `Blocked: Exceeds your global $${rules.globalMaxPerTapUsd.toFixed(2)} per-tap rule.` };
  }
  if (amountUsd > key.maxPerTapUsd) {
    return { allowed: false, ruleTriggered: 'KEY_TAP_LIMIT', reason: `Blocked: Exceeds ${key.label}'s $${key.maxPerTapUsd.toFixed(2)} max per tap.` };
  }
  if (key.spentInPeriodUsd + amountUsd > key.periodLimitUsd) {
    const left = Math.max(0, key.periodLimitUsd - key.spentInPeriodUsd);
    return { allowed: false, ruleTriggered: 'PERIOD_LIMIT', reason: `Blocked: Exceeds ${key.period} cap ($${left.toFixed(2)} remaining).` };
  }
  if (rules.restrictToAllowlist && rules.allowedPayees.length > 0) {
    const match = rules.allowedPayees.some((p) => p.toLowerCase() === payee.toLowerCase());
    if (!match) {
      return { allowed: false, ruleTriggered: 'PAYEE_NOT_ALLOWED', reason: `Blocked: "${payee}" is not on your allowed payees list.` };
    }
  }
  if (amountUsd > ownerBalanceUsd) {
    return { allowed: false, ruleTriggered: 'INSUFFICIENT_CHANNEL_BALANCE', reason: 'Blocked: Insufficient Fiber channel balance.' };
  }
  return { allowed: true };
}
```

---

## 4. Key Screens & Interactive Demo Mechanics

### A. Home (`/`)
1. Header: **Kivo** wordmark + `ModeBadge` (`Live Fiber Testnet` or `Interactive Sandbox`) + Currency selector pill (`NGN ▾`).
2. **BalanceCard**: Large balance in chosen currency, subtitle `"$45.00 Test Dollars · Fiber Channel"`, and **`+ Add`** button -> `/faucet`.
3. **Send Again Row**: Preset contacts (`Sam`, `Ada`, `Budi`, `Wanjiku`) + `+ New` -> `/pay`.
4. **Active Allowances Preview**: Shows Sam's card (`$28.50 left of $30.00 this week`) with a quick link to `/keys` and a subtle **"Wallet Rules"** shortcut -> `/me/rules`.
5. **Recent Activity**: Last 3 transactions (both settled green checks and refused red shields) -> tap to open `ReceiptModal`.

### B. Keys (`/keys`), The Hero Screen
- Top CTA buttons: **`+ Give an Allowance`** (primary coral) and **`+ New Agent Key`** (subtle secondary).
- Pre-seed **1 sample Allowance Key** (`Sam (Uni Brother)`, `$30/week`, `$10 max per tap`, expires `2026-12-31`, active) so a judge can test immediately without form fatigue, while also letting them create new keys.
- **Interactive Dependent Spend Tester** directly inside each `KeyCard`:
  - Quick preset buttons for effortless 10-second judging:
    - `Spend $1.50 (Lunch)` -> **Succeeds**, calls `/api/fiber/pay`, opens `ReceiptModal` with real measured latency & payment hash.
    - `Try $12.00 (Over Cap)` -> **Refused**, displays crisp red Policy Refusal banner (`Blocked: Exceeds Sam's $10.00 max per tap`) and logs a refused attempt in `Activity`.
    - Custom amount + payee input so judges can test any scenario.
  - **One-Tap Freeze Toggle**: Immediately freezes the key; tapping `Spend $1.50` now returns **Refused (`Key is frozen`)**.
- **Honest Architecture Note (Collapsible Info Box):** *"Channel capacity bounds total locked exposure on Nervos CKB. Kivo's Policy Layer validates weekly caps, per-tap limits, and freeze status before dispatching each Fiber payment."*

### C. Wallet Rules (`/me/rules`)
- Dedicated settings screen where the owner edits their live rules:
  - **Global Max Per Tap** (slider/input, default `$50`)
  - **Default Weekly Allowance** (input, default `$30`)
  - **Require Passkey Confirmation Above** (input, default `$25`)
  - **Restrict Allowance Payees to Allowlist** (toggle + editable tags: `Campus Cafe`, `Mia's Bakery`, `Transit`, `Bookshop`)
  - **Panic Switch: Freeze All Keys** (red prominent toggle that immediately blocks every allowance & agent key)
- Changes persist immediately to `localStorage` and take effect on the very next payment attempt.

### D. Fiber JSON-RPC Integration (`src/lib/fiber/rpc.ts`)
- Reads `FIBER_OWNER_RPC_URL` (`http://127.0.0.1:8227`) and `FIBER_RECIPIENT_RPC_URL` (`http://127.0.0.1:8228`) with a **2-second abort timeout**.
- In `POST /api/fiber/pay`:
  1. First executes `evaluateKeySpendPolicy(...)` if `keyId` is supplied. If denied, returns `403` with `{ status: 'refused', reason, ruleTriggered }`, **no RPC call is made**.
  2. Records `const start = Date.now()`.
  3. If live `fnn` nodes are reachable: calls `new_invoice` on Recipient node (currency `Fibt`, hex amount) -> `send_payment` on Owner node -> returns `{ status: 'settled', mode: 'live', paymentHash, latencyMs: Date.now() - start, routingFeeUsd }`.
  4. If unreachable (e.g., on Vercel): runs `sandbox.settlePayment(...)` and returns `{ status: 'settled', mode: 'sandbox', paymentHash, latencyMs, routingFeeUsd: 0 }`.
