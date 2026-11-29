"""
FastAPI dependencies:

    from edupules_auth.fastapi import get_principal, require_permission
    @router.get("/students", dependencies=[Depends(require_permission("academic.students.read"))])
"""
from __future__ import annotations

from functools import lru_cache
from typing import Callable, Optional

from fastapi import Depends, HTTPException, Request

from .errors import AuthError
from .factory import make_identity_provider
from .principal import Principal
from .provider import IdentityProvider

_provider: Optional[IdentityProvider] = None


def set_identity_provider(provider: IdentityProvider) -> None:
    """Explicit wiring (tests, app startup)."""
    global _provider
    _provider = provider


@lru_cache(maxsize=1)
def _default() -> IdentityProvider:
    return make_identity_provider()


def identity_provider() -> IdentityProvider:
    return _provider or _default()


def _error(e: AuthError) -> HTTPException:
    headers = {"WWW-Authenticate": "Bearer"} if e.status == 401 else None
    return HTTPException(status_code=e.status, detail={"error": {"code": e.code, "message": e.message}}, headers=headers)


def get_principal(request: Request) -> Principal:
    auth = request.headers.get("authorization", "")
    scheme, _, token = auth.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise _error(AuthError("auth.unauthenticated", "missing bearer token"))
    try:
        return identity_provider().authenticate(token.strip())
    except AuthError as e:
        raise _error(e) from e


def require_permission(permission: str, scope_from: Optional[Callable[[Request], dict]] = None):
    def dep(request: Request, principal: Principal = Depends(get_principal)) -> Principal:
        scope = scope_from(request) if scope_from else None
        if not identity_provider().has_permission(principal, permission, scope):
            raise _error(AuthError("auth.forbidden", f"missing permission {permission}"))
        return principal
    return dep
