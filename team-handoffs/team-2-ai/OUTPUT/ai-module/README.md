# `edupules_ai` — Team 2 module skeleton

| File | Status |
|---|---|
| `edupules_ai/features.py` | **Implemented + tested** — AcademicFeatureSource → feature vector (`fs-1.0.0`), missing values stay `None` |
| `edupules_ai/model.py` | **Interface + explainable linear scorer** (`linear_exact` contributions). No trained model ships; without an active model the API returns **503 `ai.model_unavailable`** |
| `edupules_ai/simulation.py` | **Implemented + tested** — what-if orchestration; every GPA number comes from Team 1's calculation contract via `AcademicProvider.project_gpa` |
| `edupules_ai/router.py` | `POST /ai/simulate/{id}` implemented; all other contract operations **501 `ai.not_implemented`** |
| `../ai-models/models.py` | SQLAlchemy models matching `../ai-database-schema.sql` |

Depends on `../../INPUT/academic-provider` and `../../INPUT/auth-provider` (see `tests/conftest.py`).

```bash
pip install fastapi httpx pyjwt jsonschema pytest
pytest -q tests
```

Test coefficients in `tests/test_ai_module.py` are hand-picked to exercise the code
path. They are **not** a model and must never be registered in `ai.model_versions`.
A production model needs training on the institution's own historical data and a
completed `../model-evaluation-report-template.md` (incl. fairness slices) before
`POST /ai/models/{version}/promote`.
