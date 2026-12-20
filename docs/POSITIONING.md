# Kivo: positioning, messaging and film alignment

_Last updated: 19 December 2026 (post-audit copy pass). This file replaces the earlier short demo script and outdated walkthrough copy._

## Positioning statement

For **diaspora senders and remote earners** who support family or students without handing over unrestricted access to their wallet, **Kivo** is a **passkey-secured family allowance wallet built for Fiber Network testnet**. Each key has its own weekly or daily cap, max per tap, end date and optional payee allowlist; the Policy Layer checks every spend on the server before money moves. The hosted demo runs in **Interactive Sandbox**. Live mode runs on two local `fnn` v0.10.1 CKB testnet nodes and is shown in the 4:15 film and recorded receipts.

## Copy rules (do and do not)

| Do say | Do not say |
| --- | --- |
| "Your device, your passkey, your rules." | "Only you can move your money." The hosted demo is sandbox, there are no accounts yet, and production custody with client-side signing is roadmap. |
| "Rules checked before dispatch. Over-limit, frozen, expired and off-list spends are refused by the server Policy Layer and move $0.00." | "Limits that hold" or "cannot" as an absolute security claim. The rules are app-enforced; a Fiber channel only bounds locked exposure. |
| "The hosted demo runs in Interactive Sandbox." | "Live · Kivo settles on Fiber Testnet" on the hosted link. |
| "The 4:15 film shows a live run on two local Fiber Testnet nodes." | Implying the hosted URL sends real payments or reaches a Fiber node. |
| "In this build, every live-mode payment settles to the single configured recipient node. The payee is a policy label, not a routed destination." | Implying live payments route to each payee's own node or merchant. |
| "Test Dollars only, no real money." "1 Test Dollar = 1 test CKB in live mode." | Calling Test Dollars real USD, or implying FX, payout, card issuing or yield is live. |
| "Testnet is the hackathon's expected environment." | Presenting testnet as a limitation or a hidden weakness. |
| "Kivo has been used by a small group of real testnet users (owner-reported)." and, separately, "3 fresh testnet wallets verified in the post-guard 2026-12-19 run (synthetic verification personas, not external customers)." | Inventing user counts, testimonials, logos or dates; presenting test wallets as external customers. |
| Policy requests carry intent only; policy state comes from the sealed session. Server responses include `recipientMode: "single_configured_demo_node"`. | Showing `rules`, `key` or `ownerBalanceUsd` in a payment request sample, or a fabricated hash. |
| "A real payment hash" only with a real recorded full hash and its context: local two-node Fiber Testnet run. | Showing a truncated or made-up sample hash as if it were a hosted response. |

Other standing rules: plain English, no em dashes, no hype, keep the honesty labels visible. Test-mode previews (Dollar Card, Savings, Kivo Shop, stall, staff terminals, cash out) move Test Dollars in the local ledger and never call `/api/fiber/pay`. Cross-border amounts are display-only reference rates; the send settles in Test Dollars and FX/payout is roadmap.

## Current landing messaging

- **Hero pill:** "Testnet build · Hosted demo runs in Interactive Sandbox" with a link to the film section: "See the live two-node Fiber Testnet run".
- **Headline:** "Give out a key, not your wallet."
- **Subhead:** "Kivo is a passkey-secured family wallet built for Fiber Network testnet. In the 4:15 film, a live run on two local testnet nodes settles an allowance in about a second; the hosted demo here runs in Interactive Sandbox. Test Dollars only, no real money."
- **Primary actions:** Create my wallet / Open my wallet (passkey), Open a shop, Try the demo (no passkey), Restore a wallet with your recovery phrase.
- **Film section (`#film`):** poster linking to the MP4, "See the live two-node Fiber Testnet run.", the 205 ms / $0.00 fee / real hash run, the single configured recipient note and "Hosted demo: Interactive Sandbox only".
- **Security heading:** "Your device, your passkey, your rules." Body names the threat model: hosted demo is sandbox only, policy state lives in an opaque server-side session, production custody with client-side signing is roadmap.
- **Developers section:** one POST to pay with an intent-only body, the real recorded hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e`, `latencyMs: 205`, `routingFeeUsd: 0`, `recipientMode: "single_configured_demo_node"`, captioned as an example from a local two-node Fiber Testnet run; hosted sandbox returns `"mode": "sandbox"`. Receive and Status tabs are labelled live-only.
- **Footer disclaimer:** prototype, not a bank; Test Dollars have no value; previews and roadmap labelled; live settlement runs on two local testnet nodes; single configured recipient node; hosted link is Interactive Sandbox; testnet is the hackathon's expected environment.

Full landing mapping and copy rules: [LANDING_PAGE.md](LANDING_PAGE.md).

## Launch / social post template

```text
Built Kivo for the Fiber Network Product Hackathon.

