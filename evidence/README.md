# Evidence ledger

`evidence/claims.json` is the single place where Kivo's headline numbers live. Every README number should match a claim here. `scripts/verify_claims.py` validates the ledger and, with `--run`, executes each claim's command.

```bash
# validate + run every claim command, then print the README proof table
python scripts/verify_claims.py --claims evidence/claims.json --run --markdown
```

Node 22+ and Python 3 are enough. `npm ci` installs `vitest` and `playwright-core`. The local HTTP claims need a production build first (`npm run build`); `scripts/http-evidence.mjs` starts `next start` on a free local port with the Fiber RPC URLs pointed at a closed port, so the app runs in labelled Interactive Sandbox mode, with fresh per-run secrets in memory. The hosted claims call the deployed site; the hosted browser claim needs a Chromium/Chrome binary (`scripts/lib/find-chrome.mjs` locates one from `CHROME_PATH`, installed Chrome/Edge, or Playwright's browser cache).

## Claim kinds used here

| Kind | Meaning in this ledger | Reproducible by command? |
| --- | --- | --- |
| `measured` | Observed on a real run of the committed code or deployed site: local HTTP probes (C1-C3), the committed Vitest runner (C4), real HTTP probes against the deployed production site (C9), a real headless-Chromium check of the deployed demo flow (C10), and a real headless-Chromium check of the deployed Judge Tour + screen map + deep links (C11). | Yes. C1-C3 spawn a local production server via `scripts/http-evidence.mjs`; C4 runs `npm test`; C9 runs `node scripts/hosted-evidence.mjs --check all`; C10 runs `node scripts/hosted-browser-check.mjs`; C11 runs `node scripts/tour-browser-check.mjs --base-url https://kivo-ashen.vercel.app`. |
| `testnet` | Recorded from the local two-node CKB Testnet setup or reported by the owner: earlier pre-guard live runs (C5), owner-reported external testnet users (C6), the post-guard live Fiber Testnet UI run on 2026-12-19 (C7), and the 3 fresh testnet wallets used in that run (C8). | C5/C6/C7/C8 use `python scripts/check_recorded_evidence.py` flags that check the recorded facts are consistent with the receipts. They do not re-run `fnn`. Re-running the live UI run needs the two local nodes, a local live-mode build and `node scripts/live-testnet-check.mjs` (spends 4.5 test CKB). |

No `onchain`, `mainnet`, `live`, `modelled`, `simulated` or `planned` claims are listed in the ledger. Market sizing in the README and docs is labelled as internal assumptions, not claims.

## Files

| File | What it is |
| --- | --- |
| [claims.json](claims.json) | The ledger: 11 claims (C1-C11) with id, claim, value, kind, receipt, command. |
| [receipts/http-in-cap.txt](receipts/http-in-cap.txt) | Local captured output of `node scripts/http-evidence.mjs --check in-cap`: $1.50 settles in sandbox, `recipientMode` present, server spent 1.50 -> 3.00 and balance 45 -> 43.50. |
| [receipts/http-over-cap.txt](receipts/http-over-cap.txt) | Local captured output for the $12.00 spend refused with 403 `KEY_TAP_LIMIT`; session unchanged. |
| [receipts/http-tamper.txt](receipts/http-tamper.txt) | Local captured output for the tampered `key` / `rules` / `ownerBalanceUsd` body (400 `POLICY_STATE_NOT_ACCEPTED`), the refusal still holding, and `expiresAt: "not-a-date"` rejected. |
| [receipts/http-status.txt](receipts/http-status.txt) | Local captured output of `GET /api/fiber/status` showing `mode: "sandbox"` with both nodes unreachable. |
| [receipts/http-session.txt](receipts/http-session.txt) | Local captured output of the opaque HttpOnly session bootstrap (`liveAuthorized: false` without the owner token). |
| [receipts/http-no-session.txt](receipts/http-no-session.txt) | Local captured output for the old unauthenticated bypass bodies: policy fields give 400, intent-only without a session gives 401. |
| [receipts/npm-test.txt](receipts/npm-test.txt) | Captured output of `npm test`: 263 tests in 10 files passing. |
| [receipts/hosted/](receipts/hosted/) | **Deployed production** receipts from `scripts/hosted-evidence.mjs` against `https://kivo-ashen.vercel.app` (C9: `hosted-summary.txt` + 9 per-check files), and `hosted-playwright.txt` + `screenshots/` from `scripts/hosted-browser-check.mjs` (C10, 61 assertions, 1440x900 / 430x932 / 390x844). |
| [receipts/tour/hosted/](receipts/tour/hosted/) | **Deployed production** receipt from `scripts/tour-browser-check.mjs` against `https://kivo-ashen.vercel.app` (C11: `tour-check.txt`, 490 assertions on the Judge Tour, 14 screen-map cards, fresh-context deep links and the in-app flows) plus 7 small JPEG shots in `shots/` (desktop + mobile 390x844). |
| [live-runs.md](live-runs.md) | Recorded local two-node Fiber Testnet facts: legacy pre-guard runs (205 ms film run, channel history) **and** the post-guard 2026-12-19 UI run timeline (172.15 -> 167.65 CKB owner local). |
| [live-runs-2026-12-19/](live-runs-2026-12-19/) | Post-guard live Fiber Testnet UI run: `run-receipt.txt` (52 assertions), `live-run.json`, `payments.json`, and 9 sanitized `screenshots/*.jpg` across three fresh synthetic verification wallets. |
| [testnet-pilot.md](testnet-pilot.md) | Owner-reported external testnet users (no exact count in repo) **and** the 3 verified fresh testnet wallets used in the post-guard run (synthetic verification personas, not external customers). Testnet only, no real funds, no personal data. |

## Honest limits

- The local `measured` HTTP receipts were captured against a **local production build** (`next start`) with Fiber nodes unreachable, so the sandbox Policy Layer and session behaviour are exercised there. The **hosted** receipts in `receipts/hosted/` are real HTTP and headless-Chromium checks against the deployed Vercel production alias (`https://kivo-ashen.vercel.app`, serving `main` after the audit-fixes merge); hosted is Interactive Sandbox only.
- `scripts/http-evidence.mjs` and `scripts/hosted-evidence.mjs` never store production secrets. The local script generates fresh session/live-token values in memory for its child server; the hosted script opens fresh anonymous sandbox sessions and prints cookie flags only, never cookie values.
- C5-C8 are not re-executed as live payments by `verify_claims.py --run`; their commands (`python scripts/check_recorded_evidence.py --live-runs`, `--testnet-pilot`, `--live-run-2026-12-19`) check the recorded receipts and JSON. The post-guard live run was executed through the real UI with `scripts/live-testnet-check.mjs` against the local `fnn` nodes and moved 4.5 test CKB (recorded run); an initial harness attempt with an over-strict console filter also moved 4.5 test CKB, see [live-runs.md](live-runs.md).
- The three post-guard testnet wallets are synthetic verification personas, not external customers. External testnet usage is owner-reported only; exact external count, dates and corridors were not supplied to the repo and are not invented.
- Do not add a number to the README unless it has a claim here or is clearly labelled as an assumption.
