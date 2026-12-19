"""
Assembles an AcademicFeatureSource document (team-2-ai/OUTPUT/academic-feature-input-schema.json)
from academic facts. Pure function: the repository layer loads the rows, this
module shapes them and computes GPA/standing with the ONE calculation engine.

Missing data stays null (never 0) — required by the contract.
"""
from __future__ import annotations

from datetime import datetime
from typing import Iterable, Optional, Sequence

from .calculation import CourseAttempt, academic_standing, calculate_gpa, letter_for

FEATURE_INPUT_CONTRACT_VERSION = "1.0.0"


def _iso(ts: datetime) -> str:
    return ts.isoformat().replace("+00:00", "Z")


def build_feature_source(*, regulation: dict, student: dict, as_of: datetime,
                         completed: Sequence[CourseAttempt], current_semester: Optional[dict],
                         attendance: dict, assessments: dict, engagement: Optional[dict] = None,
                         required_credits: Optional[float] = None) -> dict:
    """
    student: {id, program_id, department_id, level, status, admission_term, is_scholarship}
    completed: final attempts of past terms (published grades only)
    current_semester: {semester_id, semester_code, week_of_term, sections:[{section_id, course_id, course_code,
                       credits, current_score, graded_weight, is_repeat}]} or None
    attendance / assessments: counters as defined by the schema
    """
    cum = calculate_gpa(regulation, completed)
    terms: dict[str, list[CourseAttempt]] = {}
    for a in completed:
        terms.setdefault(a.semester_code, []).append(a)
    term_rows = []
    for code in sorted(terms):
        t = calculate_gpa(regulation, terms[code], apply_repeat_policy=False)
        failed = sum(1 for a in terms[code]
                     if not letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1).passing
                     and letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1).counts_in_gpa)
        term_rows.append({"semester_code": code, "gpa": t.gpa, "credits_attempted": t.attempted_credits,
                          "credits_earned": t.earned_credits, "failed_count": failed})
    failed_total = sum(r["failed_count"] for r in term_rows)
    repeated = len({a.course_code for a in completed if a.attempt_number > 1})
    if required_credits is None:
        required_credits = regulation.get("credits", {}).get("degree_total")
    current = None
    if current_semester is not None:
        secs = list(current_semester.get("sections", []))
        current = {
            "semester_id": current_semester["semester_id"],
            "semester_code": current_semester.get("semester_code"),
            "week_of_term": current_semester.get("week_of_term"),
            "enrolled_credits": float(sum(s["credits"] for s in secs)),
            "sections": secs,
        }
        current = {k: v for k, v in current.items() if v is not None or k in ("week_of_term",)}
    doc = {
        "student": student,
        "as_of": _iso(as_of),
        "regulation_id": regulation.get("id"),
        "cumulative": {
            "cgpa": cum.gpa,
            "gpa_scale": regulation["gpa"]["max_points"],
            "earned_credits": cum.earned_credits,
            "attempted_credits": cum.attempted_credits,
            "required_credits": required_credits,
            "failed_courses_count": failed_total,
            "repeated_courses_count": repeated,
            "academic_standing": academic_standing(regulation, cum.gpa),
        },
        "current_semester": current,
        "terms": term_rows,
        "attendance": attendance,
        "assessments": assessments,
    }
    if engagement is not None:
        doc["engagement"] = engagement
    return doc


def attempts_from_rows(rows: Iterable[dict]) -> list[CourseAttempt]:
    return [CourseAttempt(**r) for r in rows]
