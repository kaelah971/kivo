# CKB & the Fiber channel (testnet)

Test Dollars are the dollars you think in. **CKB is the testnet coin that actually carries them.** In live mode (local `fnn` nodes) every Test Dollar is backed **1:1 by testnet CKB** in Kivo's Fiber channel (`FIBER_LIVE_UNITS_PER_USD=100000000`, 1 CKB = 100,000,000 shannons), and every live payment moves real CKB across that channel off-chain.

The **CKB** page (`/ckb`) makes that real layer visible instead of hiding it behind Test Dollars.

## What `/ckb` shows

**Live Fiber Testnet (owner node reachable):**

- **Gold CKB card** with a `Testnet CKB` chip and the channel state (`ChannelReady`):
  - **Your side of the Fiber channel**, big number in CKB: the owner node's spendable side (`local_balance` from `list_channels`, e.g. `115.65 CKB`).
  - Tiles: **Your side** (`localCkb`) · **Other side** (`remoteCkb`) · **In channel** (`local + remote`).
  - Line: “1 Test Dollar = 1 test CKB, moving over Fiber off-chain.”
- **What CKB is used for**, three honest uses:
  - **Settlement**: allowances, corridor sends and Kivo Pay move test CKB across your Fiber channel, instantly and off-chain.
  - **Channel liquidity**: your side is how much your node can still send; the other side is what has already moved to the other node.
  - **Fees**: routing fees are returned by the node on settlement and shown on live receipts (0 CKB on the direct channel).
- **Fund with CKB** (when `FIBER_OWNER_CKB_ADDRESS` is configured):
  - The owner node's **on-chain CKB testnet address** (`ckt1…`) with QR, **Copy address**, and an **Open the Nervos testnet faucet** button (`https://faucet.nervos.org`, new tab).
  - Note: send test CKB from the faucet or another CKB testnet wallet to this L1 address; on-chain CKB funds your node; channel rebalancing is done on the node for now; testnet only, no real value.
- Node line: node name + `Fiber v0.10.1` + short channel id.

**Interactive Sandbox / hosted demo (no node reachable):**

- Honest explanation only: **“Interactive Sandbox · no live CKB data”**, “Live CKB shows up when your Fiber nodes are connected”, the 1 Test Dollar = 1 test CKB mapping and what CKB will be used for.
- **No fake CKB balance, no live CKB address, no Fund with CKB card** in sandbox. The API also omits `channel` and `ownerCkbAddress`.

## Entry points

- **Home hero pill**: `$25.00 Test Dollars · Fiber Channel`, **Fiber Channel** is a link to `/ckb`.
- **Me → Fiber Network** card: a **CKB & Fiber channel** row showing `115.65 CKB your side · 284.35 CKB other side` (live) or “See what backs your Test Dollars” (sandbox) → `/ckb`.
- **Live receipts**: the live banner now reads “Live Fiber Testnet, settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB). Every value below was returned by the node.”
- **Faucet (live)**: “Live Fiber Testnet node detected right now. See CKB & channel”.

## API & data

`GET /api/fiber/status` (live mode only) now also returns:

```json
{
  "channel": {
    "channelId": "0xcfd42b…4252b",
    "state": "ChannelReady",
    "ready": true,
    "localCkb": 115.65,
    "remoteCkb": 284.35,
    "totalCkb": 400,
    "peerPubkey": "022c1cd1…ed52"
  },
  "ownerCkbAddress": "ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsq2whsr57dh294mjcsnz46mydzj6936q6rc9z9378"
}
```

- `FiberChannelSummary` in `src/lib/fiber/types.ts`; `FiberStatusResponse.channel?` and `.ownerCkbAddress?` (both absent in sandbox).
- `summarizeChannel` in `src/app/api/fiber/status/route.ts` picks the primary channel (ready + enabled → enabled → first) and converts shannons to CKB via `shannonsToCkb` (`src/lib/fiber/rpc.ts`).
- `FiberConfig.ownerCkbAddress` reads `FIBER_OWNER_CKB_ADDRESS` (`.env.local`, gitignored; never present on Vercel). `FiberChannel.pubkey` added to the RPC type.

