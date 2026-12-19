"""
Public Python interfaces Team 1 exposes to other modules inside the modular
monolith. Other modules depend on THESE protocols, never on Team 1 tables.

Team 2 consumes AcademicReadService through its AcademicProvider adapter
(team-2-ai/INPUT/academic-provider). Team 3 never calls into academic logic;
it receives academic.* events.
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional, Protocol, Sequence, runtime_checkable


class AcademicNotFound(LookupError):
    """Raised when the requested student / section does not exist (HTTP 404 academic.not_found)."""


@runtime_checkable
class AcademicReadService(Protocol):
    """Read-only academic facts for other modules (contract academic-feature-input 1.x)."""

    def get_feature_source(self, student_id: str, as_of: Optional[datetime] = None) -> dict:
        """AcademicFeatureSource document (academic-feature-input-schema.json). Raises AcademicNotFound."""

    def batch_get_feature_sources(self, student_ids: Sequence[str], as_of: Optional[datetime] = None) -> dict:
        """{"items": [AcademicFeatureSource], "missing": [student_id]} — max 500 ids."""

    def list_changed_students(self, changed_since: datetime, limit: int = 500) -> list[str]:
        """student ids whose academic facts changed since the timestamp (incremental refresh)."""

    def project_gpa(self, student_id: str, hypothetical: Sequence[dict], target_cgpa: Optional[float] = None) -> dict:
        """Projection result per academic-calculation-contract.json#/$defs/Projection."""


@runtime_checkable
class AcademicScopeResolver(Protocol):
    """
    Object-scope evaluation for permissions whose scope_rule is
    section_teacher / advisee / department / faculty / self
    (roles-permissions-contract.json). Used by Team 1 itself and by Team 2
    to filter risk lists to the caller's students.
    """

    def students_in_scope(self, user_id: str, scope_rule: str) -> Optional[set[str]]:
        """Student ids visible to the user under the rule; None = unrestricted (institution)."""

    def can_access_student(self, user_id: str, student_id: str, scope_rule: str) -> bool: ...
