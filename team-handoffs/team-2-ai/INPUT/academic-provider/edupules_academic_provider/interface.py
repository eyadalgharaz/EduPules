"""
AcademicProvider — the ONLY way Team 2 code obtains academic facts.

Contract: academic-feature-input 1.x (../contracts/academic-feature-input-schema.json)
and academic-calculation-contract 1.x. Team 2 business logic depends on this
protocol, never on a concrete provider, never on Team 1 tables.
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional, Protocol, Sequence, runtime_checkable


class AcademicProviderError(RuntimeError):
    """Provider could not answer (network, 5xx, invalid payload). Map to HTTP 503 ai.academic_source_unavailable."""

    def __init__(self, message: str, *, code: str = "ai.academic_source_unavailable", retryable: bool = True):
        super().__init__(message)
        self.code = code
        self.retryable = retryable


class StudentNotFound(LookupError):
    """Team 1 has no such student. Map to HTTP 404 ai.student_not_found."""


@runtime_checkable
class AcademicProvider(Protocol):
    name: str

    def get_feature_source(self, student_id: str, as_of: Optional[datetime] = None) -> dict:
        """One AcademicFeatureSource (validated). Raises StudentNotFound / AcademicProviderError."""

    def batch_get_feature_sources(self, student_ids: Sequence[str], as_of: Optional[datetime] = None) -> dict:
        """{"items": [AcademicFeatureSource], "missing": [ids]}"""

    def list_changed_students(self, changed_since: datetime) -> list[str]:
        """Student ids whose academic facts changed since the timestamp."""

    def project_gpa(self, student_id: str, hypothetical: Sequence[dict], target_cgpa: Optional[float] = None) -> dict:
        """
        GPA projection computed by TEAM 1's calculation contract
        (academic-calculation-contract.json#/$defs/Projection).
        hypothetical: [{"course_code": str, "expected_score": float}]
        """