## Honest limits

- **Testnet only, no real value.** CKB is Nervos CKB testnet coin; Test Dollars are demo USD units.
- **Read-only view.** The page reads the owner node's channel; it does not open, close or rebalance channels from the browser.
- **Funding note:** sending test CKB to the L1 address funds the node's on-chain wallet, automatically moving that into the Fiber channel needs a node-side rebalance (not built in the app yet, stated on the page).
- **No fake faucet.** Kivo does not mint “CKB” from an in-app button; the Fund with CKB card links to the official Nervos testnet faucet instead. (A competitor-style “claim CKB” button that only wrote a number would break the honesty model.)
- Sandbox shows the explanation without numbers or addresses.

## Verification

> Browser checks recorded in this section were feature-development runs whose Playwright scripts were not committed. The committed automated suite is Vitest (`npm test`, 263 tests in 10 files); the committed browser harnesses are `scripts/hosted-browser-check.mjs` (deployed hosted sandbox flow, 61 assertions) and `scripts/live-testnet-check.mjs` (post-guard local live Fiber Testnet UI run, 52 assertions). Older feature screenshots were not committed; curated images live under `docs/media/`.

`ckb-test.mjs` (local live-mode app, 5 sections, zero errors, exactly 1 live `/api/fiber/pay` call):

1. Fresh wallet: Home hero link **Fiber Channel** → `/ckb`.
2. Live CKB page matches the node: `GET /api/fiber/status` channel equals `fnn-cli list_channels`; gold card shows **115.65 CKB** your side, **284.35 CKB** other side, **400.00 CKB** in channel, `ChannelReady`, `1 Test Dollar = 1 test CKB`; “What CKB is used for” lists Settlement / Channel liquidity / Fees.
3. **Fund with CKB**: real `ckt1…` owner address shown, QR rendered, **Copy CKB address** copies the full address, **Open the Nervos testnet faucet** links to `https://faucet.nervos.org` in a new tab.
4. Me → **CKB & Fiber channel** row shows `115.65 CKB your side · 284.35 CKB other side` and links to `/ckb`.
5. Live **$1.00** send → receipt banner says “settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB)” → the node channel moves exactly **1 CKB** (115.65 → 114.65 your side, 284.35 → 285.35 other side) → `/ckb` now shows **114.65 CKB / 285.35 CKB**.

Regressions re-run after this change: `ui-test` (now also checks `/ckb` has no em dashes), `money-test` (0.5 CKB), `corridor-test` (40 CKB), `onboarding-household-test` (4.5 CKB) all pass. Final channel after those runs: **owner local 69.65 CKB / remote 330.35 CKB**.

Production (`prod-ckb-check.mjs`, hosted Vercel = Interactive Sandbox): Home **Fiber Channel** → `/ckb` shows “Interactive Sandbox · no live CKB data”, “Live CKB shows up when your Fiber nodes are connected”, the 1:1 mapping, **no `ckt1` address, no Fund with CKB card, no live balance**, no em dashes; Me row says “See what backs your Test Dollars”; zero errors. `/api/fiber/status` omits `channel` and `ownerCkbAddress`.

## Code map

- `src/app/ckb/page.tsx`, CKB & Fiber channel page (live gold card, uses, Fund with CKB, sandbox explanation).
- `src/app/api/fiber/status/route.ts`, `summarizeChannel`, live-only `channel` + `ownerCkbAddress`.
- `src/lib/fiber/rpc.ts`, `shannonsToCkb`, `FiberConfig.ownerCkbAddress`, `FiberChannel.pubkey`.
- `src/lib/fiber/types.ts`, `FiberChannelSummary`, `FiberStatusResponse.channel` / `.ownerCkbAddress`.
- `src/app/page.tsx` (hero **Fiber Channel** link), `src/app/me/page.tsx` (CKB & Fiber channel row), `src/app/faucet/page.tsx` (live link), `src/components/ReceiptModal.tsx` (live banner mentions test CKB).
- `.env.local` (gitignored), `FIBER_OWNER_CKB_ADDRESS=ckt1qz…9378`.
