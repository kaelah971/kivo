import { NextResponse } from 'next/server';
import {
  channelStateName,
  getFiberConfig,
  listChannels,
  nodeInfo,
  shannonsToCkb,
  toNumber,
  type FiberChannel,
} from '@/lib/fiber/rpc';
import type {
  FiberChannelSummary,
  FiberNodeSummary,
  FiberStatusResponse,
} from '@/lib/fiber/types';

/** Pick the primary channel and express its balances in testnet CKB. */
function summarizeChannel(channels: FiberChannel[]): FiberChannelSummary | undefined {
  if (!channels.length) return undefined;
  const preferred =
    channels.find((c) => /ready/i.test(channelStateName(c)) && c.enabled !== false) ??
    channels.find((c) => c.enabled !== false) ??
    channels[0];
  const state = channelStateName(preferred) || 'Unknown';
  const localCkb = shannonsToCkb(preferred.local_balance);
  const remoteCkb = shannonsToCkb(preferred.remote_balance);
  return {
    channelId: preferred.channel_id,
    state,
    ready: /ready/i.test(state),
    localCkb,
    remoteCkb,
    totalCkb: Math.round((localCkb + remoteCkb + Number.EPSILON) * 100) / 100,
    peerPubkey: preferred.pubkey,
  };
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface NodeProbe {
  summary: FiberNodeSummary;
  channels: FiberChannel[];
}

async function probeNode(url: string, timeoutMs: number): Promise<NodeProbe> {
  try {
    const info = await nodeInfo(url, timeoutMs);
    let channels: FiberChannel[] = [];
    try {
      channels = await listChannels(url, timeoutMs);
    } catch {
      channels = [];
    }
    const readyChannels = channels.filter(
      (c) => /ready/i.test(channelStateName(c)) || c.enabled === true,
    ).length;
    const channelCount =
      channels.length > 0 ? channels.length : (toNumber(info.channel_count) ?? 0);
    const summary: FiberNodeSummary = {
      reachable: true,
      version: info.version,
      nodeName: info.node_name,
      pubkey: info.pubkey,
      channelCount,
      readyChannels,
      peersCount: toNumber(info.peers_count),
    };
    return { summary, channels };
  } catch (error) {
    return {
      summary: {
        reachable: false,
        error: error instanceof Error ? error.message : 'Node unreachable',
      },
      channels: [],
    };
  }
}

export async function GET() {
  const config = getFiberConfig();
  const [owner, recipient] = await Promise.all([
    probeNode(config.ownerUrl, config.statusTimeoutMs),
    probeNode(config.recipientUrl, config.statusTimeoutMs),
  ]);

  const mode = owner.summary.reachable ? 'live' : 'sandbox';
  const body: FiberStatusResponse = {
    mode,
    checkedAt: new Date().toISOString(),
    owner: owner.summary,
    recipient: recipient.summary,
    reason: owner.summary.reachable
      ? undefined
      : owner.summary.error || 'Owner Fiber RPC unreachable, running Interactive Sandbox.',
    endpoints: {
      owner: config.ownerUrl,
      recipient: config.recipientUrl,
    },
    ...(mode === 'live' ? { channel: summarizeChannel(owner.channels) } : {}),
    ...(mode === 'live' && config.ownerCkbAddress
      ? { ownerCkbAddress: config.ownerCkbAddress }
      : {}),
  };

  return NextResponse.json(body, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
