"""
What-if simulation (POST /ai/simulate/{student_id}).

GPA, letters, credits and target feasibility come ONLY from Team 1's
calculation contract through AcademicProvider.project_gpa(). Team 2 adds the
risk re-score (its own model) and presentation fields. There is no GPA math
in this file — by design (handoff rule: "Team 2 must not own a GPA engine").
"""
from __future__ import annotations

import copy
import math
from typing import Optional

from .features import derive_features
from .model import ModelRegistry

GPA_SOURCE = "team-1-academic-calculation-contract"


class ScenarioInvalid(ValueError):
    code = "ai.simulation.invalid_scenario"


def run_simulation(provider, registry: ModelRegistry, student_id: str, scenario: dict) -> dict:
    grades = scenario.get("course_grades") or []
    if not grades:
        raise ScenarioInvalid("course_grades must contain at least one course")
    for g in grades:
        if not 0 <= float(g["expected_score"]) <= 100:
            raise ScenarioInvalid(f"expected_score out of range for {g['course_code']}")
    model = registry.active("risk")                       # 503 if none — no invented risk
    src = provider.get_feature_source(student_id)
    try:
        proj = provider.project_gpa(student_id, [{"course_code": g["course_code"], "expected_score": float(g["expected_score"])}
                                                 for g in grades], scenario.get("target_cgpa"))
    except ValueError as e:
        raise ScenarioInvalid(str(e)) from e

    # Hypothetical source: same facts, with Team 1's projected numbers and the scenario's attendance.
    hyp = copy.deepcopy(src)
    hyp["cumulative"]["cgpa"] = proj["projected_cgpa"]
    by_code = {g["course_code"]: float(g["expected_score"]) for g in grades}
    for s in (hyp.get("current_semester") or {}).get("sections", []):
        if s["course_code"] in by_code:
            s["current_score"] = by_code[s["course_code"]]
    if scenario.get("attendance_rate") is not None:
        total = hyp["attendance"]["sessions_total"] or 100
        hyp["attendance"]["sessions_total"] = total
        hyp["attendance"]["sessions_attended"] = round(total * float(scenario["attendance_rate"]) / 100)
        hyp["attendance"]["consecutive_absences"] = 0
    risk = model.predict(derive_features(hyp))

    remaining = proj["credits"].get("remaining")
    per_sem = scenario.get("future_credits_per_semester")
    sems = math.ceil(remaining / per_sem) if remaining is not None and per_sem else None
    timeline = [{"label": "Current", "cgpa": proj["current_cgpa"]},
                {"label": (src.get("current_semester") or {}).get("semester_code") or "This semester", "cgpa": proj["projected_cgpa"]}]
    recs = []
    if proj.get("target") and proj["target"].get("achievable") is False:
        recs.append("Target CGPA is not reachable with the remaining credits under the current regulation.")
    if risk["risk_level"] in ("High", "Critical"):
        recs.append("Projected risk remains elevated — discuss a support plan with your advisor.")
    return {
        "student_id": student_id,
        "courses": proj["courses"],
        "semester_gpa": proj["semester_gpa"],
        "current_cgpa": proj["current_cgpa"],
        "projected_cgpa": proj["projected_cgpa"],
        "credits": proj["credits"],
        "graduation": {"semesters_remaining": sems, "expected_term": None, "on_track": None},
        "target": proj.get("target"),
        "timeline": timeline,
        "projected_risk": {"risk_level": risk["risk_level"], "probability": risk["risk_score"], "dropout_probability": None},
        "scholarship": {"eligible": None, "rule": None},   # needs Team 1 regulation rule — not guessed
        "recommendations": recs,
        "gpa_calculation_source": GPA_SOURCE,
        "calculation_contract_version": proj["calculation_contract_version"],
        "model_version": risk["model_version"],
    }
