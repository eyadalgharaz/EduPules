"""
edupules_auth — authentication contract package (authentication-contract 1.0.0).

Canonical copy: team-handoffs/shared/python/edupules_auth. Synced (read-only)
into team-1-academic/INPUT/auth-provider and team-2-ai/INPUT/auth-provider by
tools/sync_contracts.py. Owner of the contract: Team 3.
"""
from .errors import AuthError  # noqa: F401
from .factory import make_identity_provider  # noqa: F401
from .principal import Principal  # noqa: F401
from .provider import IdentityProvider  # noqa: F401

CONTRACT_VERSION = "1.0.0"
