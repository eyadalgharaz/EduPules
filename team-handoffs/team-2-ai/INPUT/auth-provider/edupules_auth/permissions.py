"""
Permission evaluation per roles-permissions-contract 1.x.

Authorization checks PERMISSION KEYS, never role names. Role → permission
bundles come from Team 3 (platform.role_permissions); the default bundles in
the contract are used only by the dev provider to build fixture principals.
Object scope (section_teacher / advisee / self) is evaluated by the owning
module (Team 1 AcademicScopeResolver), not here.
"""
from __future__ import annotations

import json
import pathlib
from functools import lru_cache
from typing import Optional

CONTRACT = pathlib.Path(__file__).resolve().parent / "contracts" / "roles-permissions-contract.json"


@lru_cache(maxsize=1)
def catalogue() -> dict:
    return json.loads(CONTRACT.read_text(encoding="utf-8"))


def permission_keys() -> set[str]:
    return {p["key"] for p in catalogue()["permissions"]}


def scope_rule(permission: str) -> Optional[str]:
    for p in catalogue()["permissions"]:
        if p["key"] == permission:
            return p["scope_rule"]
    return None


def default_role_permissions(role_key: str) -> set[str]:
    for r in catalogue()["default_roles"]:
        if r["key"] == role_key:
            return set(r["permissions"])
    raise KeyError(f"unknown default role {role_key!r}")


def expand(permissions: set[str]) -> set[str]:
    """'*' grants every catalogued key; 'academic.*' grants a module."""
    keys = permission_keys()
    out = set()
    for p in permissions:
        if p == "*":
            out |= keys
        elif p.endswith(".*"):
            out |= {k for k in keys if k.startswith(p[:-1])}
        else:
            out.add(p)
    return out


def has_permission(granted: frozenset[str] | set[str], permission: str) -> bool:
    if permission in granted or "*" in granted:
        return True
    module = permission.split(".", 1)[0]
    return f"{module}.*" in granted
