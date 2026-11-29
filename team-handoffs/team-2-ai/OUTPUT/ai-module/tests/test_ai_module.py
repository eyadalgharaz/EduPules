import json
import pathlib

import jsonschema
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from edupules_academic_provider.fixture_provider import FixtureAcademicProvider
from edupules_ai.features import FEATURES, derive_features
from edupules_ai.model import LinearRiskModel, ModelRegistry, NoActiveModel
from edupules_ai.router import build_router
from edupules_ai.simulation import GPA_SOURCE, ScenarioInvalid, run_simulation

OUT = pathlib.Path(__file__).resolve().parents[2]
RISK_SCHEMA = json.loads((OUT / "risk-prediction-output-schema.json").read_text(encoding="utf-8"))
STEADY, DECLINING, LOWDATA = ("00000000-0000-4000-8000-000000000101", "00000000-0000-4000-8000-000000000102",
                              "00000000-0000-4000-8000-000000000104")

# TEST-ONLY coefficients: chosen by hand to exercise the code path. NOT a trained model, never deploy.
TEST_MODEL = LinearRiskModel(
    version="test-linear-0.0.0", intercept=-1.0,
    coefficients={"cgpa": -0.9, "attendance_rate_30d": -1.1, "consecutive_absences": 0.5, "submission_rate": -0.6},
    means={"cgpa": 2.5, "attendance_rate_30d": 0.85, "consecutive_absences": 1, "submission_rate": 0.85},
    scales={"cgpa": 0.7, "attendance_rate_30d": 0.1, "consecutive_absences": 1.5, "submission_rate": 0.15},
    thresholds={"Low": 0.25, "High": 0.5, "Critical": 0.75})


@pytest.fixture
def provider():
    return FixtureAcademicProvider(environment="test")


@pytest.fixture
def registry():
    r = ModelRegistry()
    r.activate("risk", TEST_MODEL)
    return r


def test_features_never_impute_zero(provider):
    f = derive_features(provider.get_feature_source(LOWDATA))
    assert f["values"]["cgpa"] is None and "cgpa" in f["missing"]
    assert f["is_low_data"] is True
    assert set(f["values"]) == set(FEATURES)


def test_prediction_matches_output_schema(provider):
    pred = TEST_MODEL.predict(derive_features(provider.get_feature_source(DECLINING)))
    doc = {"student_id": DECLINING, "assessed_at": "2026-11-01T12:00:00Z", **pred}
    jsonschema.validate(doc, RISK_SCHEMA)
    assert pred["risk_level"] in ("High", "Critical")
    assert TEST_MODEL.predict(derive_features(provider.get_feature_source(STEADY)))["risk_level"] in ("Normal", "Low")


def test_simulation_takes_gpa_from_team1_contract(provider, registry):
    scenario = {"course_grades": [{"course_code": "DEV301", "expected_score": 90}, {"course_code": "DEV302", "expected_score": 85},
                                  {"course_code": "DEV303", "expected_score": 75}], "target_cgpa": 3.5, "future_credits_per_semester": 18}
    out = run_simulation(provider, registry, STEADY, scenario)
    direct = provider.project_gpa(STEADY, scenario["course_grades"], 3.5)
    assert out["projected_cgpa"] == direct["projected_cgpa"] and out["semester_gpa"] == direct["semester_gpa"]
    assert out["gpa_calculation_source"] == GPA_SOURCE
    assert out["graduation"]["semesters_remaining"] is not None


def test_simulation_without_model_is_503_not_fake(provider):
    with pytest.raises(NoActiveModel):
        run_simulation(provider, ModelRegistry(), STEADY, {"course_grades": [{"course_code": "DEV301", "expected_score": 90}]})


def test_simulation_rejects_bad_scenario(provider, registry):
    with pytest.raises(ScenarioInvalid):
        run_simulation(provider, registry, STEADY, {"course_grades": [{"course_code": "NOPE1", "expected_score": 90}]})


def test_router(provider, registry):
    from edupules_auth.dev_provider import DevIdentityProvider
    from edupules_auth.fastapi import get_principal, set_identity_provider
    dev = DevIdentityProvider(environment="test")
    set_identity_provider(dev)
    links = {STEADY: dev.authenticate("dev:student").user_id}
    app = FastAPI()
    app.include_router(build_router(get_principal, lambda: provider, registry,
                                    lambda p, sid: links.get(sid) == p.user_id and "ai.simulation.run" in p.permissions),
                       prefix="/api/v1")
    c = TestClient(app)
    body = {"course_grades": [{"course_code": "DEV301", "expected_score": 90}]}
    h = {"Authorization": "Bearer dev:student"}
    assert c.post(f"/api/v1/ai/simulate/{STEADY}", json=body).status_code == 401
    assert c.post(f"/api/v1/ai/simulate/{STEADY}", json=body, headers=h).status_code == 200
    assert c.post(f"/api/v1/ai/simulate/{DECLINING}", json=body, headers=h).status_code == 403
    assert c.get("/api/v1/ai/risk/students", headers=h).status_code == 501
