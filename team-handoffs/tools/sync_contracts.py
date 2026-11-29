"""
Copies every contract from its single owner location to the consumer packages.

    python team-handoffs/tools/sync_contracts.py           # write copies
    python team-handoffs/tools/sync_contracts.py --check   # CI: exit 1 if any copy drifted

Copies are never edited by hand. The owner edits the canonical file, bumps the
contract version (integration/contract-versioning.md) and re-runs this script.
"""
from __future__ import annotations

import filecmp
import hashlib
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
T1, T2, T3, SH = (ROOT / "team-1-academic/OUTPUT", ROOT / "team-2-ai/OUTPUT", ROOT / "team-3-platform/OUTPUT", ROOT / "shared")

VENDOR_HEADER = (
    "# ─────────────────────────────────────────────────────────────────────────────\n"
    "# VENDORED READ-ONLY COPY — DO NOT EDIT.\n"
    "# Source: team-handoffs/team-1-academic/OUTPUT/academic-module/edupules_academic/calculation.py\n"
    "# Refresh: python team-handoffs/tools/sync_contracts.py  (CI: --check)\n"
    "# Team 2 must not change or re-implement these calculations.\n"
    "# ─────────────────────────────────────────────────────────────────────────────\n")

# (source, destination) — files
FILES = [
    (T3 / "user-identity-contract.json", SH / "user-identity-contract.json"),
    (T3 / "roles-permissions-contract.json", SH / "python/edupules_auth/edupules_auth/contracts/roles-permissions-contract.json"),
]
CONTRACT_COPIES = {
    "team-1-academic": [SH / "authentication-contract.json", T3 / "user-identity-contract.json",
                        T3 / "roles-permissions-contract.json", T3 / "notification-event-contract.json",
                        T2 / "academic-feature-input-schema.json", SH / "shared-entities.json"],
    "team-2-ai": [T1 / "academic-entities.json", T1 / "academic-api-contract.yaml", T1 / "academic-calculation-contract.json",
                  T1 / "academic-regulations-template.json", SH / "authentication-contract.json",
                  T3 / "user-identity-contract.json", T3 / "roles-permissions-contract.json",
                  T3 / "notification-event-contract.json", SH / "shared-entities.json"],
    "team-3-platform": [SH / "authentication-contract.json", T1 / "academic-entities.json", T2 / "ai-event-contract.json",
                        T2 / "risk-prediction-output-schema.json", SH / "shared-entities.json"],
}
for team, srcs in CONTRACT_COPIES.items():
    FILES += [(s, ROOT / team / "INPUT/contracts" / s.name) for s in srcs]

# (source dir, destination dir) — whole packages
DIRS = [
    (SH / "python/edupules_auth", ROOT / "team-1-academic/INPUT/auth-provider"),
    (SH / "python/edupules_auth", ROOT / "team-2-ai/INPUT/auth-provider"),
]
VENDORED = [(T1 / "academic-module/edupules_academic/calculation.py",
             ROOT / "team-2-ai/INPUT/academic-provider/edupules_academic_provider/calculation.py")]
IGNORE = shutil.ignore_patterns("__pycache__", "*.pyc", ".pytest_cache")


def _sha(p: pathlib.Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def _tree(d: pathlib.Path) -> dict:
    return {str(p.relative_to(d)): _sha(p) for p in sorted(d.rglob("*"))
            if p.is_file() and "__pycache__" not in p.parts and ".pytest_cache" not in p.parts}


def main(check: bool) -> int:
    drift: list[str] = []
    for src, dst in FILES:
        if not dst.exists() or not filecmp.cmp(src, dst, shallow=False):
            drift.append(str(dst.relative_to(ROOT)))
            if not check:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, dst)
    for src, dst in DIRS:
        if not dst.exists() or _tree(src) != _tree(dst):
            drift.append(str(dst.relative_to(ROOT)) + "/")
            if not check:
                shutil.copytree(src, dst, dirs_exist_ok=True, ignore=IGNORE)
    for src, dst in VENDORED:
        want = VENDOR_HEADER + src.read_text(encoding="utf-8")
        if not dst.exists() or dst.read_text(encoding="utf-8") != want:
            drift.append(str(dst.relative_to(ROOT)))
            if not check:
                dst.write_text(want, encoding="utf-8")
    if not check:
        for team, srcs in CONTRACT_COPIES.items():
            d = ROOT / team / "INPUT/contracts"
            manifest = {"generated_by": "team-handoffs/tools/sync_contracts.py", "do_not_edit": True,
                        "files": {s.name: {"source": str(s.relative_to(ROOT)), "sha256": _sha(s),
                                           "version": _version(s)} for s in srcs}}
            (d / "MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    if check:
        if drift:
            print("Contract copies out of date (run tools/sync_contracts.py):\n  " + "\n  ".join(drift))
            return 1
        print(f"OK — {len(FILES)} files, {len(DIRS)} packages, {len(VENDORED)} vendored modules in sync")
        return 0
    print(f"synced {len(drift)} item(s)" + (":\n  " + "\n  ".join(drift) if drift else ""))
    return 0


def _version(p: pathlib.Path):
    if p.suffix == ".json":
        return json.loads(p.read_text(encoding="utf-8")).get("x-contract", {}).get("version")
    for line in p.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("version:"):
            return line.split(":", 1)[1].strip()
    return None


if __name__ == "__main__":
    sys.exit(main("--check" in sys.argv))
