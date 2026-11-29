# ─────────────────────────────────────────────────────────────────────────────
# VENDORED READ-ONLY COPY — DO NOT EDIT.
# Source: team-handoffs/team-1-academic/OUTPUT/academic-module/edupules_academic/calculation.py
# Refresh: python team-handoffs/tools/sync_contracts.py  (CI: --check)
# Team 2 must not change or re-implement these calculations.
# ─────────────────────────────────────────────────────────────────────────────
"""
edupules_academic.calculation — THE academic calculation engine (Team 1).

Single source of truth for:
  * score → letter/points mapping (regulation grading scale)
  * term GPA, CGPA (with the regulation's repeat policy)
  * earned / attempted credits
  * academic standing
  * attendance status (warning / deprivation)
  * GPA projection for hypothetical scores (used by Team 2's what-if simulation)

Contract: team-handoffs/team-1-academic/OUTPUT/academic-calculation-contract.json
Pure functions, no I/O, no framework imports → safe to vendor into Team 2's
INPUT package (read-only copy kept in sync by tools/sync_contracts.py).

Only Team 1 changes this file. Team 2 must not re-implement any of it.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from decimal import ROUND_DOWN, ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from typing import Iterable, Optional, Sequence

CALCULATION_CONTRACT_VERSION = "1.0.0"

_ROUNDING = {"half_up": ROUND_HALF_UP, "half_even": ROUND_HALF_EVEN, "truncate": ROUND_DOWN}


class RegulationError(ValueError):
    """The regulation document is invalid or does not cover the input."""


def _round(value: float, decimals: int, mode: str) -> float:
    q = Decimal(1).scaleb(-decimals)
    return float(Decimal(str(value)).quantize(q, rounding=_ROUNDING[mode]))


# ── Inputs ────────────────────────────────────────────────────────────────────
@dataclass(frozen=True)
class CourseAttempt:
    """One completed (or hypothetical) course attempt."""
    course_code: str
    credits: float
    semester_code: str
    score: Optional[float] = None          # 0–100, None when a special grade applies
    special_grade: Optional[str] = None    # e.g. "W", "I", "P"
    attempt_number: int = 1
    is_transfer: bool = False


@dataclass(frozen=True)
class LetterResult:
    letter: str
    points: Optional[float]
    counts_in_gpa: bool
    earns_credit: bool
    passing: bool


@dataclass
class GpaResult:
    gpa: Optional[float]
    quality_points: float
    gpa_credits: float
    attempted_credits: float
    earned_credits: float
    counted_attempts: list[str] = field(default_factory=list)   # "<course>@<semester>#<attempt>"


# ── Grading ───────────────────────────────────────────────────────────────────
def letter_for(regulation: dict, score: Optional[float] = None, special_grade: Optional[str] = None,
               is_repeat: bool = False) -> LetterResult:
    grading = regulation["grading"]
    if special_grade:
        for sg in grading.get("special_grades", []):
            if sg["code"] == special_grade:
                return LetterResult(sg["code"], sg.get("points"), sg["counts_in_gpa"], sg["earns_credit"], sg["earns_credit"])
        raise RegulationError(f"special grade {special_grade!r} not defined in regulation {regulation.get('code')}")
    if score is None:
        raise RegulationError("score or special_grade is required")
    if not 0 <= score <= 100:
        raise RegulationError(f"score out of range: {score}")
    r = grading["rounding"]
    s = _round(score, r["course_score_decimals"], r["mode"])
    scale = sorted(grading["scale"], key=lambda b: b["min_score"], reverse=True)
    band = next((b for b in scale if s >= b["min_score"]), None)
    if band is None:
        raise RegulationError(f"no grading band for score {s}")
    cap = regulation.get("gpa", {}).get("repeat_grade_cap")
    if is_repeat and cap:
        cap_band = next((b for b in scale if b["letter"] == cap), None)
        if cap_band and band["points"] > cap_band["points"]:
            band = cap_band
    return LetterResult(band["letter"], band["points"], band["counts_in_gpa"], band["passing"], band["passing"])


# ── GPA ───────────────────────────────────────────────────────────────────────
def _select_attempts(regulation: dict, attempts: Sequence[CourseAttempt]) -> list[CourseAttempt]:
    """Apply the repeat policy: which attempts count toward CGPA."""
    policy = regulation["gpa"]["repeat_policy"]
    if policy in ("all_attempts", "average_attempts"):
        return list(attempts)
    by_course: dict[str, list[CourseAttempt]] = {}
    for a in attempts:
        by_course.setdefault(a.course_code, []).append(a)
    chosen: list[CourseAttempt] = []
    for course_attempts in by_course.values():
        if policy == "latest_attempt":
            chosen.append(max(course_attempts, key=lambda a: (a.attempt_number, a.semester_code)))
        elif policy == "best_attempt":
            def pts(a: CourseAttempt) -> float:
                lr = letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1)
                return lr.points if lr.points is not None else -1.0
            chosen.append(max(course_attempts, key=pts))
        else:
            raise RegulationError(f"unknown repeat_policy {policy!r}")
    return chosen


def calculate_gpa(regulation: dict, attempts: Iterable[CourseAttempt], *, apply_repeat_policy: bool = True) -> GpaResult:
    """GPA over the given attempts. Use apply_repeat_policy=False for a single term's GPA."""
    attempts = list(attempts)
    include_transfer = regulation["gpa"].get("include_transfer_credits", False)
    if not include_transfer:
        attempts = [a for a in attempts if not a.is_transfer]
    attempted = sum(a.credits for a in attempts)
    selected = _select_attempts(regulation, attempts) if apply_repeat_policy else attempts
    if regulation["gpa"]["repeat_policy"] == "average_attempts" and apply_repeat_policy:
        # average the points of all attempts per course, weight once by credits
        by_course: dict[str, list[CourseAttempt]] = {}
        for a in selected:
            by_course.setdefault(a.course_code, []).append(a)
        qp = gc = earned = 0.0
        counted = []
        for course_attempts in by_course.values():
            letters = [letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1) for a in course_attempts]
            gpa_letters = [l for l in letters if l.counts_in_gpa and l.points is not None]
            credits = course_attempts[-1].credits
            if gpa_letters:
                qp += credits * sum(l.points for l in gpa_letters) / len(gpa_letters)  # type: ignore[misc]
                gc += credits
            if any(l.earns_credit for l in letters):
                earned += credits
            counted += [f"{a.course_code}@{a.semester_code}#{a.attempt_number}" for a in course_attempts]
        return _finish(regulation, qp, gc, attempted, earned, counted)
    qp = gc = earned = 0.0
    counted = []
    for a in selected:
        lr = letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1)
        if lr.counts_in_gpa and lr.points is not None:
            qp += lr.points * a.credits
            gc += a.credits
        if lr.earns_credit:
            earned += a.credits
        counted.append(f"{a.course_code}@{a.semester_code}#{a.attempt_number}")
    return _finish(regulation, qp, gc, attempted, earned, counted)


