from __future__ import annotations

from typing import Optional, Protocol, runtime_checkable

from .principal import Principal


@runtime_checkable
class IdentityProvider(Protocol):
    name: str

    def authenticate(self, token: str) -> Principal:
        """Verify the bearer token and return the caller. Raise AuthError('auth.unauthenticated'|'auth.inactive')."""

    def get_user(self, user_id: str) -> Optional[dict]:
        """UserIdentity (user-identity-contract.json) or None. Never query platform tables directly."""

    def has_permission(self, principal: Principal, permission: str, scope: Optional[dict] = None) -> bool:
        """RBAC check (+ organisational scope: faculty/department ids). Object scope is the owning module's job."""
