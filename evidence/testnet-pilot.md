# Testnet pilot notes

_Last updated: 2026-12-19 UTC._

## Owner-reported external users

The owner reports a small group of real testnet users. No exact external count, dates, corridors, or individual usage details were supplied to the repository, so none are stated here. This is **owner-reported** and has not been independently reconstructed from external logs in this repo.

- Testnet only; no real funds.
- No personal data (names, phone numbers, addresses, account details, screenshots of real people) is stored in this repository. Do not add any.
- Claim ledger entry C6 records: "A small group of real testnet users (owner-reported; exact external count not recorded)".

## Verified testnet sessions (post-audit run, 2026-12-19 UTC)

Separate from the owner-reported external users, Kivo's post-guard verification created and used **3 fresh testnet wallets** through the app UI on **2026-12-19** (22:56:59-22:57:19 UTC) in headless Chromium with a virtual WebAuthn authenticator. These are **synthetic verification personas, not external customers**. Wallets were created against the local Kivo production build running beside the two local `fnn` v0.10.1 CKB testnet nodes (`kivo-owner`, `kivo-recipient`).

| Fresh testnet wallet | Persona and role | Display currency | Verified live actions and results |
| --- | --- | --- | --- |
| Wallet A | **Audit Owner**, owner wallet (`Audit Teen` allowance key: weekly $30 cap, $10 max per tap) | NGN | Passkey onboarding and encrypted backup download (1,622 bytes); faucet +$25.00 Test Dollars; live $1.50 spend to Campus Cafe settled in **213 ms** with **$0.00** measured fee, hash `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`; $12.00 attempt refused **403 `KEY_TAP_LIMIT`**; key frozen and $1.50 attempt refused **403 `KEY_FROZEN`**; server session spent 0 -> 1.50, balance 25 -> 23.50, then `frozen: true` |
| Wallet B | **Audit Teen**, invited standalone dependent wallet opened from Wallet A's `/join?i=...` invite link in a fresh browser context; holds only the allowance key and never shows the owner balance card | USD (join default) | Passkey join completed; live $1.50 Campus Cafe scan payment settled in **216 ms** with **$0.00** measured fee, hash `0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996`; $12.00 attempt refused **403 `KEY_TAP_LIMIT`**; server session spent 0 -> 1.50 |
| Wallet C | **Audit Carer**, owner wallet (`Audit Student` allowance key: default limits) | IDR | Passkey onboarding and encrypted backup download (1,626 bytes); faucet +$25.00 Test Dollars; live $1.50 spend to Campus Cafe settled in **208 ms** with **$0.00** measured fee, hash `0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df`; $12.00 attempt refused **403 `KEY_TAP_LIMIT`**; server session spent 0 -> 1.50, balance 25 -> 23.50 |

- Every settled response reported `mode: "live"`, `routingFeeUsd: 0`, full 64-hex `paymentHash`, measured `latencyMs`, and `recipientMode: "single_configured_demo_node"`. Each live receipt modal in the UI displayed "Live Fiber Testnet, settled over Fiber channels in test CKB".
- Channel during the recorded run: `0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b`, state `ChannelReady`. Owner local **172.15 -> 167.65 CKB**, recipient remote **227.85 -> 232.35 CKB** (-4.5 / +4.5 CKB for the three $1.50 payments, 1 Test Dollar = 1 test CKB).
- **Evidence:** [live-runs-2026-12-19/run-receipt.txt](live-runs-2026-12-19/run-receipt.txt), [live-runs-2026-12-19/live-run.json](live-runs-2026-12-19/live-run.json), [live-runs-2026-12-19/payments.json](live-runs-2026-12-19/payments.json), sanitized screenshots in [live-runs-2026-12-19/screenshots/](live-runs-2026-12-19/screenshots), and the summary in [live-runs.md](live-runs.md). No recovery phrase, cookie, token, passkey credential or key file is in the receipts; encrypted backup files were downloaded to the OS temp directory, outside the repo, and removed.
- **Retry note:** an initial harness attempt on the same date completed the same three live payments and four refusals (4.5 test CKB) but exited non-zero because its console-error filter counted an expected pre-session `GET /api/wallet/session` 401 during invite onboarding. The filter was narrowed with an explicit assertion that the only 401 responses are that expected probe, and the recorded run was repeated. Owner local CKB across both attempts: 176.65 -> 172.15 -> 167.65 CKB. Receipts in the repo are from the passing run.

Testnet only; no real funds. Testnet is the hackathon's expected environment. The hosted demo at https://kivo-ashen.vercel.app stays in **Interactive Sandbox** because no public Fiber node or LSP is hosted; see [live-runs.md](live-runs.md) and [docs/LIVE_FIBER_DEMO.md](../docs/LIVE_FIBER_DEMO.md).
