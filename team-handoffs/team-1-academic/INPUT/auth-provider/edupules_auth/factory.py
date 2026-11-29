"""AUTH_PROVIDER = dev | platform (default platform; dev rejected in production)."""
from __future__ import annotations

import os

from .provider import IdentityProvider


def make_identity_provider() -> IdentityProvider:
    env = os.getenv("ENVIRONMENT", "development").lower()
    kind = os.getenv("AUTH_PROVIDER", "platform")
    if kind == "dev":
        from .dev_provider import DevIdentityProvider
        return DevIdentityProvider(environment=env)
    if kind == "platform":
        from .platform_provider import PlatformIdentityProvider
        return PlatformIdentityProvider()
    raise ValueError(f"Unknown AUTH_PROVIDER={kind!r}")
