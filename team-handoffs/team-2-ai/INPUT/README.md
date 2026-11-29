# Team 2 — AI & Academic Intelligence · INPUT package

You can start **today** without Team 1 or Team 3.

## Start here
1. Read `../../shared/`.
2. `academic-provider/` — `AcademicProvider` + **dev-only** fixture provider (4 synthetic students
   generated with Team 1's own engine) + the real Team 1 HTTP provider. `ACADEMIC_PROVIDER=fixture` today,
   `team1-http` / `team1-inprocess` later. GPA projections come from Team 1's calculation contract
   (vendored read-only copy) — **you never compute GPA**.
3. `auth-provider/` — `edupules_auth`; `AUTH_PROVIDER=dev`, `Bearer dev:academic_advisor`, `dev:svc-ai` for batch jobs.
4. `contracts/` — Team 1 entities/API/calculation/regulation contracts, Team 3 auth/identity/permissions/event envelope.
5. Your deliverables: `../OUTPUT/README.md`.

## Responsibilities
Feature engineering from AcademicFeatureSource; risk (and dropout / course-failure)
models, training, evaluation (incl. fairness), registry and promotion; batch and
on-demand scoring; explanations; early-warning alert rules; insights and forecasts;
what-if simulation (orchestration + re-scoring only); interventions (plans, actions,
outcomes); engagement analytics; AI assistant; AI events.

## Existing code you take over

| Legacy | Where | Target |
|---|---|---|
| `risk_assessments`, `intervention_plans`, `intervention_actions`, `activity_logs` tables | `database/001_schema.sql` | `ai.*` (`OUTPUT/ai-database-schema.sql`) |
| `risk_model.py`, `risk_model_v2.py` | `backend/app/ai/` | `edupules_ai` model registry — must be re-trained & evaluated before promotion (`OUTPUT/model-evaluation-report-template.md`) |
| `/ai/*` (engine, assess, interventions, notifications proxy), `/students/stats`, risk parts of `/analytics/*`, career roadmap | `backend/app/api/v1/endpoints/ai.py`, `backend/app/api/{risk,interventions,career_roadmap}.py`, `analytics_extended.py` | `/api/v1/ai/*`, `/interventions/*` |
| `POST /ai/simulate` (took raw features, own GPA maths) | backend | `POST /ai/simulate/{student_id}` (`OUTPUT/ai-module/edupules_ai/simulation.py`) |
| Frontend service | `frontend/src/modules/ai/*` | yours |

`risk.py` dashboard stats were rewritten to real SQL; previously fabricated risk
values on `/analytics/students` now return `null` ("Not assessed" in the UI).

## UI you own
Risk heatmap, Dean dashboard/analytics/alerts/interventions, advisor pages
(`/ta/my-students`, `/ta/interventions`, `/ta/progress`), student simulation and
career roadmap, AI widgets inside Team 1 dashboards, AI assistant.

## Do not
- read `academic.*` tables or build your own GPA/credit/standing logic;
- send notifications directly (publish `ai.*` events);
- ship a model without an evaluation report, or show a score when no model is active.
