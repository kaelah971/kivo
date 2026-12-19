export type CurrencyCode = 'USD' | 'NGN' | 'KES' | 'IDR' | 'EUR' | 'GBP' | 'SGD';
export type FiberMode = 'live' | 'sandbox';
/** Wallet receipts can be live Fiber, Interactive Sandbox, or a simulated test card. */
export type WalletTxMode = FiberMode | 'test';
export type KeyKind = 'allowance' | 'agent';

export interface WalletRules {
  globalMaxPerTapUsd: number; // e.g., 50.00 (hard ceiling across all keys)
  defaultWeeklyAllowanceUsd: number; // e.g., 30.00
  requirePasskeyAboveUsd: number; // e.g., 25.00 (prompts passkey confirm on owner sends)
  panicFreezeAll: boolean; // One-tap emergency freeze for all issued keys
  restrictToAllowlist: boolean; // Optional global payee restriction toggle
  allowedPayees: string[]; // e.g., ["Campus Cafe", "Mia's Bakery", "Transit", "Bookshop"]
}

export interface SpendingKey {
  id: string;
  kind: KeyKind; // 'allowance' (hero) or 'agent' (secondary)
  label: string; // e.g., "Sam (Uni Brother)" or "Claude Research Agent"
  period: 'daily' | 'weekly';
  periodLimitUsd: number; // e.g., 30.00
  spentInPeriodUsd: number; // e.g., 1.50
  maxPerTapUsd: number; // e.g., 10.00
  expiresAt: string; // ISO date string, e.g., "2026-12-31"
  frozen: boolean;
  allowedPayees?: string[]; // Optional per-key payee allowlist
  keyFingerprint: string; // Scoped credential ID (e.g., "kivo_key_9f2a...41d")
  createdAt: string;
}

/**
 * Cross-border corridor shown on receipts (display metadata only).
 *
 * The sender side is quoted in their currency (USD/GBP/EUR/SGD), the recipient
 * side in their local currency (NGN/KES/IDR/…), both at Kivo reference rates.
 * Settlement itself is always in Test Dollars over Fiber, no currency
 * conversion, FX execution or local payout happens here.
 */
export interface CorridorTransfer {
  sendCurrency: CurrencyCode;
  receiveCurrency: CurrencyCode;
  sendAmount: number;
  receiveAmount: number;
}

export type PayoutMethod = 'bank' | 'mobile_money';

/**
 * A recipient saved by the owner in this wallet's ledger, with the payout
 * details they entered (bank account number or mobile money number).
 * Display + future-payout reference: no real bank/mobile money payout is
 * dispatched yet, sends settle in Test Dollars over Fiber.
 */
export interface SavedContact {
  id: string;
  name: string;
  city?: string;
  country?: string;
  /** Destination currency the contact receives in (reference-rate display). */
  currency: CurrencyCode;
  method: PayoutMethod;
  /** Bank name or mobile money provider/network. */
  provider?: string;
  /** Bank account number or mobile money number saved by the owner. */
  accountNumber: string;
  createdAt: string;
}

/** Masked payout snapshot stored on a settled send (only the last 4 characters). */
export interface PayoutSnapshot {
  method: PayoutMethod;
  provider?: string;
  last4: string;
}

export interface WalletTransaction {
  id: string;
  status: 'settled' | 'refused';
  type:
    | 'send'
    | 'receive'
    | 'faucet'
    | 'allowance_spend'
    | 'agent_spend'
    | 'card_topup'
    | 'card_spend'
    | 'savings_deposit'
    | 'savings_withdraw'
    | 'savings_payout'
    | 'shop_sale'
    | 'shop_withdraw';
  title: string; // e.g., "Sam -> Campus Cafe"
  memo?: string;
  amountUsd: number; // Negative outbound; positive inbound (balance unchanged if refused)
  routingFeeUsd: number; // Measured routing fee from Fiber (0.00 in testnet direct channel)
  latencyMs: number; // Actual measured ms from API call
  timestamp: string;
  paymentHash?: string; // Real Fiber payment_hash (settled only)
  refusalReason?: string; // e.g., "Exceeds $10.00 max per-tap rule"
  keyId?: string;
  /** For shop sales: the paired terminal/helper allowance key id that took the sale. */
  sellerKeyId?: string;
  /** Cross-border corridor display metadata (reference-rate quote shown before sending). */
  corridor?: CorridorTransfer;
  /** Masked payout details of a saved contact this send was addressed to (last 4 only). */
  payout?: PayoutSnapshot;
  mode: WalletTxMode;
}

/* ---------- Fiber node / API contracts ---------- */

export interface FiberNodeSummary {
  reachable: boolean;
  version?: string;
  nodeName?: string;
  pubkey?: string;
  channelCount?: number;
  readyChannels?: number;
  peersCount?: number;
  error?: string;
}

/** Live owner-node channel position, in testnet CKB (1 CKB = 100,000,000 shannons). */
export interface FiberChannelSummary {
  channelId?: string;
  state: string;
  ready: boolean;
  /** Your node's spendable side of the channel. */
  localCkb: number;
  /** The peer node's side of the channel. */
  remoteCkb: number;
  /** localCkb + remoteCkb (spendable in the channel). */
  totalCkb: number;
  peerPubkey?: string;
}

export interface FiberStatusResponse {
  mode: FiberMode;
  checkedAt: string;
  owner: FiberNodeSummary | null;
  recipient: FiberNodeSummary | null;
  reason?: string;
  endpoints?: {
    owner: string;
    recipient: string;
  };
  /** Owner node's channel position in CKB (live mode only). */
  channel?: FiberChannelSummary;
  /** Owner node's on-chain CKB testnet address for funding (live mode only). */
  ownerCkbAddress?: string;
}

export interface SettledPaymentResponse {
  status: 'settled';
  mode: FiberMode;
  paymentHash: string;
  latencyMs: number;
  routingFeeUsd: number;
  /**
   * Every settled live-mode payment in this build goes to the single configured
   * recipient node (FIBER_RECIPIENT_RPC_URL). `payee` is a policy label, not a
   * routed destination. Multi-payee routing is roadmap.
   */
  recipientMode: 'single_configured_demo_node';
}

export interface RefusedPaymentResponse {
  status: 'refused';
  reason: string;
  ruleTriggered?: string;
}

export interface FailedPaymentResponse {
  status: 'failed';
  error: string;
  paymentHash?: string;
}

export type PayApiResponse = SettledPaymentResponse | RefusedPaymentResponse | FailedPaymentResponse;

export interface InvoiceApiResponse {
  mode: FiberMode;
  invoice: string;
  amountUsd: number;
  description?: string;
  sandbox: boolean;
  note?: string;
}

/** POST /api/fiber/receive, live one-time invoice on Kivo's recipient node. */
export interface FiberReceiveInvoiceResponse {
  mode: 'live';
  invoice: string;
  paymentHash: string;
  amountUsd: number;
  description?: string;
  expirySeconds: number;
  expiresAt: string;
}

/** GET /api/fiber/receive?paymentHash=0x…, invoice status from the recipient node. */
export interface FiberReceiveStatusResponse {
  mode: 'live';
  status: string;
  paid: boolean;
}
