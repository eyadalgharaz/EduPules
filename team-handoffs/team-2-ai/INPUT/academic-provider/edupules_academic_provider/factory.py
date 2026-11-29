"""
Select the provider with ONE environment variable:

  ACADEMIC_PROVIDER = fixture      (development only; default outside production)
                    | team1-http   (ACADEMIC_API_BASE_URL + service token)
                    | team1-inprocess (modular monolith: Team 1's AcademicReadService)

In production the default is team1-http and 'fixture' is rejected.
"""
from __future__ import annotations

import os
from typing import Callable, Optional

from .interface import AcademicProvider


def make_academic_provider(token_supplier: Optional[Callable[[], str]] = None,
                           inprocess_service: Optional[object] = None) -> AcademicProvider:
    env = os.getenv("ENVIRONMENT", "development").lower()
    kind = os.getenv("ACADEMIC_PROVIDER") or ("team1-http" if env == "production" else "fixture")
    if kind == "fixture":
        from .fixture_provider import FixtureAcademicProvider
        return FixtureAcademicProvider(environment=env)
    if kind == "team1-http":
        from .http_provider import Team1HttpAcademicProvider
        if token_supplier is None:
            raise ValueError("team1-http needs a service-token supplier (Team 3 service principal svc-ai)")
        return Team1HttpAcademicProvider(os.getenv("ACADEMIC_API_BASE_URL", ""), token_supplier)
    if kind == "team1-inprocess":
        if inprocess_service is None:
            raise ValueError("team1-inprocess needs edupules_academic AcademicReadService instance")
        return _InProcess(inprocess_service)
    raise ValueError(f"Unknown ACADEMIC_PROVIDER={kind!r}")


class _InProcess:
    """Adapter over Team 1's AcademicReadService (same protocol shape) + validation."""
    name = "team1-inprocess"

    def __init__(self, svc):
        self._svc = svc

    def get_feature_source(self, student_id, as_of=None):
        from .validation import validate_feature_source
        return validate_feature_source(self._svc.get_feature_source(student_id, as_of))

    def batch_get_feature_sources(self, student_ids, as_of=None):
        return self._svc.batch_get_feature_sources(student_ids, as_of)

    def list_changed_students(self, changed_since):
        return self._svc.list_changed_students(changed_since)

    def project_gpa(self, student_id, hypothetical, target_cgpa=None):
        from .validation import validate_projection
        return validate_projection(self._svc.project_gpa(student_id, hypothetical, target_cgpa))
