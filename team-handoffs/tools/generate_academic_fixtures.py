"""
Regenerates team-2-ai/INPUT/academic-provider/fixtures/*.json — SYNTHETIC
development data only. Feature sources are built with Team 1's own
feature_source assembler + calculation engine so the fixtures are always
consistent with the academic contracts.

    python team-handoffs/tools/generate_academic_fixtures.py
"""
from __future__ import annotations

import json
import pathlib
import sys
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "team-1-academic/OUTPUT/academic-module"))
from edupules_academic.calculation import CourseAttempt  # noqa: E402
from edupules_academic.feature_source import build_feature_source  # noqa: E402

OUT = ROOT / "team-2-ai/INPUT/academic-provider/fixtures"
REG = json.loads((ROOT / "team-1-academic/OUTPUT/academic-regulations-template.json").read_text(encoding="utf-8"))["examples"][0]
AS_OF = datetime(2026, 11, 1, 12, 0, tzinfo=timezone.utc)
U = "00000000-0000-4000-8000-{:012d}".format


def weekly(rates):
    return [{"week_start": f"2026-{m:02d}-{d:02d}", "rate": r} for (m, d), r in
            zip([(9, 7), (9, 14), (9, 21), (9, 28), (10, 5), (10, 12), (10, 19), (10, 26)], rates)]


def section(n, code, credits, score, weight, repeat=False):
    return {"section_id": U(600 + n), "course_id": U(700 + n), "course_code": code, "credits": credits,
            "current_score": score, "graded_weight": weight, "is_repeat": repeat}


