"""
FastAPI router for ai-api-contract.yaml. /ai/simulate/{student_id} is
implemented over AcademicProvider + ModelRegistry; every other planned
operation returns 501 ai.not_implemented (never placeholder data).
"""
from __future__ import annotations

from typing import Callable

from fastapi import APIRouter, Body, Depends
from fastapi.responses import JSONResponse

from .model import ModelRegistry, NoActiveModel
from .simulation import ScenarioInvalid, run_simulation

PLANNED = [("GET", "/ai/risk/students"), ("GET", "/ai/risk/students/{id}"), ("GET", "/ai/risk/by-course"),
           ("POST", "/ai/predict"), ("GET", "/ai/predictions"), ("GET", "/ai/insights/{student_id}"),
           ("GET", "/ai/insights/institution"), ("GET", "/ai/analytics"), ("GET", "/ai/forecast/gpa"),
           ("GET", "/ai/alerts"), ("POST", "/ai/alerts/{id}/acknowledge"), ("GET", "/ai/caseload/students"),
           ("GET", "/ai/engagement/{student_id}"), ("POST", "/ai/assistant/messages"), ("GET", "/ai/models"),
           ("GET", "/interventions"), ("POST", "/interventions"), ("GET", "/interventions/types")]


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def build_router(get_principal: Callable, provider_dep: Callable, registry: ModelRegistry,
                 can_simulate: Callable) -> APIRouter:
    """can_simulate(principal, student_id) -> bool : ai.simulation.run for self, or ai.risk.read + advisee scope."""
    from edupules_academic_provider import AcademicProviderError, StudentNotFound

    router = APIRouter(tags=["ai"])

    @router.post("/ai/simulate/{student_id}")
    def simulate(student_id: str, scenario: dict = Body(...), principal=Depends(get_principal),
                 provider=Depends(provider_dep)):
        if not can_simulate(principal, student_id):
            return _err(403, "auth.forbidden", "not allowed to simulate for this student")
        try:
            return run_simulation(provider, registry, student_id, scenario)
        except ScenarioInvalid as e:
            return _err(422, e.code, str(e))
        except StudentNotFound:
            return _err(404, "ai.student_not_found", "student not found")
        except NoActiveModel as e:
            return _err(503, e.code, str(e))
        except AcademicProviderError as e:
            return _err(503, e.code, str(e))

    for method, path in PLANNED:
        def handler(_m=method, _p=path, principal=Depends(get_principal)):
            return _err(501, "ai.not_implemented", f"{_m} {_p} is defined in ai-api-contract.yaml but not implemented yet.")
        router.add_api_route(path, handler, methods=[method], name=f"planned {method} {path}")
    return router
