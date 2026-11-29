# Team 2 — AI & Academic Intelligence · OUTPUT package (`team-2-ai-output`) v1.0.0

Team 2 owns **derived intelligence**: features, risk predictions + explanations,
early-warning alerts, insights, forecasts, what-if simulation, interventions and
model lifecycle. It owns **no academic facts** and **no GPA engine**.

| File | Purpose | Consumers |
|---|---|---|
| `ai-database-schema.sql` | Target DDL, schema `ai` (derived data only) | Integration |
| `ai-models/` | SQLAlchemy 2.0 models (Alembic branch `ai`) | Team 2 |
| `ai-api-contract.yaml` | OpenAPI 3.1 for `/ai/*`, `/interventions/*` (`x-status`, `x-legacy-path`) | Frontend |
| `academic-feature-input-schema.json` | What Team 2 needs from Team 1 (Team 1 implements it) | Team 1 |
| `risk-prediction-output-schema.json` | Risk prediction document incl. explainability + data quality | Frontend, Team 3 (events) |
| `ai-event-contract.json` | `ai.risk.alert_raised`, `ai.intervention.*` events | Team 3 |
| `model-evaluation-report-template.md` | Required before any model is promoted | Team 2, reviewers |
| `ai-module/` | Python package skeleton + tests | Team 2 |

## Ownership

* Tables: schema `ai`. API prefixes: `/ai/*`, `/interventions/*`.
* UI: `frontend/src/modules/ai/*` and the pages in `../../integration/integration-map.md`.
* Permissions: `ai.*` keys.

## Hard rules

1. Academic facts only through `AcademicProvider` (`INPUT/academic-provider`). No SQL on `academic.*`.
2. GPA / letters / credits / standing only from Team 1's calculation contract. Responses carry
   `gpa_calculation_source: "team-1-academic-calculation-contract"`.
3. Notifications only by publishing events (`ai-event-contract.json`) — Team 3 delivers them.
4. No fabricated predictions: no active model → 503; low data → `data_quality.is_low_data = true`.
5. Explanations must come from a documented method (`explanation_method`).

## Definition of done (Team 2)

See `docs/TEAM_INTEGRATION_GUIDE.md` §10.
