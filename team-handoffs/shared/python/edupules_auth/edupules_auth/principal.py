from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional


@dataclass(frozen=True)
class Principal:
    """authentication-contract.json#/$defs/Principal"""
    user_id: str
    email: str
    display_name: str
    roles: tuple[str, ...]
    permissions: frozenset[str]
    scopes: dict = field(default_factory=dict)
    is_active: bool = True
    legacy_user_id: Optional[int] = None
    locale: str = "en"
    is_service: bool = False

    @classmethod
    def from_dict(cls, d: dict) -> "Principal":
        return cls(user_id=d["user_id"], email=d["email"], display_name=d["display_name"],
                   roles=tuple(d.get("roles", [])), permissions=frozenset(d.get("permissions", [])),
                   scopes=dict(d.get("scopes", {})), is_active=d.get("is_active", True),
                   legacy_user_id=d.get("legacy_user_id"), locale=d.get("locale", "en"),
                   is_service=d.get("is_service", False))

    def to_dict(self) -> dict:
        return {"user_id": self.user_id, "legacy_user_id": self.legacy_user_id, "email": self.email,
                "display_name": self.display_name, "roles": list(self.roles),
                "permissions": sorted(self.permissions), "scopes": self.scopes,
                "is_active": self.is_active, "locale": self.locale}
