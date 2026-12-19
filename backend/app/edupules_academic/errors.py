"""
Standard error envelope used by every Team 1 endpoint.
Matches academic-api-contract.yaml + platform error conventions.
"""
from __future__ import annotations

from fastapi import HTTPException
from fastapi.responses import JSONResponse


def error_body(code: str, message: str, details: dict | None = None) -> dict:
    body: dict = {"error": {"code": code, "message": message}}
    if details:
        body["error"]["details"] = details
    return body


def raise_http(status: int, code: str, message: str, details: dict | None = None) -> None:
    raise HTTPException(status_code=status, detail=error_body(code, message, details)["error"])


def not_implemented(method: str, path: str) -> JSONResponse:
    return JSONResponse(
        status_code=501,
        content=error_body(
            "academic.not_implemented",
            f"{method} {path} is defined in academic-api-contract.yaml but not implemented yet.",
        ),
    )


def not_found(resource: str, id_: str | None = None) -> None:
    msg = f"{resource} not found" + (f": {id_}" if id_ else "")
    raise_http(404, "academic.not_found", msg)


def forbidden(message: str = "Insufficient permissions for this academic resource") -> None:
    raise_http(403, "academic.forbidden", message)


def conflict(code: str, message: str) -> None:
    raise_http(409, code, message)


def validation_error(code: str, message: str, details: dict | None = None) -> None:
    raise_http(422, code, message, details)
