"""
Role → permission resolution (Team 3 owns roles; modules own their permission keys).

Production: bundles are read from platform.roles / platform.role_permissions.
Installation: seed_default_roles() returns the contract's default bundles as
system configuration rows (no users, no demo accounts).
"""
from __future__ import annotations

import json
import pathlib
from typing import Iterable

CONTRACT = pathlib.Path(__file__).resolve().parents[1].parent / "roles-permissions-contract.json"


def load_catalogue(path: pathlib.Path = CONTRACT) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def validate_role_bundle(permissions: Iterable[str], catalogue: dict) -> list[str]:
    """Unknown keys an admin tried to put into a role (reject the save if non-empty)."""
    keys = {p["key"] for p in catalogue["permissions"]}
    return sorted(p for p in permissions if p != "*" and p not in keys)


def effective_permissions(role_bundles: Iterable[Iterable[str]], catalogue: dict) -> set[str]:
    keys = {p["key"] for p in catalogue["permissions"]}
    out: set[str] = set()
    for bundle in role_bundles:
        for p in bundle:
            out |= keys if p == "*" else {p} & keys
    return out


def seed_default_roles(catalogue: dict) -> list[dict]:
    return [{"key": r["key"], "name": r["name"], "system": r.get("system", r["key"] == "super_admin"),
             "permissions": sorted(r["permissions"])} for r in catalogue["default_roles"]]
