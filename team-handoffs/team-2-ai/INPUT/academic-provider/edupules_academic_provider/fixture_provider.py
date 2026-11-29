"""
FixtureAcademicProvider — DEVELOPMENT ONLY.

Serves synthetic records from ../fixtures/academic-records.json so Team 2 can
build features, models, simulation and UI before Team 1 ships. All records
are fabricated test data: ids in 00000000-0000-4000-8000-… range, names start
with "DEV", no real students. Refuses to load when ENVIRONMENT=production and
must never be used as a fallback when the real provider fails.

GPA projections are computed with the vendored Team 1 calculation engine —
not with any Team 2 logic.
"""
from __future__ import annotations

import json
import os
import pathlib
from datetime import datetime
from typing import Optional, Sequence

from .calculation import CourseAttempt, project_gpa
from .interface import StudentNotFound
from .validation import validate_feature_source, validate_projection

FIXTURES = pathlib.Path(__file__).resolve().parent.parent / "fixtures"


class FixtureProviderForbidden(RuntimeError):
    pass


class FixtureAcademicProvider:
    name = "fixture"

    def __init__(self, path: Optional[pathlib.Path] = None, environment: Optional[str] = None):
        env = (environment or os.getenv("ENVIRONMENT", "development")).lower()
        if env in ("production", "prod"):
            raise FixtureProviderForbidden("FixtureAcademicProvider is development-only and cannot run with ENVIRONMENT=production")
        data = json.loads((path or FIXTURES / "academic-records.json").read_text(encoding="utf-8"))
        if not data.get("x-fixture", {}).get("development_only"):
            raise FixtureProviderForbidden("fixture file is not marked development_only")
        self._regulation = json.loads((FIXTURES / "regulation.json").read_text(encoding="utf-8"))
        self._records = {r["feature_source"]["student"]["id"]: r for r in data["records"]}
        for r in self._records.values():
            validate_feature_source(r["feature_source"])

    def get_feature_source(self, student_id: str, as_of: Optional[datetime] = None) -> dict:
        rec = self._records.get(student_id)
        if rec is None:
            raise StudentNotFound(student_id)
        return rec["feature_source"]

    def batch_get_feature_sources(self, student_ids: Sequence[str], as_of: Optional[datetime] = None) -> dict:
        items = [self._records[s]["feature_source"] for s in student_ids if s in self._records]
        return {"items": items, "missing": [s for s in student_ids if s not in self._records]}

    def list_changed_students(self, changed_since: datetime) -> list[str]:
        return sorted(self._records)

    def project_gpa(self, student_id: str, hypothetical: Sequence[dict], target_cgpa: Optional[float] = None) -> dict:
        rec = self._records.get(student_id)
        if rec is None:
            raise StudentNotFound(student_id)
        history = [CourseAttempt(**a) for a in rec["history"]]
        cur = rec["feature_source"].get("current_semester") or {}
        credits = {s["course_code"]: s["credits"] for s in cur.get("sections", [])}
        repeat = {s["course_code"] for s in cur.get("sections", []) if s.get("is_repeat")}
        sem = cur.get("semester_code") or "CURRENT"
        hyp = []
        for h in hypothetical:
            code = h["course_code"]
            if code not in credits:
                raise ValueError(f"course {code} is not in the student's current semester")
            hyp.append(CourseAttempt(code, credits[code], sem, float(h["expected_score"]),
                                     attempt_number=2 if code in repeat else 1))
        return validate_projection(project_gpa(self._regulation, history, hyp, target_cgpa))
