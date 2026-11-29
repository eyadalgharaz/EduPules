"""The assembler must emit documents valid against academic-feature-input-schema.json."""
import json
import pathlib
import sys
from datetime import datetime, timezone

import jsonschema

HERE = pathlib.Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1]))
from edupules_academic.calculation import CourseAttempt  # noqa: E402
from edupules_academic.feature_source import build_feature_source  # noqa: E402

OUTPUT = HERE.parents[2]
REG = json.loads((OUTPUT / "academic-regulations-template.json").read_text(encoding="utf-8"))["examples"][0]
SCHEMA = json.loads((OUTPUT.parents[1] / "team-2-ai/OUTPUT/academic-feature-input-schema.json").read_text(encoding="utf-8"))

STUDENT = {"id": "00000000-0000-4000-8000-000000000101", "program_id": None, "department_id": None,
           "level": 2, "status": "active", "admission_term": "2025-FALL", "is_scholarship": None}
ATT = {"window_days": 30, "sessions_total": 0, "sessions_attended": 0, "sessions_late": 0,
       "sessions_excused": 0, "consecutive_absences": 0, "weekly_rates": []}
ASM = {"due_count": 0, "submitted_count": 0, "late_count": 0, "quiz_average": None, "recent_scores": []}


def test_empty_student_is_valid_and_null_not_zero():
    doc = build_feature_source(regulation=REG, student=STUDENT, as_of=datetime(2026, 11, 1, tzinfo=timezone.utc),
                               completed=[], current_semester=None, attendance=ATT, assessments=ASM)
    jsonschema.validate(doc, SCHEMA)
    assert doc["cumulative"]["cgpa"] is None


def test_with_history_is_valid():
    completed = [CourseAttempt("DEV101", 3, "2025-FALL", 88), CourseAttempt("DEV102", 3, "2025-FALL", 45),
                 CourseAttempt("DEV102", 3, "2026-SPRING", 72, attempt_number=2)]
    cur = {"semester_id": "00000000-0000-4000-8000-000000000501", "semester_code": "2026-FALL", "week_of_term": 6,
           "sections": [{"section_id": "00000000-0000-4000-8000-000000000601", "course_id": "00000000-0000-4000-8000-000000000701",
                         "course_code": "DEV201", "credits": 3, "current_score": None, "graded_weight": 0.0, "is_repeat": False}]}
    doc = build_feature_source(regulation=REG, student=STUDENT, as_of=datetime(2026, 11, 1, tzinfo=timezone.utc),
                               completed=completed, current_semester=cur, attendance=ATT, assessments=ASM)
    jsonschema.validate(doc, SCHEMA)
    assert doc["cumulative"]["repeated_courses_count"] == 1
    assert [t["semester_code"] for t in doc["terms"]] == ["2025-FALL", "2026-SPRING"]
