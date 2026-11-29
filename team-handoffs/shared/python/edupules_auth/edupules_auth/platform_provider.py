"""
PlatformIdentityProvider — the real provider (Team 3).

1. Verifies the JWT locally (HS256 with JWT_SECRET, or RS256 via JWKS_URL).
2. Resolves the Principal from Team 3 GET /api/v1/auth/me (cached for
   AUTH_ME_CACHE_SECONDS, default 60, keyed by token).
3. get_user() → GET /api/v1/users/{id}.
Any failure → AuthError; there is no fallback to dev identities.
Legacy tokens {sub:<int>, role} are accepted for verification during
transition (contract 1.x) and always resolved through /auth/me.
"""
from __future__ import annotations

import os
import time
from typing import Optional

import httpx

from ._scope import check
from .errors import AuthError
from .principal import Principal


class PlatformIdentityProvider:
    name = "platform"

    def __init__(self, base_url: Optional[str] = None, *, jwt_secret: Optional[str] = None,
                 jwks_url: Optional[str] = None, client: Optional[httpx.Client] = None,
                 cache_seconds: Optional[int] = None, service_token: Optional[str] = None):
        self._base = (base_url or os.getenv("PLATFORM_API_BASE_URL", "")).rstrip("/")
        if not self._base:
            raise ValueError("PLATFORM_API_BASE_URL is required for AUTH_PROVIDER=platform")
        self._secret = jwt_secret or os.getenv("JWT_SECRET")
        self._jwks_url = jwks_url or os.getenv("JWKS_URL")
        if not (self._secret or self._jwks_url):
            raise ValueError("JWT_SECRET or JWKS_URL is required for AUTH_PROVIDER=platform")
        self._client = client or httpx.Client(timeout=5.0)
        self._ttl = cache_seconds if cache_seconds is not None else int(os.getenv("AUTH_ME_CACHE_SECONDS", "60"))
        self._cache: dict[str, tuple[float, Principal]] = {}
        self._service_token = service_token or os.getenv("SERVICE_TOKEN")
        self._jwk_client = None

    def _verify(self, token: str) -> dict:
        import jwt
        try:
            if self._jwks_url:
                if self._jwk_client is None:
                    self._jwk_client = jwt.PyJWKClient(self._jwks_url)
                key = self._jwk_client.get_signing_key_from_jwt(token).key
                return jwt.decode(token, key, algorithms=["RS256"], audience="edupules-api", issuer="edupules")
            claims = jwt.decode(token, self._secret, algorithms=["HS256"], options={"verify_aud": False})
            if "aud" in claims and claims["aud"] != "edupules-api":
                raise jwt.InvalidAudienceError("bad audience")
            return claims
        except jwt.PyJWTError as e:
            raise AuthError("auth.unauthenticated", f"invalid token: {e}") from e

    def authenticate(self, token: str) -> Principal:
        if not token:
            raise AuthError("auth.unauthenticated", "missing token")
        now = time.monotonic()
        hit = self._cache.get(token)
        if hit and hit[0] > now:
            return hit[1]
        self._verify(token)
        try:
            r = self._client.get(f"{self._base}/auth/me", headers={"Authorization": f"Bearer {token}"})
        except httpx.HTTPError as e:
            raise AuthError("auth.provider_unavailable", f"platform unreachable: {e}") from e
        if r.status_code in (401, 403):
            raise AuthError("auth.unauthenticated", "platform rejected token")
        if r.status_code >= 400:
            raise AuthError("auth.provider_unavailable", f"platform returned {r.status_code}")
        p = Principal.from_dict(r.json())
        if not p.is_active:
            raise AuthError("auth.inactive", "account disabled")
        self._cache[token] = (now + self._ttl, p)
        return p

    def get_user(self, user_id: str) -> Optional[dict]:
        headers = {"Authorization": f"Bearer {self._service_token}"} if self._service_token else {}
        try:
            r = self._client.get(f"{self._base}/users/{user_id}", headers=headers)
        except httpx.HTTPError as e:
            raise AuthError("auth.provider_unavailable", str(e)) from e
        if r.status_code == 404:
            return None
        if r.status_code >= 400:
            raise AuthError("auth.provider_unavailable", f"platform returned {r.status_code}")
        return r.json()

    def has_permission(self, principal: Principal, permission: str, scope: Optional[dict] = None) -> bool:
        return check(principal, permission, scope)
