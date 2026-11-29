"""Router skeleton for auth-api-contract.yaml (Team 3). Planned endpoints → 501 platform.not_implemented."""
from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse

PLANNED = [("POST", "/auth/refresh"), ("POST", "/auth/logout"), ("GET", "/users"), ("POST", "/users"),
           ("POST", "/users:batchGet"), ("GET", "/roles"), ("POST", "/roles"), ("GET", "/permissions"),
           ("GET", "/settings"), ("PUT", "/settings"), ("GET", "/audit-logs"), ("POST", "/imports"),
           ("POST", "/exports"), ("GET", "/files/{id}"), ("POST", "/files")]


def build_router() -> APIRouter:
    router = APIRouter(tags=["platform"])
    for method, path in PLANNED:
        def handler(_m=method, _p=path):
            return JSONResponse(status_code=501, content={"error": {
                "code": "platform.not_implemented",
                "message": f"{_m} {_p} is defined in auth-api-contract.yaml but not implemented yet."}})
        router.add_api_route(path, handler, methods=[method], name=f"planned {method} {path}")
    return router
