#!/usr/bin/env python3
"""Validate and optionally run every claim in evidence/claims.json.

The ledger is the single source of truth for numbers that appear in the README,
launch post, demo video or submission form.

Claim schema (list under "claims"):
  {
    "id": "C1",
    "claim": "One sentence stating the comparison and sample",
    "value": "Number or delta shown to judges",
    "kind": "measured | onchain | mainnet | testnet | live | modelled | simulated | planned",
    "receipt": "evidence/receipts/file.json",     # required for verified kinds
    "command": "python evidence/check.py --claim"  # optional; runs with --run
  }

Examples:
  python verify_claims.py --claims evidence/claims.json
  python verify_claims.py --claims evidence/claims.json --run
  python verify_claims.py --claims evidence/claims.json --markdown

Exit code is non-zero if validation fails or any command fails.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ALLOWED_KINDS = {
    "measured",
    "onchain",
    "mainnet",
    "testnet",
    "live",
    "modelled",
    "simulated",
    "planned",
}
VERIFIED_KINDS = {"measured", "onchain", "mainnet", "testnet", "live"}
PLACEHOLDER_MARKERS = ("TODO", "TBD", "FIXME")


def _safe_stdout() -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def looks_like_placeholder(text: str) -> bool:
    if not isinstance(text, str):
        return True
    stripped = text.strip()
    if not stripped:
        return True
    if stripped.startswith("<") and stripped.endswith(">"):
        return True
    if "<" in stripped and ">" in stripped:
        # Allow genuine comparison text that happens to use angle brackets only if no placeholder word.
        inner = stripped[stripped.find("<") + 1 : stripped.find(">")]
        if inner and not inner.startswith("/") and any(ch.isalpha() or ch == "_" for ch in inner):
            return True
    upper = stripped.upper()
    return any(marker in upper for marker in PLACEHOLDER_MARKERS)


def load_claims(path: Path) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if isinstance(data, dict):
        claims = data.get("claims")
    else:
        claims = data
    if not isinstance(claims, list):
        raise ValueError("claims file must contain a JSON list or an object with a 'claims' list")
    return claims


def validate(claims: list[dict], root: Path) -> tuple[list[str], list[dict]]:
    errors: list[str] = []
    rows: list[dict] = []
    seen_ids: set[str] = set()

    for index, claim in enumerate(claims, start=1):
        prefix = f"claim #{index}"
        if not isinstance(claim, dict):
            errors.append(f"{prefix}: must be an object")
            continue

        cid = str(claim.get("id", "")).strip() or prefix
        if cid in seen_ids:
            errors.append(f"{cid}: duplicate id")
        seen_ids.add(cid)

        kind = str(claim.get("kind", "")).strip().lower()
        if kind not in ALLOWED_KINDS:
            errors.append(f"{cid}: kind must be one of {sorted(ALLOWED_KINDS)} (got {kind!r})")

        for field in ("claim", "value"):
            value = claim.get(field)
            if value is None or str(value).strip() == "":
                errors.append(f"{cid}: missing '{field}'")
            elif looks_like_placeholder(str(value)):
                errors.append(f"{cid}: '{field}' still looks like a placeholder: {value!r}")

        receipt = claim.get("receipt")
        receipt_ok = False
        if receipt is None or str(receipt).strip() == "":
            if kind in VERIFIED_KINDS:
                errors.append(f"{cid}: kind '{kind}' requires a receipt path")
        elif looks_like_placeholder(str(receipt)):
            errors.append(f"{cid}: receipt path still looks like a placeholder: {receipt!r}")
        else:
            receipt_path = (root / str(receipt)).resolve()
            if not receipt_path.exists():
                errors.append(f"{cid}: receipt not found: {receipt} (resolved from {root})")
            else:
                receipt_ok = True

        command = claim.get("command")
        command_present = isinstance(command, str) and command.strip() != ""
        if command_present and looks_like_placeholder(str(command)):
            errors.append(f"{cid}: command still looks like a placeholder: {command!r}")
            command_present = False

        if kind in VERIFIED_KINDS and not command_present:
            # Not fatal: some claims are manual or verified by another script, but judge-readiness wants a command.
            rows.append({"id": cid, "claim": claim, "command_present": False, "warn": True})
        else:
            rows.append({"id": cid, "claim": claim, "command_present": command_present, "warn": False})

        claim["_id"] = cid
        claim["_kind"] = kind
        claim["_receipt_ok"] = receipt_ok
        claim["_command_present"] = command_present

    return errors, rows


def run_commands(claims: list[dict], root: Path) -> tuple[int, int]:
    passed = failed = 0
    for claim in claims:
        cid = claim.get("_id", "?")
        command = claim.get("command")
        if not claim.get("_command_present"):
            print(f"SKIP {cid}: no command")
            continue
        print(f"RUN  {cid}: {command}")
        try:
            proc = subprocess.run(
                command,
                shell=True,
                cwd=str(root),
                capture_output=True,
                text=True,
                timeout=900,
            )
        except subprocess.TimeoutExpired:
            failed += 1
            print(f"FAIL {cid}: timed out after 900s")
            continue
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print(f"FAIL {cid}: could not run command: {exc}")
            continue
        tail = (proc.stdout or "").strip().splitlines()[-3:]
        if proc.returncode == 0:
            passed += 1
            print(f"PASS {cid}" + (f": {' | '.join(tail)}" if tail else ""))
        else:
            failed += 1
            err_tail = (proc.stderr or "").strip().splitlines()[-3:]
            detail = " | ".join(tail or err_tail)
            print(f"FAIL {cid}: exit {proc.returncode}" + (f": {detail}" if detail else ""))
    return passed, failed


def markdown_table(claims: list[dict]) -> str:
    lines = ["| Number | What it means | Receipt |", "| --- | --- | --- |"]
    for claim in claims:
        value = str(claim.get("value", "")).strip()
        meaning = str(claim.get("claim", "")).strip()
        receipt = str(claim.get("receipt", "")).strip()
        kind = str(claim.get("kind", "")).strip().lower()
        receipt_cell = f"[receipt]({receipt})" if receipt else f"_{kind or 'unlabelled'}; no receipt_"
        lines.append(f"| **{value}** | {meaning} | {receipt_cell} |")
    return "\n".join(lines)


def main() -> int:
    _safe_stdout()
    parser = argparse.ArgumentParser(description="Validate and optionally run hackathon claim receipts.")
    parser.add_argument("--claims", default="evidence/claims.json", help="Path to claims.json")
    parser.add_argument(
        "--root",
        default=None,
        help="Project root for receipts and commands (default: cwd, or the parent of the claims folder)",
    )
    parser.add_argument("--run", action="store_true", help="Execute each claim's command")
    parser.add_argument("--markdown", action="store_true", help="Print a README proof table")
    args = parser.parse_args()

    script_root = Path(__file__).resolve().parent.parent
    cwd = Path.cwd().resolve()
    raw_claims = Path(args.claims)

    if raw_claims.is_absolute():
        claims_path = raw_claims
    else:
        cwd_candidate = (cwd / raw_claims).resolve()
        script_candidate = (script_root / raw_claims).resolve()
        if cwd_candidate.exists():
            claims_path = cwd_candidate
        elif script_candidate.exists():
            claims_path = script_candidate
        else:
            claims_path = cwd_candidate

    if args.root is not None:
        root = Path(args.root).resolve()
    elif claims_path.parent.name.lower() == "evidence":
        root = claims_path.parent.parent
    else:
        root = cwd

    if not claims_path.is_file():
        print(f"ERROR: claims file not found: {claims_path}", file=sys.stderr)
        print("Hint: run scripts/init_sprint.py to create a sprint workspace.", file=sys.stderr)
        return 1

    try:
        claims = load_claims(claims_path)
    except Exception as exc:  # noqa: BLE001
        print(f"ERROR: could not read claims file: {exc}", file=sys.stderr)
        return 1

    if not claims:
        print("ERROR: no claims in ledger yet.", file=sys.stderr)
        return 1

    errors, rows = validate(claims, root)

    print(f"Claims file: {claims_path}")
    print(f"Root: {root}")
    print("")
    print("ID | Kind | Value | Receipt | Command | Claim")
    print("-" * 100)
    for row in rows:
        c = row["claim"]
        receipt_state = "OK" if c.get("_receipt_ok") else ("-" if not c.get("receipt") else "MISSING")
        cmd_state = "present" if c.get("_command_present") else ("MISSING" if row["warn"] else "-")
        print(
            f"{c.get('_id', '?')} | {c.get('_kind', '?')} | {c.get('value', '')} | "
            f"{receipt_state} | {cmd_state} | {c.get('claim', '')}"
        )

    for row in rows:
        if row["warn"]:
            c = row["claim"]
            print(
                f"WARN {c.get('_id', '?')}: verified kind has no command; a judge cannot reproduce it in 60 seconds."
            )

    if errors:
        print("")
        print("VALIDATION ERRORS:")
        for err in errors:
            print(f"  - {err}")

    failures = 0
    if args.run and not errors:
        print("")
        passed, failed = run_commands(claims, root)
        failures = failed
        print("")
        print(f"Commands: {passed} passed, {failed} failed")

    if args.markdown:
        print("")
        print(markdown_table(claims))

    print("")
    ok = not errors and failures == 0
    print(
        f"RESULT: {'PASS' if ok else 'FAIL'} | claims={len(claims)} errors={len(errors)} command_failures={failures}"
    )
    if not ok:
        print("Fix every error before any number appears in the README, launch post or submission.")
    else:
        print("Ledger is judge-ready. Paste the --markdown table into the README proof section.")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
