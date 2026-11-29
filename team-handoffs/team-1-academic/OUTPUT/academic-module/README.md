# `edupules_academic` — Team 1 module skeleton

| File | Status |
|---|---|
| `edupules_academic/calculation.py` | **Implemented + tested** — the only GPA/grade/standing/attendance engine |
| `edupules_academic/feature_source.py` | **Implemented + tested** — shapes AcademicFeatureSource documents |
| `edupules_academic/interfaces.py` | Protocols for other modules (`AcademicReadService`, `AcademicScopeResolver`) |
| `edupules_academic/router.py` | Skeleton — every planned endpoint returns **501** `academic.not_implemented` |
| `../academic-models/models.py` | SQLAlchemy models matching `../academic-database-schema.sql` |

```bash
pip install -r requirements.txt
pytest -q tests
```

Next for Team 1: repositories over `academic-models`, implement the router
endpoints in the order of `../README.md` → "Delivery order", Alembic branch
`academic`, then replace the legacy endpoints listed in the API contract
(`x-legacy-path`).
