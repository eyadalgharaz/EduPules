"""Runs the test vectors embedded in academic-calculation-contract.json.
Any change to the calculation engine must keep these green (or bump the contract)."""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1]))
from edupules_academic.calculation import (  # noqa: E402
    CourseAttempt, academic_standing, attendance_status, calculate_gpa, letter_for, project_gpa,
)

OUTPUT = HERE.parents[2]
CONTRACT = json.loads((OUTPUT / "academic-calculation-contract.json").read_text(encoding="utf-8"))
REG = json.loads((OUTPUT / "academic-regulations-template.json").read_text(encoding="utf-8"))["examples"][0]
CASES = {c["name"]: c for c in CONTRACT["x-test-vectors"]["cases"]}


def attempts(rows):
    return [CourseAttempt(**r) for r in rows]


def test_cgpa_vector():
    c = CASES["cgpa_latest_attempt_with_special_grades"]
    r = calculate_gpa(REG, attempts(c["attempts"]))
    for k, v in c["expected"].items():
        assert getattr(r, k) == v, k


def test_projection_vector():
    c = CASES["projection_with_target"]
    hist = attempts(CASES["cgpa_latest_attempt_with_special_grades"]["attempts"])
    p = project_gpa(REG, hist, attempts(c["hypothetical"]), target_cgpa=c["target_cgpa"])
    e = c["expected"]
    for k in ("semester_gpa", "current_cgpa", "projected_cgpa", "credits", "standing_after", "target"):
        assert p[k] == e[k], k
    assert [x["letter"] for x in p["courses"]] == e["courses_letters"]


def test_letter_vectors():
    for name in ("rounding_half_up_to_failing", "top_band", "repeat_cap"):
        c = CASES[name]
        r = letter_for(REG, c["score"], is_repeat=c.get("is_repeat", False))
        for k, v in c["expected"].items():
            assert getattr(r, k) == v, (name, k)


def test_attendance_and_standing():
    c = CASES["attendance_warning"]
    assert attendance_status(REG, c["sessions_total"], c["absences"], c["lates"]) == c["expected"]
    assert academic_standing(REG, CASES["standing_probation"]["cgpa"]) == CASES["standing_probation"]["expected"]
    assert academic_standing(REG, CASES["standing_warning"]["cgpa"]) == CASES["standing_warning"]["expected"]


def test_missing_score_is_not_zero():
    import pytest
    from edupules_academic.calculation import RegulationError
    with pytest.raises(RegulationError):
        letter_for(REG)  # neither score nor special grade
