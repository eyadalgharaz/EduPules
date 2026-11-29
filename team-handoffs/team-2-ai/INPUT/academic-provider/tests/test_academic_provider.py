import json
import pathlib
import sys

import pytest

HERE = pathlib.Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1]))
from edupules_academic_provider import AcademicProvider, StudentNotFound, make_academic_provider  # noqa: E402
from edupules_academic_provider.calculation import CourseAttempt, calculate_gpa  # noqa: E402
from edupules_academic_provider.fixture_provider import FixtureAcademicProvider, FixtureProviderForbidden  # noqa: E402
from edupules_academic_provider.interface import AcademicProviderError  # noqa: E402
from edupules_academic_provider.validation import validate_feature_source  # noqa: E402

STEADY = "00000000-0000-4000-8000-000000000101"
FIX = HERE.parents[1] / "fixtures"


def test_fixture_provider_satisfies_protocol():
    assert isinstance(FixtureAcademicProvider(environment="development"), AcademicProvider)


def test_fixture_provider_refuses_production(monkeypatch):
    with pytest.raises(FixtureProviderForbidden):
        FixtureAcademicProvider(environment="production")
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("ACADEMIC_PROVIDER", "fixture")
    with pytest.raises(FixtureProviderForbidden):
        make_academic_provider()


def test_production_default_is_team1_http(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.delenv("ACADEMIC_PROVIDER", raising=False)
    monkeypatch.setenv("ACADEMIC_API_BASE_URL", "https://academic.internal.invalid/api/v1")
    p = make_academic_provider(token_supplier=lambda: "t")
    assert p.name == "team1-http"


def test_fixture_records_are_valid_and_consistent_with_team1_engine():
    reg = json.loads((FIX / "regulation.json").read_text(encoding="utf-8"))
    data = json.loads((FIX / "academic-records.json").read_text(encoding="utf-8"))
    assert data["x-fixture"]["development_only"] is True
    for rec in data["records"]:
        validate_feature_source(rec["feature_source"])
        assert rec["feature_source"]["student"]["id"].startswith("00000000-0000-4000-8000-")
        cgpa = calculate_gpa(reg, [CourseAttempt(**a) for a in rec["history"]]).gpa
        assert cgpa == rec["feature_source"]["cumulative"]["cgpa"]


def test_unknown_student():
    with pytest.raises(StudentNotFound):
        FixtureAcademicProvider(environment="test").get_feature_source("00000000-0000-4000-8000-999999999999")


def test_batch_reports_missing():
    out = FixtureAcademicProvider(environment="test").batch_get_feature_sources([STEADY, "nope"])
    assert len(out["items"]) == 1 and out["missing"] == ["nope"]


def test_projection_uses_team1_contract():
    p = FixtureAcademicProvider(environment="test")
    r = p.project_gpa(STEADY, [{"course_code": "DEV301", "expected_score": 90},
                               {"course_code": "DEV302", "expected_score": 85},
                               {"course_code": "DEV303", "expected_score": 75}], target_cgpa=3.5)
    assert r["calculation_contract_version"].startswith("1.")
    assert r["projected_cgpa"] is not None and r["target"]["target_cgpa"] == 3.5


def test_projection_rejects_course_not_enrolled():
    with pytest.raises(ValueError):
        FixtureAcademicProvider(environment="test").project_gpa(STEADY, [{"course_code": "XXX999", "expected_score": 90}])


def test_invalid_payload_is_rejected_not_passed_through():
    with pytest.raises(AcademicProviderError):
        validate_feature_source({"student": {"id": "x"}})


def test_http_provider_maps_errors():
    import httpx
    from edupules_academic_provider.http_provider import Team1HttpAcademicProvider

    def handler(req):
        if req.url.path.endswith("/missing"):
            return httpx.Response(404, json={"error": {"code": "academic.not_found", "message": "x"}})
        if "gpa-projection" in req.url.path:
            return httpx.Response(501, json={"error": {"code": "academic.not_implemented", "message": "x"}})
        return httpx.Response(503)

    p = Team1HttpAcademicProvider("http://t1.invalid/api/v1", lambda: "tok",
                                  client=httpx.Client(transport=httpx.MockTransport(handler)))
    with pytest.raises(StudentNotFound):
        p.get_feature_source("missing")
    with pytest.raises(AcademicProviderError) as e:
        p.project_gpa("x", [])
    assert e.value.code == "ai.academic_source_not_implemented"
    with pytest.raises(AcademicProviderError) as e:
        p.get_feature_source("other")
    assert e.value.retryable


def test_http_provider_validates_success_payload():
    import httpx
    from edupules_academic_provider.http_provider import Team1HttpAcademicProvider
    doc = json.loads((FIX / "academic-records.json").read_text(encoding="utf-8"))["records"][0]["feature_source"]
    p = Team1HttpAcademicProvider("http://t1.invalid/api/v1", lambda: "tok",
                                  client=httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(200, json=doc))))
    assert p.get_feature_source(STEADY)["student"]["id"] == STEADY
