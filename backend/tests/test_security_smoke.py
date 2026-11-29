"""
Security smoke tests — no database needed (TestClient without lifespan).

  cd backend && pytest -q tests
"""
import os
import pathlib
import sys

import pytest

os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("DATABASE_URL", "postgresql://localhost:5432/edupules_test")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from fastapi.routing import APIRoute  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

PUBLIC_PREFIXES = ("/health", "/api/v1/auth/login", "/api/v1/auth/token", "/docs", "/redoc", "/openapi.json", "/")
PUBLIC_EXACT = {"/", "/health", "/api/v1/health"}


def _protected_routes():
    for r in main.app.routes:
        if not isinstance(r, APIRoute):
            continue
        if r.path in PUBLIC_EXACT or r.path.startswith("/api/v1/auth") or r.path.startswith("/health"):
            continue
        yield r


def test_every_non_auth_route_requires_a_token():
    client = TestClient(main.app, raise_server_exceptions=False)
    checked, open_routes = 0, []
    for r in _protected_routes():
        method = sorted(r.methods - {"HEAD", "OPTIONS"})[0]
        path = r.path
        for p in r.param_convertors:
            path = path.replace("{" + p + "}", "1")
        path = path.replace("{", "").replace("}", "")
        resp = client.request(method, path)
        checked += 1
        if resp.status_code not in (401, 403):
            open_routes.append(f"{method} {r.path} → {resp.status_code}")
    assert checked > 50, f"only {checked} routes found"
    assert not open_routes, "routes reachable without a token:\n" + "\n".join(open_routes)


def test_invalid_token_rejected():
    client = TestClient(main.app, raise_server_exceptions=False)
    r = client.get("/api/v1/students/", headers={"Authorization": "Bearer not-a-jwt"})
    assert r.status_code == 401


def test_production_config_rejects_insecure_defaults():
    from app.core.config import Settings
    s = Settings(ENVIRONMENT="production", AUTO_CREATE_TABLES=True)
    with pytest.raises(Exception):
        s.validate_for_production()


def test_register_is_not_public():
    client = TestClient(main.app, raise_server_exceptions=False)
    r = client.post("/api/v1/auth/register", json={"email": "x@example.invalid", "password": "x", "role": "admin"})
    assert r.status_code in (401, 403, 422)
