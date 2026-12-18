/**
 * Minimal JSON-RPC 2.0 client for local Fiber (fnn) nodes.
 * Server-side only (API routes). Defaults target a local two-node testnet setup:
 *   Owner node      http://127.0.0.1:8227  (P2P 8228)
 *   Recipient node  http://127.0.0.1:8237  (P2P 8238)
 */

export type FiberRpcErrorKind = 'network' | 'http' | 'rpc' | 'parse';

export class FiberRpcError extends Error {
  readonly method: string;
  readonly kind: FiberRpcErrorKind;

  constructor(message: string, method: string, kind: FiberRpcErrorKind) {
    super(message);
    this.name = 'FiberRpcError';
    this.method = method;
    this.kind = kind;
  }
}

export interface FiberUdtTypeScript {
  code_hash: string;
  hash_type: string;
  args: string;
}

export interface FiberConfig {
  ownerUrl: string;
  recipientUrl: string;
  unitsPerUsd: bigint;
  currency: string;
  udtTypeScript: FiberUdtTypeScript | null;
  statusTimeoutMs: number;
  /** Owner node's on-chain CKB testnet address (L1) for funding, when configured. */
  ownerCkbAddress: string;
}

/** Convert a shannon amount (hex string or number) to CKB with 2 decimals. */
export function shannonsToCkb(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 0;
  try {
    const raw = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(value.trim());
    return Math.round((Number(raw) / 1e8 + Number.EPSILON) * 100) / 100;
  } catch {
    return 0;
  }
}

export function getFiberConfig(): FiberConfig {
  const ownerUrl = (process.env.FIBER_OWNER_RPC_URL?.trim() || 'http://127.0.0.1:8227').replace(/\/+$/, '');
  const recipientUrl = (process.env.FIBER_RECIPIENT_RPC_URL?.trim() || 'http://127.0.0.1:8237').replace(/\/+$/, '');
  const unitsRaw = Number(process.env.FIBER_LIVE_UNITS_PER_USD ?? '100000000');
  const unitsPerUsd = Number.isFinite(unitsRaw) && unitsRaw > 0 ? BigInt(Math.round(unitsRaw)) : BigInt(100000000);
  const currency = process.env.FIBER_LIVE_CURRENCY?.trim() || 'Fibt';
  let udtTypeScript: FiberUdtTypeScript | null = null;
  const udtRaw = process.env.FIBER_LIVE_UDT_TYPE_SCRIPT?.trim();
  if (udtRaw) {
    try {
      const parsed = JSON.parse(udtRaw) as Partial<FiberUdtTypeScript>;
      if (parsed && typeof parsed.code_hash === 'string' && typeof parsed.hash_type === 'string' && typeof parsed.args === 'string') {
        udtTypeScript = { code_hash: parsed.code_hash, hash_type: parsed.hash_type, args: parsed.args };
      }
    } catch {
      udtTypeScript = null;
    }
  }
  const timeoutRaw = Number(process.env.FIBER_STATUS_TIMEOUT_MS ?? '2000');
  const statusTimeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw >= 250 ? Math.round(timeoutRaw) : 2000;
  const ownerCkbAddress = process.env.FIBER_OWNER_CKB_ADDRESS?.trim() || '';
  return { ownerUrl, recipientUrl, unitsPerUsd, currency, udtTypeScript, statusTimeoutMs, ownerCkbAddress };
}

export function usdToLiveUnits(amountUsd: number, config = getFiberConfig()): bigint {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return BigInt(0);
  // Work in integer cents first to avoid float drift, then scale to base units.
  const cents = BigInt(Math.round(amountUsd * 100));
  return (cents * config.unitsPerUsd) / BigInt(100);
}

let rpcId = 0;

export async function fiberRpc<T>(
  url: string,
  method: string,
  params: unknown[] = [],
  timeoutMs = 2000,
): Promise<T> {
  rpcId += 1;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: rpcId, method, params }),
      signal: controller.signal,
      cache: 'no-store',
    });
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    throw new FiberRpcError(
      aborted ? `${method} timed out after ${timeoutMs} ms` : `${method} could not reach ${url}`,
      method,
      'network',
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new FiberRpcError(`${method} returned HTTP ${response.status}`, method, 'http');
  }

  let payload: { result?: T; error?: { code?: number; message?: string } };
  try {
    payload = (await response.json()) as { result?: T; error?: { code?: number; message?: string } };
  } catch {
    throw new FiberRpcError(`${method} returned invalid JSON`, method, 'parse');
  }

  if (payload.error) {
    throw new FiberRpcError(payload.error.message || `${method} failed`, method, 'rpc');
  }
  return payload.result as T;
}

/* ---------- RPC result shapes (defensive, partial) ---------- */

