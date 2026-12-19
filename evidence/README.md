# Evidence ledger

`evidence/claims.json` is the single place where Kivo's headline numbers live. Every README number should match a claim here. `scripts/verify_claims.py` validates the ledger and, with `--run`, executes each claim's command.

```bash
# validate + run every claim command, then print the README proof table
python scripts/verify_claims.py --claims evidence/claims.json --run --markdown
```

Node 22+ and Python 3 are enough. The HTTP claims need a production build first (`npm run build`); `scripts/http-evidence.mjs` starts `next start` on a free local port with the Fiber RPC URLs pointed at a closed port, so the app runs in labelled Interactive Sandbox mode, and generates a fresh session secret in memory for each run.

## Claim kinds used here

| Kind | Meaning in this ledger | Reproducible by command? |
|---|---|---|
| `measured` | Observed on a real run of the committed code: real HTTP requests against the local production build (C1, C2, C3) or the committed test runner (C4). | Yes. C1 to C3 spawn `next start` via `scripts/http-evidence.mjs`; C4 runs `npm test`. |
| `testnet` | Recorded from the local two-node CKB Testnet setup (C5) or reported by the owner (C6). Not hosted, not re-run by the verifier. | The command checks the recorded facts are consistent with the receipts. It does not re-run `fnn` nodes. C5 needs the local setup in `docs/LIVE_FIBER_DEMO.md` to reproduce for real. |

No `onchain`, `mainnet`, `live`, `modelled`, `simulated` or `planned` claims are listed because no README number currently depends on them. If a future number is modelled (for example a market size or fee saving), add it with kind `modelled` or `planned` and never present it as measured.

## Files

| File | What it is |
|---|---|
| [claims.json](claims.json) | The ledger: id, claim, value, kind, receipt, command. |
| [receipts/http-in-cap.txt](receipts/http-in-cap.txt) | Captured output of `node scripts/http-evidence.mjs --check in-cap`: $1.50 settles in sandbox, `recipientMode` present, server spent total and balance update. |
| [receipts/http-over-cap.txt](receipts/http-over-cap.txt) | Captured output for the $12.00 spend refused with 403 `KEY_TAP_LIMIT`; session unchanged. |
| [receipts/http-tamper.txt](receipts/http-tamper.txt) | Captured output for the tampered `key` / `rules` / `ownerBalanceUsd` body (400 `POLICY_STATE_NOT_ACCEPTED`), the refusal still holding, and `expiresAt: "not-a-date"` rejected. |
| [receipts/http-status.txt](receipts/http-status.txt) | Captured output of `GET /api/fiber/status` showing `mode: "sandbox"` with both nodes unreachable. |
| [receipts/http-session.txt](receipts/http-session.txt) | Captured output of the opaque HttpOnly session bootstrap (`liveAuthorized: false` without the owner token). |
| [receipts/http-no-session.txt](receipts/http-no-session.txt) | Captured output for the old unauthenticated bypass bodies: policy fields give 400, intent-only without a session gives 401. |
| [receipts/npm-test.txt](receipts/npm-test.txt) | Captured output of `npm test`: 240 tests in 9 files passing. |
| [live-runs.md](live-runs.md) | Recorded facts from the local two-node Fiber Testnet runs: nodes, version, channel, full payment hashes, 205 ms, $0.00 measured fee, final channel balances. Docs/screenshot evidence; raw RPC logs are not committed. |
| [testnet-pilot.md](testnet-pilot.md) | Owner-reported note on real testnet users. Testnet only, no real funds, no personal data. Placeholder for exact count, dates and corridors. |

## Honest limits

- The `measured` HTTP receipts were captured against a **local production build** (`next start`) with Fiber nodes unreachable, because the audit-fixes branch has not been deployed to Vercel yet. The same route code is what runs in Interactive Sandbox on Vercel once deployed. Hosted deployment status is tracked in the final sprint report, not claimed here.
- `scripts/http-evidence.mjs` generates the session secret and live token randomly in memory for each run and passes them only to the child server process. No production secret is stored in the repository.
- C5 and C6 are not re-executed by `verify_claims.py --run`. Their commands (`python scripts/check_recorded_evidence.py --live-runs` and `--testnet-pilot`) verify that the recorded receipts contain the claimed facts. Treat C5 as recorded local-testnet evidence, and C6 as owner-reported.
- Do not add a number to the README unless it has a claim here or is clearly labelled as an assumption.
