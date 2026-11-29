"""
Feature derivation: AcademicFeatureSource (facts, Team 1) → feature vector (Team 2).

This is Team 2's own logic. It never computes GPA — cgpa/standing are taken
from the source document as Team 1 computed them. Unknown inputs stay None
and are reported in `missing`, never imputed to 0 silently.
"""
from __future__ import annotations

from statistics import mean
from typing import Optional

from . import FEATURE_SET_VERSION

FEATURES = ("cgpa", "credit_completion_ratio", "failed_courses_count", "current_avg_score",
            "attendance_rate_30d", "consecutive_absences", "attendance_trend", "submission_rate",
            "late_submission_rate", "recent_score_avg", "is_repeating_any", "engagement_minutes_per_week")
MIN_HISTORY_TERMS = 1


def _ratio(num: Optional[float], den: Optional[float]) -> Optional[float]:
    if num is None or not den:
        return None
    return round(num / den, 4)


def _slope(values: list[float]) -> Optional[float]:
    if len(values) < 3:
        return None
    n = len(values)
    xs = range(n)
    mx, my = (n - 1) / 2, mean(values)
    den = sum((x - mx) ** 2 for x in xs)
    return round(sum((x - mx) * (y - my) for x, y in zip(xs, values)) / den, 4)


def derive_features(src: dict) -> dict:
    """Returns {"feature_set_version", "student_id", "as_of", "values": {...}, "missing": [...], "is_low_data": bool}"""
    cum = src["cumulative"]
    cur = src.get("current_semester") or {}
    secs = cur.get("sections", [])
    scored = [s["current_score"] for s in secs if s.get("current_score") is not None]
    att = src["attendance"]
    asm = src["assessments"]
    weekly = [w["rate"] for w in att.get("weekly_rates", []) if w.get("rate") is not None]
    eng = src.get("engagement") or {}
    values = {
        "cgpa": cum.get("cgpa"),
        "credit_completion_ratio": _ratio(cum.get("earned_credits"), cum.get("attempted_credits")),
        "failed_courses_count": cum.get("failed_courses_count"),
        "current_avg_score": round(mean(scored), 2) if scored else None,
        "attendance_rate_30d": _ratio(att.get("sessions_attended"), att.get("sessions_total")),
        "consecutive_absences": att.get("consecutive_absences"),
        "attendance_trend": _slope(weekly),
        "submission_rate": _ratio(asm.get("submitted_count"), asm.get("due_count")),
        "late_submission_rate": _ratio(asm.get("late_count"), asm.get("submitted_count")),
        "recent_score_avg": round(mean(r["score_pct"] for r in asm["recent_scores"]), 2) if asm.get("recent_scores") else None,
        "is_repeating_any": any(s.get("is_repeat") for s in secs) if secs else None,
        "engagement_minutes_per_week": eng.get("minutes_per_week"),
    }
    missing = [k for k in FEATURES if values[k] is None]
    return {"feature_set_version": FEATURE_SET_VERSION, "student_id": src["student"]["id"], "as_of": src["as_of"],
            "values": values, "missing": missing,
            "is_low_data": len(src.get("terms", [])) < MIN_HISTORY_TERMS}
