# Recorded live Fiber Testnet runs (local two-node setup)

This file summarises recorded facts from Kivo's **local two-node Fiber Testnet** runs. It is **recorded local-testnet evidence**, not a hosted feature. The Vercel demo at https://kivo-ashen.vercel.app runs in **Interactive Sandbox** mode and cannot reach these nodes.

- Two evidence tiers are recorded here:
  - **(A) Earlier runs (pre-guard, 18 Dec 2026 and prior)** were recorded before Kivo added the sealed server session (`kivo_session`) and owner live-token guard. Their evidence is the docs/screenshot and film record in `docs/LIVE_FIBER_DEMO.md`; raw `fnn` RPC logs and original local Playwright screenshots are not committed.
  - **(B) Post-guard Live Fiber Testnet UI run (2026-12-19)** exercised the guard-enabled production build through the real app UI with three fresh synthetic verification wallets. Its sanitized receipts, JSON and screenshots are committed under [live-runs-2026-12-19/](live-runs-2026-12-19/).
- The verification scripts (`python scripts/check_recorded_evidence.py --live-runs` for C5, `--live-run-2026-12-19` for C7) check that the facts below stay consistent with `evidence/claims.json`. They do **not** re-run the nodes. Re-running needs `fnn` v0.10.1, a funded CKB Testnet channel, the local production build with owner live token and the setup in `docs/LIVE_FIBER_DEMO.md`; `scripts/live-testnet-check.mjs` automates the UI run and spends 4.5 test CKB.
- Legacy numbers below are copied from `docs/LIVE_FIBER_DEMO.md`; post-guard numbers are copied from `live-runs-2026-12-19/live-run.json`. Nothing here is extrapolated.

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

## Post-guard Live Fiber Testnet UI run (2026-12-19)

Purpose: the runs above were recorded before Kivo added the sealed server session and the owner live-token guard on `/api/fiber/pay`. This run re-verified live settlement through the real app UI on the guard-enabled production build (`main` at `66f9a96`) running locally on `http://localhost:3000` with the owner live token in `.env.local`, beside the same `fnn` v0.10.1 nodes `kivo-owner` / `kivo-recipient` on channel `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b` (`ChannelReady`). It was driven by [scripts/live-testnet-check.mjs](../scripts/live-testnet-check.mjs) in headless Chromium (430x932) with a virtual WebAuthn authenticator. The three wallets are **synthetic verification personas** acting as testnet users, not external customers.

| Fresh wallet | Persona, role, display currency | UI setup | Live settlement (all `mode: "live"`, `recipientMode: "single_configured_demo_node"`) | Refusals and server-session state |
| --- | --- | --- | --- | --- |
| Wallet A | **Audit Owner**, owner, NGN | Passkey onboarding, encrypted backup download (1,622 bytes), faucet +$25.00 Test Dollars, created allowance key `Audit Teen` (weekly $30 cap, $10 max per tap), generated `/join?i=...` invite link | $1.50 to Campus Cafe: hash `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`, **213 ms**, **$0.00** measured fee | $12.00 -> 403 `KEY_TAP_LIMIT`; Freeze -> $1.50 -> 403 `KEY_FROZEN`; session `liveAuthorized: true`, spent 0 -> 1.50, balance 25 -> 23.50, then `frozen: true` |
| Wallet B | **Audit Teen**, invited standalone dependent (fresh browser context), USD (join default) | Opened Wallet A's invite link, joined with a passkey; holds only the allowance key and never shows the owner balance card | Scan to pay Campus Cafe $1.50: hash `0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996`, **216 ms**, **$0.00** measured fee | $12.00 -> 403 `KEY_TAP_LIMIT`; session `liveAuthorized: true`, spent 0 -> 1.50, standalone snapshot balance 1000 -> 998.50 |
| Wallet C | **Audit Carer**, owner, IDR | Passkey onboarding, encrypted backup download (1,626 bytes), faucet +$25.00 Test Dollars, created allowance key `Audit Student` (defaults) | $1.50 to Campus Cafe: hash `0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df`, **208 ms**, **$0.00** measured fee | $12.00 -> 403 `KEY_TAP_LIMIT`; session `liveAuthorized: true`, spent 0 -> 1.50, balance 25 -> 23.50 |

Each live receipt modal displayed "Live Fiber Testnet, settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB). Every value below was returned by the node." The run passed **52 script assertions** with zero unexpected console/page errors (expected 403 refusal logs and one expected pre-session `GET /api/wallet/session` 401 during invite onboarding are recorded in the receipt).

Channel timeline from `list_channels` on `kivo-owner`:

