#!/usr/bin/env python3
"""Check that recorded (non-hosted-probe) evidence matches evidence/claims.json.

This does not re-run the local Fiber Testnet nodes or re-execute the hosted
browser check. It asserts that the facts quoted in the ledger are present in
the committed receipts:

  python scripts/check_recorded_evidence.py
  python scripts/check_recorded_evidence.py --live-runs
  python scripts/check_recorded_evidence.py --testnet-pilot
  python scripts/check_recorded_evidence.py --live-run-2026-12-19

The hosted HTTP, browser and Judge Tour claims (C9, C10, C11) are
re-executed by their own commands (scripts/hosted-evidence.mjs,
scripts/hosted-browser-check.mjs, scripts/tour-browser-check.mjs); this
script checks their committed receipts are present and consistent.
Live Fiber runs need two local fnn nodes plus an owner live token; the setup
is in docs/LIVE_FIBER_DEMO.md.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLAIMS = ROOT / "evidence" / "claims.json"
LIVE_RUNS = ROOT / "evidence" / "live-runs.md"
TESTNET_PILOT = ROOT / "evidence" / "testnet-pilot.md"
LIVE_RUN_DIR = ROOT / "evidence" / "live-runs-2026-12-19"
HOSTED_DIR = ROOT / "evidence" / "receipts" / "hosted"
TOUR_HOSTED_DIR = ROOT / "evidence" / "receipts" / "tour" / "hosted"

LEGACY_HASH = "0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e"
POST_GUARD_HASHES = [
    "0xb64da90c474f25fc037cbf57b3326e0981d4de03cb38af3e09d047df043502f3",
    "0x0e2bfbe2006a13391a9c791de5131066eb6b5eedf601c65dec1e0d751d89c996",
    "0x8e335ab82d5c42166fd137bf0d0b0510145b1d98b9ef263fc4b8cc67b254f8df",
]
POST_GUARD_LATENCIES = [213, 216, 208]

LEGACY_FACTS = [
    LEGACY_HASH,
    "205 ms",
    "$0.00",
    "kivo-owner",
    "kivo-recipient",
    "v0.10.1",
    "0xcfd42bd25b698d2c17c35d8800a0e9781ab6019f814ca09685cea89c0964252b",
    "0x13f021518af36a59e5f2a8fac8994b6b48bc1a66c286e41eb71d47c09a12111100000000",
    "500 CKB",
    "single configured recipient",
]

PILOT_FACTS = [
    "Owner-reported external users",
    "small group of real testnet users",
    "owner-reported",
    "Verified testnet sessions",
    "3 fresh testnet wallets",
    "synthetic verification",
    "not external customers",
    "Audit Owner",
    "Audit Teen",
    "Audit Carer",
    "NGN",
    "IDR",
    "2026-12-19",
    "no real funds",
    "No personal data",
    "testnet is the hackathon's expected environment",
]


def _safe_stdout() -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def load_claims() -> list[dict]:
    data = json.loads(CLAIMS.read_text(encoding="utf-8"))
    claims = data.get("claims") if isinstance(data, dict) else data
    return claims if isinstance(claims, list) else []


def claim(claims: list[dict], cid: str) -> dict:
    return next((c for c in claims if c.get("id") == cid), {})


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8") if path.is_file() else ""


def check_live_runs() -> list[str]:
    errors: list[str] = []
    if not LIVE_RUNS.is_file():
        return ["missing evidence/live-runs.md"]
    text = read_text(LIVE_RUNS)
    for fact in LEGACY_FACTS:
        if fact.lower() not in text.lower():
            errors.append(f"evidence/live-runs.md is missing recorded legacy fact: {fact}")
    for doc in ("evidence/live-runs.md", "docs/LIVE_FIBER_DEMO.md"):
        if LEGACY_HASH not in read_text(ROOT / doc):
            errors.append(f"{doc} does not contain the full recorded pre-guard $1.50 hash")
    c5 = claim(load_claims(), "C5")
    if not c5:
        errors.append("evidence/claims.json is missing claim C5")
    else:
        value = str(c5.get("value", ""))
        for fact in ("205 ms", "$0.00", LEGACY_HASH):
            if fact not in value:
                errors.append(f"claims.json C5 value is missing: {fact}")
        if c5.get("kind") != "testnet":
            errors.append("claims.json C5 kind should be testnet")
        if c5.get("receipt") != "evidence/live-runs.md":
            errors.append("claims.json C5 receipt should be evidence/live-runs.md")
    return errors


def check_testnet_pilot() -> list[str]:
    errors: list[str] = []
    if not TESTNET_PILOT.is_file():
        return ["missing evidence/testnet-pilot.md"]
    text = read_text(TESTNET_PILOT)
    for fact in PILOT_FACTS:
        if fact.lower() not in text.lower():
            errors.append(f"evidence/testnet-pilot.md is missing: {fact}")
    owner_marker = "<!-- " + "OWNER"
    owner_note = "OWNER" + ":"
    if owner_marker in text or owner_note in text:
        errors.append("evidence/testnet-pilot.md still contains an unresolved owner note")
    for h in POST_GUARD_HASHES:
        if h not in text:
            errors.append(f"evidence/testnet-pilot.md is missing post-guard run hash {h}")
    claims = load_claims()
    c6 = claim(claims, "C6")
    c8 = claim(claims, "C8")
    if not c6:
        errors.append("evidence/claims.json is missing claim C6")
    else:
        if c6.get("kind") != "testnet" or c6.get("receipt") != "evidence/testnet-pilot.md":
            errors.append("claims.json C6 must be kind testnet with receipt evidence/testnet-pilot.md")
        if "owner-reported" not in str(c6.get("value", "")).lower():
            errors.append("claims.json C6 value must be marked owner-reported")
        if "real testnet users" not in str(c6.get("claim", "")).lower():
            errors.append("claims.json C6 should describe owner-reported real testnet users")
    if not c8:
        errors.append("evidence/claims.json is missing claim C8")
    else:
        if c8.get("kind") != "testnet" or c8.get("receipt") != "evidence/testnet-pilot.md":
            errors.append("claims.json C8 must be kind testnet with receipt evidence/testnet-pilot.md")
        val = str(c8.get("value", "")).lower()
        if "3 fresh testnet wallets" not in val or "not external customers" not in val:
            errors.append("claims.json C8 value must state 3 fresh testnet wallets and that they are not external customers")
    return errors


def check_post_guard_run() -> list[str]:
    errors: list[str] = []
    receipt = LIVE_RUN_DIR / "run-receipt.txt"
    run_json = LIVE_RUN_DIR / "live-run.json"
    payments_json = LIVE_RUN_DIR / "payments.json"
    for p in (receipt, run_json, payments_json):
        if not p.is_file():
            errors.append(f"missing {p.relative_to(ROOT)}")
    if errors:
        return errors
    receipt_text = read_text(receipt)
    if "LIVE TESTNET UI CHECK PASSED (52 assertions)" not in receipt_text:
        errors.append("run-receipt.txt does not contain 'LIVE TESTNET UI CHECK PASSED (52 assertions)'")
    run = json.loads(run_json.read_text(encoding="utf-8"))
    if run.get("result") != "PASS":
        errors.append("live-run.json result is not PASS")
    if len(run.get("wallets", [])) != 3:
        errors.append("live-run.json should record 3 wallets")
    if run.get("nodeInfo", {}).get("owner", {}).get("version") != "0.10.1":
        errors.append("live-run.json should record fnn v0.10.1")
    settled = run.get("settledPayments", [])
    refused = run.get("refusedPayments", [])
    if len(settled) != 3:
        errors.append(f"expected 3 settled live payments, got {len(settled)}")
    else:
        hashes = [p["body"].get("paymentHash") for p in settled]
        latencies = [p["body"].get("latencyMs") for p in settled]
        for p in settled:
            b = p["body"]
            if p.get("httpStatus") != 200 or b.get("status") != "settled" or b.get("mode") != "live":
                errors.append(f"settled payment is not 200 live settled: {b}")
            if b.get("routingFeeUsd") != 0:
                errors.append(f"settled payment fee is not 0: {b}")
            if b.get("recipientMode") != "single_configured_demo_node":
                errors.append(f"settled payment missing recipientMode: {b}")
        if sorted(hashes) != sorted(POST_GUARD_HASHES):
            errors.append("settled payment hashes do not match the recorded post-guard hashes")
        if latencies != POST_GUARD_LATENCIES:
            errors.append(f"settled latencies {latencies} differ from recorded {POST_GUARD_LATENCIES}")
    if len(refused) != 4:
        errors.append(f"expected 4 refused payments, got {len(refused)}")
    else:
        codes = sorted(p["body"].get("ruleTriggered", "") for p in refused)
        if codes != ["KEY_FROZEN", "KEY_TAP_LIMIT", "KEY_TAP_LIMIT", "KEY_TAP_LIMIT"]:
            errors.append(f"unexpected refusal codes: {codes}")
    before = run.get("channelBefore", {})
    after = run.get("channelAfter", {})
    if (before.get("localCkb"), before.get("remoteCkb")) != (172.15, 227.85):
        errors.append(f"unexpected channelBefore balances: {before}")
    if (after.get("localCkb"), after.get("remoteCkb")) != (167.65, 232.35):
        errors.append(f"unexpected channelAfter balances: {after}")
    if run.get("errors"):
        errors.append("live-run.json records console/page errors")
    if len(run.get("checks", [])) != 52:
        errors.append(f"expected 52 recorded assertions, got {len(run.get('checks', []))}")
    payments = json.loads(payments_json.read_text(encoding="utf-8"))
    if len(payments.get("settled", [])) != 3 or len(payments.get("refused", [])) != 4:
        errors.append("payments.json should contain 3 settled and 4 refused payments")
    live_runs_text = read_text(LIVE_RUNS).lower()
    for fact in ("post-guard live fiber testnet ui run (2026-12-19)", *POST_GUARD_HASHES, "172.15", "167.65", "227.85", "232.35"):
        if fact.lower() not in live_runs_text:
            errors.append(f"evidence/live-runs.md is missing post-guard fact: {fact}")
    live_doc = read_text(ROOT / "docs" / "LIVE_FIBER_DEMO.md").lower()
    for fact in ("post-guard live fiber testnet ui run (2026-12-19)", POST_GUARD_HASHES[0], "evidence/live-runs-2026-12-19"):
        if fact.lower() not in live_doc:
            errors.append(f"docs/LIVE_FIBER_DEMO.md is missing post-guard fact: {fact}")
    c7 = claim(load_claims(), "C7")
    if not c7:
        errors.append("evidence/claims.json is missing claim C7")
    else:
        if c7.get("kind") not in ("testnet", "live"):
            errors.append("claims.json C7 kind should be testnet or live")
        if c7.get("receipt") != "evidence/live-runs-2026-12-19/run-receipt.txt":
            errors.append("claims.json C7 receipt should be evidence/live-runs-2026-12-19/run-receipt.txt")
        claim_text = str(c7.get("claim", ""))
        value_text = str(c7.get("value", ""))
        combined = claim_text + " " + value_text
        if POST_GUARD_HASHES[0] not in value_text:
            errors.append("claims.json C7 value should include the sample full payment hash")
        for fact in ("3 fresh", "213", "216", "208", "$0.00", "172.15", "167.65", "227.85", "232.35"):
            if fact not in combined:
                errors.append(f"claims.json C7 is missing recorded fact: {fact}")
        if "payments.json" not in claim_text:
            errors.append("claims.json C7 claim should point to payments.json for all three full hashes")
    return errors


def check_hosted_receipts() -> list[str]:
    errors: list[str] = []
    summary = read_text(HOSTED_DIR / "hosted-summary.txt")
    if "Result: PASS (9/9 checks)" not in summary:
        errors.append("hosted-summary.txt does not show PASS 9/9")
    for name in ("landing", "status", "session", "no-session", "in-cap", "over-cap", "tamper", "invalid-expiry", "preservation"):
        if f"PASS hosted-{name}" not in summary:
            errors.append(f"hosted summary missing PASS hosted-{name}")
        if not (HOSTED_DIR / f"hosted-{name}.txt").is_file():
            errors.append(f"missing hosted-{name}.txt receipt")
    playwright = read_text(HOSTED_DIR / "hosted-playwright.txt")
    if "HOSTED BROWSER CHECK PASSED (61 assertions)" not in playwright:
        errors.append("hosted-playwright.txt does not show 61 passing assertions")
    import re as _re
    if not _re.search(r"0x[0-9a-f]{64}", playwright):
        errors.append("hosted-playwright.txt is missing a captured 64-hex sandbox payment hash")
    if '"recipientMode": "single_configured_demo_node"' not in playwright:
        errors.append("hosted-playwright.txt is missing recipientMode in the captured pay response")
    for fact in ("\"mode\": \"sandbox\"", "KEY_TAP_LIMIT", "KEY_FROZEN"):
        if fact not in playwright:
            errors.append(f"hosted-playwright.txt is missing expected captured fact: {fact}")
    claims = load_claims()
    c9 = claim(claims, "C9")
    c10 = claim(claims, "C10")
    if not c9 or c9.get("kind") != "measured" or c9.get("receipt") != "evidence/receipts/hosted/hosted-summary.txt":
        errors.append("claims.json C9 must be kind measured with receipt evidence/receipts/hosted/hosted-summary.txt")
    if not c10 or c10.get("kind") != "measured" or c10.get("receipt") != "evidence/receipts/hosted/hosted-playwright.txt":
        errors.append("claims.json C10 must be kind measured with receipt evidence/receipts/hosted/hosted-playwright.txt")
    tour = read_text(TOUR_HOSTED_DIR / "tour-check.txt")
    if "RESULT: 490 assertions passed, 0 unexpected browser errors, 7 screenshots saved." not in tour:
        errors.append("tour-check.txt does not show 490 assertions passed with 0 unexpected browser errors and 7 screenshots")
    for fact in (
        "hero CTA opens the tour on step 1 (home)",
        "?tour=1&step=refusal: opens on step 4 (refusal)",
        "screen-map card ckb: lands on /ckb",
        "shareable /?demo=ckb: lands on /ckb",
        "reduced motion: tour opens paused",
        "tour step screenshot image is loaded when the step is shown",
        "Try $12.00 over the $10.00 cap shows the Policy Layer refusal",
    ):
        if fact not in tour:
            errors.append(f"tour-check.txt is missing expected fact: {fact}")
    shots = sorted((TOUR_HOSTED_DIR / "shots").glob("*.jpg")) if (TOUR_HOSTED_DIR / "shots").is_dir() else []
    if len(shots) != 7:
        errors.append(f"evidence/receipts/tour/hosted/shots should hold 7 JPEG shots, found {len(shots)}")
    c11 = claim(claims, "C11")
    if not c11 or c11.get("kind") != "measured" or c11.get("receipt") != "evidence/receipts/tour/hosted/tour-check.txt":
        errors.append("claims.json C11 must be kind measured with receipt evidence/receipts/tour/hosted/tour-check.txt")
    return errors


def main() -> int:
    _safe_stdout()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live-runs", action="store_true", help="legacy pre-guard recorded live-run facts (C5)")
    parser.add_argument("--testnet-pilot", action="store_true", help="owner-reported users + verified testnet wallets (C6, C8)")
    parser.add_argument("--live-run-2026-12-19", action="store_true", help="post-guard live Fiber Testnet UI run (C7)")
    parser.add_argument("--hosted", action="store_true", help="check committed hosted receipt consistency (C9, C10 receipts only)")
    args = parser.parse_args()
    only_one = args.live_runs or args.testnet_pilot or args.live_run_2026_12_19 or args.hosted
    errors: list[str] = []
    ran: list[str] = []
    if not only_one or args.live_runs:
        ran.append("live-runs")
        errors.extend(check_live_runs())
    if not only_one or args.testnet_pilot:
        ran.append("testnet-pilot")
        errors.extend(check_testnet_pilot())
    if not only_one or args.live_run_2026_12_19:
        ran.append("live-run-2026-12-19")
        errors.extend(check_post_guard_run())
    if not only_one or args.hosted:
        ran.append("hosted receipts")
        errors.extend(check_hosted_receipts())

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        print(f"RESULT: FAIL ({len(errors)} problems) in checks: {', '.join(ran)}")
        return 1
    print(
        "OK: recorded evidence is consistent with evidence/claims.json for: "
        + ", ".join(ran)
        + " (C5 legacy pre-guard, C6 owner-reported external users, C7 post-guard UI live run, C8 verified testnet wallets, C9/C10 hosted + C11 tour hosted receipt files)."
    )
    if args.live_runs or args.testnet_pilot or args.live_run_2026_12_19 or not only_one:
        print("Note: recorded local-testnet evidence. These checks validate the committed receipts; they do not re-run fnn or re-execute the UI run.")
    if args.hosted and only_one:
        print("Note: checks receipt files only; run `node scripts/hosted-evidence.mjs --check all` and `node scripts/hosted-browser-check.mjs` to re-probe the deployed site.")
    print("RESULT: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
