#!/usr/bin/env python3
"""Check that recorded (non-hosted) evidence claims have matching receipts.

This does not re-run the local Fiber Testnet nodes. It asserts that the facts
quoted in evidence/claims.json are present in the recorded evidence files:

  python scripts/check_recorded_evidence.py
  python scripts/check_recorded_evidence.py --live-runs
  python scripts/check_recorded_evidence.py --testnet-pilot

Live testnet runs happened on a developer machine with two local fnn nodes.
Re-running them needs fnn v0.10.1, a funded CKB Testnet channel and the setup
in docs/LIVE_FIBER_DEMO.md. The hosted demo is Interactive Sandbox only.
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

# Exact recorded facts from the local two-node Fiber Testnet run (docs/LIVE_FIBER_DEMO.md).
LIVE_RUN_FACTS = [
    "0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e",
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
    "Testnet pilot notes (owner-reported)",
    "small group of real testnet users",
    "owner-reported",
    "no real funds",
    "No personal data",
]


def _safe_stdout() -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def check_live_runs() -> list[str]:
    errors: list[str] = []
    if not LIVE_RUNS.is_file():
        return [f"missing {LIVE_RUNS.relative_to(ROOT)}"]
    text = LIVE_RUNS.read_text(encoding="utf-8")
    for fact in LIVE_RUN_FACTS:
        if fact.lower() not in text.lower():
            errors.append(f"evidence/live-runs.md is missing recorded fact: {fact}")
    claim = next((c for c in load_claims() if c.get("id") == "C5"), None)
    if claim is None:
        errors.append("evidence/claims.json is missing claim C5")
    else:
        value = str(claim.get("value", ""))
        receipt = str(claim.get("receipt", ""))
        for fact in ("205 ms", "$0.00", LIVE_RUN_FACTS[0]):
            if fact not in value:
                errors.append(f"claims.json C5 value is missing: {fact}")
        if receipt != "evidence/live-runs.md":
            errors.append(f"claims.json C5 receipt should be evidence/live-runs.md (got {receipt!r})")
        if claim.get("kind") != "testnet":
            errors.append("claims.json C5 kind should be testnet")
    for doc in ("evidence/live-runs.md", "docs/LIVE_FIBER_DEMO.md"):
        path = ROOT / doc
        if path.is_file() and LIVE_RUN_FACTS[0] not in path.read_text(encoding="utf-8"):
            errors.append(f"{doc} does not contain the full recorded $1.50 hash")
    return errors


def check_testnet_pilot() -> list[str]:
    errors: list[str] = []
    if not TESTNET_PILOT.is_file():
        return ["missing evidence/testnet-pilot.md"]
    text = TESTNET_PILOT.read_text(encoding="utf-8")
    for fact in PILOT_FACTS:
        if fact.lower() not in text.lower():
            errors.append(f"evidence/testnet-pilot.md is missing: {fact}")
    claim = next((c for c in load_claims() if c.get("id") == "C6"), None)
    if claim is None:
        errors.append("evidence/claims.json is missing claim C6")
    else:
        if claim.get("kind") != "testnet":
            errors.append("claims.json C6 kind should be testnet")
        if claim.get("receipt") != "evidence/testnet-pilot.md":
            errors.append("claims.json C6 receipt should be evidence/testnet-pilot.md")
        if "owner-reported" not in str(claim.get("value", "")).lower():
            errors.append("claims.json C6 value must be marked owner-reported")
    return errors


def load_claims() -> list[dict]:
    data = json.loads(CLAIMS.read_text(encoding="utf-8"))
    claims = data.get("claims") if isinstance(data, dict) else data
    return claims if isinstance(claims, list) else []


def main() -> int:
    _safe_stdout()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live-runs", action="store_true", help="only check the recorded live-run facts")
    parser.add_argument("--testnet-pilot", action="store_true", help="only check the owner-reported testnet pilot note")
    args = parser.parse_args()

    only_one = args.live_runs or args.testnet_pilot
    errors: list[str] = []
    if not only_one or args.live_runs:
        errors.extend(check_live_runs())
    if not only_one or args.testnet_pilot:
        errors.extend(check_testnet_pilot())

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        print(f"RESULT: FAIL ({len(errors)} problems)")
        return 1
    if args.live_runs:
        print("OK: evidence/live-runs.md records the local two-node Fiber Testnet facts (hash, 205 ms, $0.00 fee, nodes, channel).")
        print("Note: recorded docs/screenshot evidence; raw fnn RPC logs are not committed and this does not re-run the nodes.")
    elif args.testnet_pilot:
        print("OK: evidence/testnet-pilot.md is marked owner-reported, testnet-only, no real funds, no personal data.")
    else:
        print("OK: recorded evidence receipts match evidence/claims.json (live runs + owner-reported testnet pilot).")
    print("RESULT: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
