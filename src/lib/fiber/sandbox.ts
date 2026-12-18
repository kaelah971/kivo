import { createHash, randomBytes } from 'crypto';

/**
 * Interactive Sandbox — a deterministic-style Fiber simulator used ONLY when no
 * local fnn node answers. Every surface that consumes these results labels them
 * "Interactive Sandbox"; nothing here touches testnet funds.
 */

const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

function encodeCharset(bytes: Uint8Array, length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += BECH32_CHARSET[bytes[i % bytes.length] % 32];
  }
  return out;
}

export interface SandboxInvoice {
  invoice: string;
  paymentHash: string;
}

/** A clearly non-payable demo invoice beginning with fiber's testnet HRP. */
export function createSandboxInvoice(amountUsd: number, description?: string): SandboxInvoice {
  const entropy = randomBytes(96);
  const seed = createHash('sha256')
    .update(`kivo-sandbox|${amountUsd.toFixed(2)}|${description ?? ''}`)
    .update(entropy)
    .digest();
  const body = encodeCharset(seed, 40) + encodeCharset(entropy, 84);
  const invoice = `fibt1sandbox1${body}`;
  const paymentHash = `0x${createHash('sha256').update(invoice).digest('hex')}`;
  return { invoice, paymentHash };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Simulates a Fiber payment round-trip. The caller measures real elapsed time,
 * so the receipt's latency is genuinely measured — it just includes the
 * sandbox's simulated dispatch delay, and the receipt is labelled Sandbox.
 */
export async function settleSandboxPayment(params: {
  amountUsd: number;
  payee: string;
  keyId?: string;
}): Promise<SandboxInvoice & { simulatedDelayMs: number }> {
  const { invoice, paymentHash } = createSandboxInvoice(params.amountUsd, params.payee);
  const seed = parseInt(paymentHash.slice(2, 6), 16) || 1;
  const simulatedDelayMs = 520 + (seed % 340);
  await sleep(simulatedDelayMs);
  return { invoice, paymentHash, simulatedDelayMs };
}