export interface FiberNodeInfo {
  version?: string;
  pubkey?: string;
  node_name?: string;
  channel_count?: string | number;
  pending_channel_count?: string | number;
  peers_count?: string | number;
}

export interface FiberChannelState {
  state_name?: string;
  state_flags?: string[];
}

export interface FiberChannel {
  channel_id?: string;
  state?: FiberChannelState | string;
  local_balance?: string;
  remote_balance?: string;
  enabled?: boolean;
  /** Peer node pubkey. */
  pubkey?: string;
}

export interface FiberListChannelsResult {
  channels?: FiberChannel[];
}

export interface FiberNewInvoiceResult {
  invoice_address: string;
  invoice?: unknown;
  /** Echoed convenience field extracted from `invoice.data.payment_hash`. */
  paymentHash?: string;
}

export interface FiberInvoiceStatusResult {
  status?: string;
  invoice?: { data?: { payment_hash?: string } };
  invoice_address?: string;
}

export interface FiberPaymentResult {
  payment_hash: string;
  status?: string;
  fee?: string | number;
  failed_error?: string | null;
  payment_preimage?: string | null;
}

/* ---------- Typed helpers ---------- */

export function toNumber(value: string | number | undefined | null): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = trimmed.startsWith('0x') || trimmed.startsWith('0X') ? Number(BigInt(trimmed)) : Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function toBigIntSafe(value: string | number | undefined | null): bigint {
  if (value === undefined || value === null) return BigInt(0);
  try {
    if (typeof value === 'number') return BigInt(Math.trunc(value));
    const trimmed = value.trim();
    if (!trimmed) return BigInt(0);
    return BigInt(trimmed);
  } catch {
    return BigInt(0);
  }
}

export async function nodeInfo(url: string, timeoutMs: number): Promise<FiberNodeInfo> {
  return fiberRpc<FiberNodeInfo>(url, 'node_info', [], timeoutMs);
}

export function normalizeChannels(result: FiberListChannelsResult | FiberChannel[] | null | undefined): FiberChannel[] {
  if (!result) return [];
  if (Array.isArray(result)) return result;
  return Array.isArray(result.channels) ? result.channels : [];
}

export function channelStateName(channel: FiberChannel): string {
  if (typeof channel.state === 'string') return channel.state;
  return channel.state?.state_name ?? '';
}

export async function listChannels(url: string, timeoutMs: number): Promise<FiberChannel[]> {
  const result = await fiberRpc<FiberListChannelsResult | FiberChannel[]>(url, 'list_channels', [{}], timeoutMs);
  return normalizeChannels(result);
}

export async function newInvoice(
  url: string,
  params: {
    amountUnits: bigint;
    description?: string;
    expirySeconds?: number;
    currency?: string;
    udtTypeScript?: FiberUdtTypeScript | null;
  },
  timeoutMs: number,
): Promise<FiberNewInvoiceResult> {
  const expiry = Math.max(60, Math.round(params.expirySeconds ?? 900));
  const config = getFiberConfig();
  const rpcParams: Record<string, unknown> = {
    amount: `0x${params.amountUnits.toString(16)}`,
    currency: params.currency ?? config.currency,
    description: params.description ?? 'Kivo payment',
    expiry: `0x${expiry.toString(16)}`,
  };
  const udt = params.udtTypeScript ?? config.udtTypeScript;
  if (udt) rpcParams.udt_type_script = udt;
  const result = await fiberRpc<FiberNewInvoiceResult>(url, 'new_invoice', [rpcParams], timeoutMs);
  const rawHash = (result?.invoice as { data?: { payment_hash?: unknown } } | undefined)?.data
    ?.payment_hash;
  return {
    ...result,
    paymentHash: typeof rawHash === 'string' && rawHash ? rawHash : undefined,
  };
}

/** Reads an invoice's status from the node that issued it (`Open` → `Received` → `Paid`). */
export async function getInvoiceStatus(
  url: string,
  paymentHash: string,
  timeoutMs: number,
): Promise<FiberInvoiceStatusResult> {
  return fiberRpc<FiberInvoiceStatusResult>(url, 'get_invoice', [{ payment_hash: paymentHash }], timeoutMs);
}

export async function sendPayment(url: string, invoice: string, timeoutMs: number): Promise<FiberPaymentResult> {
  return fiberRpc<FiberPaymentResult>(url, 'send_payment', [{ invoice }], timeoutMs);
}

export async function getPayment(url: string, paymentHash: string, timeoutMs: number): Promise<FiberPaymentResult> {
  return fiberRpc<FiberPaymentResult>(url, 'get_payment', [{ payment_hash: paymentHash }], timeoutMs);
}