PROFILES = [
    {
        "label": "DEV steady student",
        "student": {"id": U(101), "program_id": U(301), "department_id": U(201), "level": 3, "status": "active",
                    "admission_term": "2024-FALL", "is_scholarship": True},
        "history": [("DEV101", 3, "2024-FALL", 91), ("DEV102", 3, "2024-FALL", 86), ("DEV103", 2, "2024-FALL", 88),
                    ("DEV111", 3, "2025-SPRING", 84), ("DEV112", 3, "2025-SPRING", 90), ("DEV113", 3, "2025-SPRING", 79),
                    ("DEV201", 3, "2025-FALL", 87), ("DEV202", 3, "2025-FALL", 92), ("DEV203", 3, "2026-SPRING", 85),
                    ("DEV204", 3, "2026-SPRING", 81)],
        "current": [section(1, "DEV301", 3, 86.0, 0.4), section(2, "DEV302", 3, 90.5, 0.4), section(3, "DEV303", 3, 78.0, 0.3)],
        "attendance": {"window_days": 30, "sessions_total": 24, "sessions_attended": 23, "sessions_late": 1, "sessions_excused": 0,
                       "consecutive_absences": 0, "weekly_rates": weekly([1, 1, 0.95, 1, 1, 0.9, 1, 1])},
        "assessments": {"due_count": 8, "submitted_count": 8, "late_count": 0, "quiz_average": 88.5,
                        "recent_scores": [{"graded_at": "2026-10-20T10:00:00Z", "score_pct": 90, "type": "quiz"},
                                          {"graded_at": "2026-10-27T10:00:00Z", "score_pct": 87, "type": "assignment"}]},
        "engagement": {"logins_per_week": 9, "minutes_per_week": 310},
    },
    {
        "label": "DEV declining attendance",
        "student": {"id": U(102), "program_id": U(301), "department_id": U(201), "level": 2, "status": "active",
                    "admission_term": "2025-FALL", "is_scholarship": False},
        "history": [("DEV101", 3, "2025-FALL", 74), ("DEV102", 3, "2025-FALL", 68), ("DEV103", 2, "2025-FALL", 71),
                    ("DEV111", 3, "2026-SPRING", 66), ("DEV112", 3, "2026-SPRING", 72), ("DEV113", 3, "2026-SPRING", 61)],
        "current": [section(4, "DEV201", 3, 58.0, 0.35), section(5, "DEV202", 3, 63.5, 0.35), section(6, "DEV203", 3, None, 0.0)],
        "attendance": {"window_days": 30, "sessions_total": 24, "sessions_attended": 15, "sessions_late": 3, "sessions_excused": 1,
                       "consecutive_absences": 4, "weekly_rates": weekly([0.95, 0.9, 0.8, 0.75, 0.6, 0.5, 0.45, 0.4])},
        "assessments": {"due_count": 8, "submitted_count": 5, "late_count": 2, "quiz_average": 61.0,
                        "recent_scores": [{"graded_at": "2026-10-20T10:00:00Z", "score_pct": 55, "type": "quiz"},
                                          {"graded_at": "2026-10-27T10:00:00Z", "score_pct": 49, "type": "quiz"}]},
        "engagement": {"logins_per_week": 2, "minutes_per_week": 45},
    },
    {
        "label": "DEV struggling, repeating a course",
        "student": {"id": U(103), "program_id": U(302), "department_id": U(202), "level": 2, "status": "probation",
                    "admission_term": "2025-FALL", "is_scholarship": False},
        "history": [("DEV101", 3, "2025-FALL", 52), ("DEV102", 3, "2025-FALL", 41), ("DEV103", 2, "2025-FALL", 58),
                    ("DEV111", 3, "2026-SPRING", 55), ("DEV112", 3, "2026-SPRING", 47), ("DEV113", 3, "2026-SPRING", 60)],
        "current": [section(7, "DEV102", 3, 62.0, 0.4, repeat=True), section(8, "DEV112", 3, 51.0, 0.4, repeat=True),
                    section(9, "DEV201", 3, 57.5, 0.3)],
        "attendance": {"window_days": 30, "sessions_total": 24, "sessions_attended": 19, "sessions_late": 2, "sessions_excused": 0,
                       "consecutive_absences": 1, "weekly_rates": weekly([0.8, 0.85, 0.8, 0.75, 0.8, 0.8, 0.75, 0.8])},
        "assessments": {"due_count": 8, "submitted_count": 7, "late_count": 3, "quiz_average": 54.0,
                        "recent_scores": [{"graded_at": "2026-10-20T10:00:00Z", "score_pct": 58, "type": "quiz"}]},
        "engagement": None,
    },
    {
        "label": "DEV first-semester student (low data)",
        "student": {"id": U(104), "program_id": U(301), "department_id": U(201), "level": 1, "status": "active",
                    "admission_term": "2026-FALL", "is_scholarship": None},
        "history": [],
        "current": [section(10, "DEV101", 3, None, 0.0), section(11, "DEV102", 3, None, 0.0), section(12, "DEV103", 2, None, 0.0)],
        "attendance": {"window_days": 30, "sessions_total": 10, "sessions_attended": 10, "sessions_late": 0, "sessions_excused": 0,
                       "consecutive_absences": 0, "weekly_rates": weekly([None, None, None, None, None, None, 1, 1])},
        "assessments": {"due_count": 1, "submitted_count": 1, "late_count": 0, "quiz_average": None, "recent_scores": []},
        "engagement": None,
    },
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    for p in PROFILES:
        hist = [CourseAttempt(c, cr, s, float(sc), attempt_number=1) for c, cr, s, sc in p["history"]]
        cur = {"semester_id": U(501), "semester_code": "2026-FALL", "week_of_term": 9, "sections": p["current"]}
        fs = build_feature_source(regulation=REG, student=p["student"], as_of=AS_OF, completed=hist,
                                  current_semester=cur, attendance=p["attendance"], assessments=p["assessments"],
                                  engagement=p["engagement"])
        records.append({"label": p["label"], "feature_source": fs,
                        "history": [a.__dict__ for a in hist]})
    doc = {"x-fixture": {"development_only": True, "synthetic": True,
                         "note": "Fabricated test data for development. Not real students. Never import from production code.",
                         "generated_by": "team-handoffs/tools/generate_academic_fixtures.py",
                         "contracts": {"academic-feature-input": "1.0.0", "academic-calculation-contract": "1.0.0"}},
           "records": records}
    (OUT / "academic-records.json").write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    (OUT / "regulation.json").write_text(json.dumps(REG, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(records)} synthetic records to {OUT}")


if __name__ == "__main__":
    main()
