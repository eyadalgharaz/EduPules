"""
DevIdentityProvider — DEVELOPMENT / TEST ONLY.

Accepts:
  * "dev:<identity-key>" tokens (e.g. Authorization: Bearer dev:professor)
  * HS256 JWTs signed with DEV_JWT_SECRET whose sub is a fixture user_id
Identities come from ../fixtures/identities.json (synthetic, @example.invalid).
Permissions are expanded from the contract's default role bundles, so they
stay in sync with Team 3's catalogue. Refuses to load when ENVIRONMENT=production.
"""
from __future__ import annotations

import json
import os
import pathlib
from typing import Optional

from ._scope import check
from .errors import AuthError
from .permissions import default_role_permissions, expand
from .principal import Principal

FIXTURES = pathlib.Path(__file__).resolve().parent.parent / "fixtures"


class DevProviderForbidden(RuntimeError):
    pass


class DevIdentityProvider:
    name = "dev"

    def __init__(self, path: Optional[pathlib.Path] = None, environment: Optional[str] = None):
        env = (environment or os.getenv("ENVIRONMENT", "development")).lower()
        if env in ("production", "prod"):
            raise DevProviderForbidden("DevIdentityProvider is development-only and cannot run with ENVIRONMENT=production")
        data = json.loads((path or FIXTURES / "identities.json").read_text(encoding="utf-8"))
        if not data.get("x-fixture", {}).get("development_only"):
            raise DevProviderForbidden("identities fixture is not marked development_only")
        self._by_key: dict[str, Principal] = {}
        self._by_id: dict[str, Principal] = {}
        for ident in data["identities"]:
            perms: set[str] = set(ident.get("extra_permissions", []))
            for role in ident["roles"]:
                perms |= default_role_permissions(role)
            p = Principal(user_id=ident["user_id"], email=ident["email"], display_name=ident["display_name"],
                          roles=tuple(ident["roles"]), permissions=frozenset(expand(perms)),
                          scopes=ident.get("scopes", {}), is_active=ident.get("is_active", True),
                          is_service=ident.get("is_service", False))
            self._by_key[ident["key"]] = p
            self._by_id[p.user_id] = p
        self._secret = os.getenv("DEV_JWT_SECRET")

    def keys(self) -> list[str]:
        return sorted(self._by_key)

    def authenticate(self, token: str) -> Principal:
        if not token:
            raise AuthError("auth.unauthenticated", "missing token")
        if token.startswith("dev:"):
            p = self._by_key.get(token[4:])
        else:
            p = self._from_jwt(token)
        if p is None:
            raise AuthError("auth.unauthenticated", "unknown development identity")
        if not p.is_active:
            raise AuthError("auth.inactive", "account disabled")
        return p

    def _from_jwt(self, token: str) -> Optional[Principal]:
        if not self._secret:
            return None
        import jwt
        try:
            claims = jwt.decode(token, self._secret, algorithms=["HS256"], audience="edupules-api", issuer="edupules")
        except jwt.PyJWTError:
            return None
        return self._by_id.get(str(claims.get("sub")))

    def get_user(self, user_id: str) -> Optional[dict]:
        p = self._by_id.get(user_id)
        if p is None:
            return None
        return {"id": p.user_id, "email": p.email, "display_name": p.display_name,
                "status": "active" if p.is_active else "disabled", "roles": list(p.roles)}

    def has_permission(self, principal: Principal, permission: str, scope: Optional[dict] = None) -> bool:
        return check(principal, permission, scope)
