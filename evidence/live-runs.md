# Recorded live Fiber Testnet runs (local two-node setup)

This file summarises the recorded facts from Kivo's **local two-node Fiber Testnet** runs. It is **recorded docs/screenshot evidence**, not a hosted feature. The Vercel demo at https://kivo-ashen.vercel.app runs in **Interactive Sandbox** mode and cannot reach these nodes.

- Raw `fnn` RPC logs are **not committed**. What exists: the recorded API responses in `docs/LIVE_FIBER_DEMO.md`, the 4:15 demo film (linked from the README and `docs/DEMO_VIDEO.md`), and this summary. Original Playwright screenshots were local working files and are not part of this trimmed repository.
- The verification command for claim C5 (`python scripts/check_recorded_evidence.py --live-runs`) checks that the facts below stay consistent with `evidence/claims.json`. It does **not** re-run the nodes. Re-running needs `fnn` v0.10.1, a funded CKB Testnet channel and the setup in `docs/LIVE_FIBER_DEMO.md`.
- Every number and hash below is copied from `docs/LIVE_FIBER_DEMO.md` (sections "Topology" and "Verification evidence"), which was written during the runs. Nothing here is extrapolated.

## Setup

| Item | Recorded value |
|---|---|
| Network | Nervos CKB **Testnet** only. No real money. |
| Unit mapping | 1 Test Dollar = 1 test CKB (`FIBER_LIVE_UNITS_PER_USD=100000000`, currency `Fibt`) |
| Node software | Fiber `fnn` **v0.10.1** (Windows x86_64 release) |
| Owner node (payer) | `kivo-owner`, RPC `http://127.0.0.1:8227`, P2P `/ip4/0.0.0.0/tcp/8228` |
| Recipient node (payee) | `kivo-recipient`, RPC `http://127.0.0.1:8237`, P2P `/ip4/127.0.0.1/tcp/8238` |
| Owner pubkey | `0261629850f02820bb19dabc09ae85f93ac169a83325555fc05442cfff11fa3fce` |
| Recipient pubkey | `022c1cd1333b60fb2397540b98bdb21c28b120f654f9976025e0c9021661b2ed52` |
| Channel id | `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b` |
| Channel outpoint | `0x13f021518af36a59e5f2a8fac8994b6b48bc1a66c286e41eb71d47c09a12111100000000` |
| Channel state | `ChannelReady` |
| Channel capacity | **500 CKB** (V2 reserve of 100 CKB deducted from the opener's spendable side) |
| Funding source | Owner address claimed 100,000 test CKB from `https://faucet.nervos.org`; recipient address received 20,000 test CKB by an on-chain testnet transfer from the owner key |

Both nodes run on the developer machine. The phone/browser is only the Kivo client; it is not a Fiber node.

## Headline receipt: $1.50 allowance spend, settled live

From the browser run recorded in `docs/LIVE_FIBER_DEMO.md` (the same run shown in the film):

| Field | Recorded value |
|---|---|
| Spend | $1.50 from `Sam (Uni Brother)` allowance key to `Campus Cafe` (policy label) |
| Mode | `live` (Fiber Testnet) |
| Measured latency | **205 ms** |
| Measured routing fee | **$0.00** |
| Payment hash | `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e` |
| Channel movement | The channel moved from owner local 400 / remote 0 CKB to owner local 396 / remote 4 CKB after the first four live payments |
| Hosted? | **No.** Recorded on the local two-node setup. The hosted demo stays in Interactive Sandbox. |

In that browser run the `$12.00` attempt (`Sneaker Store`) was refused by the Policy Layer and no payment was sent.

## Other full hashes recorded in `docs/LIVE_FIBER_DEMO.md`

| Run | Amount | Latency | Fee | Payment hash |
|---|---|---|---|---|
| Owner send | $1.00 | 226 ms | $0.00 | `0x7fd9a84870ba8ebee6419fca345ae37aa506fc8af41e611bcf8e8dbbd9d5eeee` |
| Allowance spend (Sam to Campus Cafe) | $1.50 | 203 ms | $0.00 | `0x48e56b718226c18d0f190f1608c062e39bb4b271ec5858942f469a4af93d0483` |
| Channel rebalance (recipient to owner, 18 Dec 2026) | 240 CKB | not recorded | not recorded | `0x5d38f04fa696dfc69323f795f8c529c73cc93c0fb673da93f542480e6d1aa090` |

Later verification runs in `docs/LIVE_FIBER_DEMO.md` (feature QR scan, household, Dollar Card, savings, shop, receive, corridor, landing) quote some payment hashes in truncated form in the source doc; only full hashes are repeated here.

## Channel balances over the recorded runs

| Point in the recorded runs | Owner local | Recipient local |
|---|---|---|
| Before the first four live Kivo payments | 400 CKB | 0 CKB |
| After the first four live payments ($1.00 owner send + $1.50 x 3 allowance spends) | 396 CKB | 4 CKB |
| After the 18 Dec 2026 landing verification runs | **263.15 CKB** | **136.85 CKB** |

The channel stayed the same 400 CKB spendable capacity throughout. Test Dollars are cents-scale under the 1:1 CKB mapping, so `$1.50` moves 1.5 CKB on the channel.

## Payee routing: single configured recipient node

In this build, every live-mode payment settles to the single configured recipient node (`FIBER_RECIPIENT_RPC_URL`, here `kivo-recipient`). The payee is a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap. The settled API response says so with `recipientMode: "single_configured_demo_node"`.

## What this evidence proves

- Two real `fnn` v0.10.1 CKB Testnet nodes, connected by a funded `ChannelReady` channel, can create a real invoice on the recipient and settle a real `send_payment` from the owner for the $1.50 allowance spend.
- The payment hash, measured latency and measured routing fee came from the node's `get_payment` response, not from a simulator.
- The same Policy Layer refused the over-cap `$12.00` attempt before dispatch.

## What it does not prove

- It does not show live Fiber on the hosted Vercel URL. Hosted is Interactive Sandbox only.
- It does not prove multi-payee routing, mainnet operation, production custody, or real fiat FX/payout.
- It is not re-runnable from the hosted demo. Re-running needs the local setup described in `docs/LIVE_FIBER_DEMO.md`.
- The hashes and timings are recorded results from local runs; the consistency check in `scripts/check_recorded_evidence.py` cannot re-derive them from scratch.

## Related

- [docs/LIVE_FIBER_DEMO.md](../docs/LIVE_FIBER_DEMO.md): topology, start-from-cold steps, full verification log.
- [docs/DEMO_VIDEO.md](../docs/DEMO_VIDEO.md): 4:15 film, chapters, sidecar captions, voiceover.
- [evidence/README.md](README.md): claim kinds and how to verify.
- [evidence/testnet-pilot.md](testnet-pilot.md): owner-reported testnet users note.
