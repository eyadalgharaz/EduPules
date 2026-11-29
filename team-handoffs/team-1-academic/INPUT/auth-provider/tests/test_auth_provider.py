import json
import pathlib
import sys

import pytest

HERE = pathlib.Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1]))
from fastapi import Depends, FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from edupules_auth import AuthError, IdentityProvider, make_identity_provider  # noqa: E402
from edupules_auth.dev_provider import DevIdentityProvider, DevProviderForbidden  # noqa: E402
from edupules_auth.fastapi import get_principal, require_permission, set_identity_provider  # noqa: E402
from edupules_auth.permissions import permission_keys  # noqa: E402

CONTRACT = json.loads((HERE.parents[1] / "edupules_auth/contracts/roles-permissions-contract.json").read_text(encoding="utf-8"))


def dev():
    return DevIdentityProvider(environment="test")


def test_protocol():
    assert isinstance(dev(), IdentityProvider)


def test_refuses_production(monkeypatch):
    with pytest.raises(DevProviderForbidden):
        DevIdentityProvider(environment="production")
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("AUTH_PROVIDER", "dev")
    with pytest.raises(DevProviderForbidden):
        make_identity_provider()


def test_all_default_roles_have_an_identity():
    keys = set(dev().keys())
    assert {r["key"] for r in CONTRACT["default_roles"]} <= keys


def test_permissions_come_from_contract_bundles():
    p = dev().authenticate("dev:professor")
    bundle = next(r for r in CONTRACT["default_roles"] if r["key"] == "professor")["permissions"]
    assert set(bundle) <= p.permissions
    assert p.permissions <= permission_keys()


def test_super_admin_wildcard_expands():
    assert dev().authenticate("dev:super_admin").permissions == permission_keys()


def test_student_cannot_publish_grades():
    d = dev()
    assert not d.has_permission(d.authenticate("dev:student"), "academic.grades.publish")


def test_inactive_and_unknown_rejected():
    d = dev()
    with pytest.raises(AuthError) as e:
        d.authenticate("dev:disabled_user")
    assert e.value.code == "auth.inactive"
    with pytest.raises(AuthError):
        d.authenticate("dev:nobody")


def test_department_scope():
    d = dev()
    head = d.authenticate("dev:department_head")
    own = head.scopes["department_ids"][0]
    assert d.has_permission(head, "academic.courses.manage", {"department_id": own})
    assert not d.has_permission(head, "academic.courses.manage", {"department_id": "other"})


def test_fastapi_dependencies():
    set_identity_provider(dev())
    app = FastAPI()

    @app.get("/me")
    def me(p=Depends(get_principal)):
        return {"user_id": p.user_id}

    @app.post("/publish", dependencies=[Depends(require_permission("academic.grades.publish"))])
    def publish():
        return {"ok": True}

    c = TestClient(app)
    assert c.get("/me").status_code == 401
    assert c.get("/me", headers={"Authorization": "Bearer dev:student"}).status_code == 200
    assert c.post("/publish", headers={"Authorization": "Bearer dev:student"}).status_code == 403
    assert c.post("/publish", headers={"Authorization": "Bearer dev:professor"}).status_code == 200


def test_platform_provider_uses_auth_me():
    import httpx
    import jwt
    from edupules_auth.platform_provider import PlatformIdentityProvider
    me = json.loads((HERE.parents[1] / "examples/principal-professor.json").read_text(encoding="utf-8"))
    calls = []

    def handler(req):
        calls.append(req.url.path)
        return httpx.Response(200, json=me)

    secret = "test-only-secret-not-used-anywhere-else-0123456789"
    p = PlatformIdentityProvider("http://platform.invalid/api/v1", jwt_secret=secret,
                                 client=httpx.Client(transport=httpx.MockTransport(handler)))
    tok = jwt.encode({"sub": me["user_id"], "exp": 4102444800, "iss": "edupules", "aud": "edupules-api"}, secret, algorithm="HS256")
    assert p.authenticate(tok).display_name == "DEV Professor"
    p.authenticate(tok)
    assert calls == ["/api/v1/auth/me"]  # cached
    with pytest.raises(AuthError):
        p.authenticate(jwt.encode({"sub": "x", "exp": 4102444800}, "wrong-secret-xxxxxxxxxxxxxxxxxxxxxxxxxxxx", algorithm="HS256"))