def _finish(regulation: dict, qp: float, gc: float, attempted: float, earned: float, counted: list[str]) -> GpaResult:
    r = regulation["grading"]["rounding"]
    gpa = _round(qp / gc, r["gpa_decimals"], r["mode"]) if gc > 0 else None
    return GpaResult(gpa=gpa, quality_points=round(qp, 6), gpa_credits=gc, attempted_credits=attempted,
                     earned_credits=earned, counted_attempts=counted)


# ── Standing & attendance ─────────────────────────────────────────────────────
def academic_standing(regulation: dict, cgpa: Optional[float], consecutive_terms_below: int = 1) -> Optional[str]:
    if cgpa is None:
        return None
    for rule in regulation["progression"]["standing"]:
        below = rule.get("cgpa_below")
        terms = rule.get("consecutive_terms") or 1
        if below is None:
            return rule["status"]
        if cgpa < below and consecutive_terms_below >= terms:
            return rule["status"]
    return "good"


def attendance_status(regulation: dict, sessions_total: int, absences: int, lates: int = 0, excused: int = 0) -> dict:
    a = regulation["attendance"]
    if sessions_total <= 0:
        return {"absence_pct": None, "status": None}
    effective = absences + lates * a["late_counts_as"] + (excused if a.get("excused_counts") else 0)
    pct = round(100.0 * effective / sessions_total, 2)
    if pct >= a["deprivation_absence_pct"]:
        status = "deprived"
    elif a.get("second_warning_absence_pct") is not None and pct >= a["second_warning_absence_pct"]:
        status = "second_warning"
    elif pct >= a["warning_absence_pct"]:
        status = "warning"
    else:
        status = "ok"
    return {"absence_pct": pct, "status": status}


# ── Projection (what-if) ──────────────────────────────────────────────────────
def project_gpa(regulation: dict, history: Sequence[CourseAttempt], hypothetical: Sequence[CourseAttempt],
                target_cgpa: Optional[float] = None) -> dict:
    """
    Project semester GPA and CGPA if the hypothetical attempts (current term,
    expected scores) were final. Used by Team 2 POST /ai/simulate/{id}.
    """
    term = calculate_gpa(regulation, hypothetical, apply_repeat_policy=False)
    current = calculate_gpa(regulation, history)
    projected = calculate_gpa(regulation, list(history) + list(hypothetical))
    required = regulation["credits"]["degree_total"]
    remaining = max(0.0, required - projected.earned_credits) if required else None
    target = None
    if target_cgpa is not None and remaining is not None:
        max_pts = regulation["gpa"]["max_points"]
        total_gpa_credits = projected.gpa_credits + remaining
        needed = (target_cgpa * total_gpa_credits - projected.quality_points) / remaining if remaining > 0 else None
        r = regulation["grading"]["rounding"]
        target = {
            "target_cgpa": target_cgpa,
            "required_average_gpa": _round(needed, r["gpa_decimals"], r["mode"]) if needed is not None else None,
            "achievable": (needed is not None and 0 <= needed <= max_pts) or (needed is None and (projected.gpa or 0) >= target_cgpa),
        }
    courses = []
    for a in hypothetical:
        lr = letter_for(regulation, a.score, a.special_grade, a.attempt_number > 1)
        courses.append({"course_code": a.course_code, "expected_score": a.score, "letter": lr.letter,
                        "grade_points": lr.points, "credits": a.credits})
    return {
        "calculation_contract_version": CALCULATION_CONTRACT_VERSION,
        "regulation_id": regulation["id"],
        "courses": courses,
        "semester_gpa": term.gpa,
        "current_cgpa": current.gpa,
        "projected_cgpa": projected.gpa,
        "credits": {
            "completed_after_semester": projected.earned_credits,
            "required_for_degree": required,
            "remaining": remaining,
        },
        "standing_after": academic_standing(regulation, projected.gpa),
        "target": target,
    }