| Point (UTC 2026-12-19) | Owner local | Recipient remote | Hex local / remote |
| --- | --- | --- | --- |
| 22:57:01, before any wallet | 172.15 CKB | 227.85 CKB | `0x402180dc0` / `0x54e178240` |
| 22:57:07, after Wallet A $1.50 | 170.65 CKB | 229.35 CKB | `0x3f9273c40` / `0x5570853c0` |
| 22:57:12, after Wallet B $1.50 | 169.15 CKB | 230.85 CKB | `0x3f0366ac0` / `0x55ff92540` |
| 22:57:18, after Wallet C $1.50 | **167.65 CKB** | **232.35 CKB** | `0x3e7459940` / `0x568e9f6c0` |

Net movement for the recorded run: owner local **-4.5 CKB**, recipient remote **+4.5 CKB** (three $1.50 payments at 1 Test Dollar = 1 test CKB; routing fee $0.00).

- **Retry note:** an initial harness attempt on the same date completed the same three live payments and four refusals (4.5 test CKB, owner local 176.65 -> 172.15 CKB) but exited non-zero because its console-error filter counted the expected pre-session 401 during invite onboarding. The filter was narrowed with an explicit assertion that the only 401 responses are that expected `GET /api/wallet/session` probe, and the recorded run was repeated from 172.15 CKB. The committed receipts are from the passing run; combined owner local balance moved 176.65 -> 167.65 CKB and recipient remote 223.35 -> 232.35 CKB across both attempts.
- **Evidence files:** [run-receipt.txt](live-runs-2026-12-19/run-receipt.txt), [live-run.json](live-runs-2026-12-19/live-run.json), [payments.json](live-runs-2026-12-19/payments.json), and sanitized screenshots in [screenshots/](live-runs-2026-12-19/screenshots/). No recovery phrase, cookie, token, passkey credential or key is committed; encrypted backup files were saved to the OS temp directory and removed.

## Payee routing: single configured recipient node

In this build, every live-mode payment settles to the single configured recipient node (`FIBER_RECIPIENT_RPC_URL`, here `kivo-recipient`). The payee is a policy label and invoice description, not a routed destination. Multi-payee routing is roadmap. The settled API response says so with `recipientMode: "single_configured_demo_node"`.

## What this evidence proves

- Two real `fnn` v0.10.1 CKB Testnet nodes, connected by a funded `ChannelReady` channel, can create a real invoice on the recipient and settle a real `send_payment` from the owner.
- The payment hashes, measured latencies and measured routing fees came from the node's `get_payment` response, not from a simulator.
- The **post-guard 2026-12-19 UI run** proves the guard-enabled build works end to end as a testnet user through the app: the owner-authorized session (`liveAuthorized: true`, local demo token) was required and used; three fresh wallets (two owners with NGN and IDR display, one invited standalone dependent) each settled a real $1.50 live payment; server-side session spent, balance and freeze state updated; and four UI policy refusals (three `KEY_TAP_LIMIT`, one `KEY_FROZEN`) returned 403 and moved $0.00.
- The Policy Layer refused the over-cap `$12.00` attempts before dispatch.

## What it does not prove

- It does not show live Fiber on the hosted Vercel URL. Hosted is Interactive Sandbox only (verified separately by C9/C10 hosted probes).
- It does not prove multi-payee routing, mainnet operation, production custody, real fiat FX/payout, or external customer usage: the three post-guard wallets are synthetic verification personas, and the external testnet users are owner-reported without an exact count in the repo.
- It is not re-runnable from the hosted demo. Re-running needs the local setup in `docs/LIVE_FIBER_DEMO.md` (and `scripts/live-testnet-check.mjs` spends 4.5 test CKB).
- The consistency checks in `scripts/check_recorded_evidence.py` validate the committed receipts and JSON; they cannot re-derive the node responses from scratch.

## Related

- [docs/LIVE_FIBER_DEMO.md](../docs/LIVE_FIBER_DEMO.md): topology, start-from-cold steps, full verification log, post-guard run notes.
- [scripts/live-testnet-check.mjs](../scripts/live-testnet-check.mjs): committed UI harness for the post-guard live run.
- [evidence/live-runs-2026-12-19/](live-runs-2026-12-19/): post-guard receipts, JSON and screenshots.
- [docs/DEMO_VIDEO.md](../docs/DEMO_VIDEO.md): 4:15 film, chapters, sidecar captions, voiceover.
- [evidence/README.md](README.md): claim kinds and how to verify.
- [evidence/testnet-pilot.md](testnet-pilot.md): owner-reported external users + verified testnet wallets.