Sending money home shouldn't cost ~6-7% in fees, and it shouldn't mean handing over your whole wallet or sending one risky lump sum every month.

Kivo is a passkey-secured family allowance wallet built for Fiber Network testnet:
- Unlock with Face ID / Touch ID / Windows Hello
- Give family (or an AI agent) a key with its own cap, max per tap and end date
- Payee allowlist, passkey threshold and Panic Freeze in Wallet Rules
- The server Policy Layer checks every spend before money moves; refused spends move $0.00

Hosted demo (Interactive Sandbox): https://kivo-ashen.vercel.app
4:15 film, recorded on a local two-node Fiber Testnet: https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4
Source and evidence: https://github.com/kaelah971/kivo

Test Dollars only, no real money. Testnet is the hackathon's expected environment. In this build every live payment settles to the single configured recipient node.
```

## The 4:15 film

The film is the demo script of record. It was recorded before the audit-fixes copy pass on the local two-node Fiber testnet (`kivo-owner` RPC 8227, `kivo-recipient` RPC 8237, `fnn` v0.10.1, 500 CKB `ChannelReady` channel). Full story, timecoded script, transcript and honesty notes: [DEMO_VIDEO.md](DEMO_VIDEO.md). Watch: [MP4](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4) · [SRT](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt) · [voiceover MP3](https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3).

| Time | Chapter |
| --- | --- |
| 0:00 | The gap: family money is all or nothing |
| 0:17 | This is Kivo: one wallet, many keys |
| 0:34 | Step 01: create a wallet with a passkey, back it up |
| 1:04 | Step 02: keys with limits; $1.50 settles live, $12 is refused, freeze blocks the next spend |
| 1:37 | Step 03: family, scoped dependent view and invite |
| 1:46 | Step 04: pay across borders, dual-currency receipt (reference rate, settles in Test Dollars) |
| 2:10 | Step 05: Kivo Shop test shop, staff phone terminal, stall link |
| 2:44 | Step 06: recovery on a fresh browser with the 12-word phrase and encrypted backup |
| 3:05 | Fiber is the key: channel on CKB testnet, 1 Test Dollar = 1 test CKB, real hash |
| 3:30 | Every way money moves: test-mode previews |
| 3:44 | Trust: labelled roadmap and sandbox |
| 4:02 | Close |

The film's Trust line ("Only you can move your money") predates the audit. The landing heading is now **"Your device, your passkey, your rules."** with the threat-model line; use the corrected wording in any new copy.

## Proof and verification

Numbers used in positioning or posts must exist in [evidence/claims.json](../evidence/claims.json) and pass `python scripts/verify_claims.py --claims evidence/claims.json --run --markdown` (11 claims, C1-C11). The deployed hosted site `https://kivo-ashen.vercel.app` passes 9/9 hosted HTTP probes, 61 hosted browser assertions and 489 hosted tour + screen-map assertions in Interactive Sandbox (C9/C10/C11); local sandbox HTTP probes and 263 Vitest tests in 10 files pass (C1-C4); the post-guard live Fiber Testnet UI run on 2026-12-19 settled three $1.50 payments from 3 fresh synthetic verification wallets in 213, 216 and 208 ms with $0.00 measured fee and moved the channel owner local 172.15 -> 167.65 CKB (C7/C8; sample hash `0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3`, all three in `evidence/live-runs-2026-12-19/payments.json`); earlier pre-guard recorded run: 205 ms, $0.00 fee, hash `0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e` (C5); external testnet users are owner-reported without an exact count in the repo (C6), separate from the 3 verified test wallets. Do not add a number that is not in the ledger.

## Audience and go-to-market (summary)

Primary audience: diaspora senders and remote earners (UK, US, Europe) supporting students and family in Nigeria, Kenya and Indonesia, plus local parents and family shops. Corridor-first wedge: university students and young diaspora earners on UK/US to Nigeria. Market sizing, revenue model and the 100-family pilot are internal planning assumptions, not measured results; see [PROJECT_IDEA.md](PROJECT_IDEA.md) and the README "Market & GTM" section.
