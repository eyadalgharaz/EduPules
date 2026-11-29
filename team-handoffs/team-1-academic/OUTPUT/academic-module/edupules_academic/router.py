"""
FastAPI router skeleton for academic-api-contract.yaml (v1, prefix /api/v1).

Every planned endpoint answers 501 with the standard error envelope until
Team 1 implements it — the frontend shows its "not implemented yet" state.
Never return placeholder data here. Mount with:

    app.include_router(build_router(get_principal), prefix="/api/v1")
"""
from __future__ import annotations

from typing import Callable

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from .calculation import CALCULATION_CONTRACT_VERSION

PLANNED: list[tuple[str, str]] = [
    ("GET", "/faculties"), ("GET", "/programs"), ("GET", "/academic-years"), ("GET", "/semesters"),
    ("GET", "/academic/regulations"), ("GET", "/students/{id}/academic-record"), ("GET", "/students/{id}/grades"),
    ("GET", "/students/{id}/gpa"), ("GET", "/students/{id}/transcript"), ("GET", "/me/academic-profile"),
    ("GET", "/me/degree-progress"), ("GET", "/me/gpa-history"), ("GET", "/me/schedule"), ("GET", "/me/exams"),
    ("GET", "/me/assessments"), ("GET", "/me/students"), ("GET", "/me/advisees"), ("POST", "/enrollments"),
    ("GET", "/attendance/sessions"), ("POST", "/attendance/sessions"), ("GET", "/document-requests"),
    ("POST", "/document-requests"), ("GET", "/academic/feature-sources/{student_id}"),
    ("POST", "/academic/feature-sources:batchGet"), ("POST", "/academic/calculations/gpa-projection"),
]


def not_implemented(method: str, path: str) -> JSONResponse:
    return JSONResponse(status_code=501, content={"error": {
        "code": "academic.not_implemented",
        "message": f"{method} {path} is defined in academic-api-contract.yaml but not implemented yet.",
    }})


def build_router(get_principal: Callable) -> APIRouter:
    router = APIRouter(tags=["academic"], dependencies=[Depends(get_principal)])

    @router.get("/academic/calculations/contract")
    def calculation_contract_version() -> dict:
        return {"name": "academic-calculation-contract", "version": CALCULATION_CONTRACT_VERSION}

    for method, path in PLANNED:
        def handler(_m=method, _p=path):
            return not_implemented(_m, _p)
        router.add_api_route(path, handler, methods=[method], name=f"planned {method} {path}",
                             include_in_schema=True, response_class=JSONResponse)
    return router
