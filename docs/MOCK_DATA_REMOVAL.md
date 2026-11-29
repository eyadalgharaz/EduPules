# Mock data removal — what was removed, isolated or replaced

Companion to `PROJECT_AUDIT.md §3` (which lists what existed before). Rule applied:
no fixture or hardcoded record is reachable from production code; when a real
endpoint is missing the UI shows a *not available yet* / *empty* / *error* state —
never invented values and never a fake success.

## 1. Frontend mock modules → isolated under `tests/fixtures/` (not imported by `src/`)

| Was | Now | Replaced in production code by |
|---|---|---|
| `frontend/src/lib/mockData.ts` (incl. `Math.random()` time series and client-side `simulateWhatIf` GPA/risk engine) | `tests/fixtures/frontend/lib/mockData.ts` | `modules/academic/*`, `modules/ai/*`; simulation = Team 2 `POST /ai/simulate/{id}` (GPA from Team 1 contract) — no client GPA engine |
| `frontend/src/lib/professorMockData.ts` | `tests/fixtures/frontend/lib/professorMockData.ts` | types → `modules/academic/professorTypes.ts`; data → `modules/academic/courseViews.ts` |
| `frontend/src/lib/taMockData.ts` | `tests/fixtures/frontend/lib/taMockData.ts` | `pages/ta/useTAWorkspace.ts` over `modules/academic` + `modules/platform` |
| `frontend/src/lib/deanMockData.ts` (dead code) | `tests/fixtures/frontend/lib/deanMockData.ts` | — |

Verification: `grep -rnE "^import .*(fixture|MockData)" frontend/src` → no matches
(only comments mention `tests/fixtures`).

## 2. Inline page data → `tests/fixtures/frontend/pages/**/*.fixture.ts` + real loaders

25 page fixture files (pages listed in `PROJECT_AUDIT.md §3.2`) plus
`components/DashboardLayout.fixture.ts`. Each page now loads through
`useResource` / `combineResources` and renders `PageResource` (loading, empty,
error, unauthorized, forbidden, not-implemented). Notable behaviour changes:

| Page | Change |
|---|---|
| AuthPage | Demo e-mails **and passwords removed** from the bundle. Optional dev helper lists e-mails only, and only when `import.meta.env.DEV && VITE_ENABLE_DEV_LOGIN_HELPER=true` |
| DashboardLayout | Header notifications from `PlatformAPI.notifications` (no hardcoded alerts) |
| Admin/Dean/Professor Settings | "Save" calls `PUT /settings`; failure shows an error toast (no silent fake success) |
| ProfessorReports | Removed hardcoded real-university name, fabricated transcript rows and "Digital signature applied" claim; uses transcript + branding APIs |
| CourseDetail | `Math.random()` and client-side total/letter calculation removed; totals come from the gradebook API (Team 1 engine) |
| ProfessorAttendance | Check-in code is server-issued (`POST /attendance/sessions`), not generated in the browser |
| StudentSimulation / SimulationPage | Rewritten to call Team 2 simulation; no GPA maths in the browser |
| StudentFinancial / StudentPaymentMethods | Card-entry form **removed** (PCI scope); finance endpoints are **unassigned** (`modules/unassigned/finance.ts`) and show not-available |
| DeanAnalytics | Removed fabricated "+15%" improvement figures |
| DeanStudents | Department list from API; risk shows "Not assessed" when null |
| AIAssistant | Calls `POST /ai/assistant/messages` (canned starter prompts kept — UI copy) |

Pure UI configuration (tab definitions, option lists, colour palettes, weekday order) stayed in place.

## 3. Backend fabricated responses → removed

| Location | Before | Now |
|---|---|---|
| `risk.py::get_dashboard_stats` | literals `attendance_rate: 76`, `intervention_count: 4`; at-risk counted all historical rows | computed from data (latest assessment per student); unknown → `null` |
| `analytics_extended.py::ta_full_dashboard` | invented `quiz1/quiz2` from lab grade, default section `"Sec 1"`, hardcoded W1–W5 chart, `sec2 = sec1 − 3` | quiz fields `null`, no default section, chart from real attendance weeks only (`{week, week_start, rate}`) |
| `analytics_extended.py::ta_sections` | fabricated sections when none existed | empty list |
| `analytics_extended.py::ta_report` | defaults `87.0`/`80.0`, hardcoded W7–W9, invented second series | real values or `null`; trend `{week, avg_grade}` from data |
| `analytics_extended.py::departments` | attendance defaulted to `75.0` | `null` when no records |
| `analytics_extended.py::students` | risk level/score/trend placeholders | `null` (UI: "Not assessed") |
| `core/config.py` | password inside default `DATABASE_URL` | no default credentials; production config validation fails on defaults |

## 4. Seeds → `database/dev-seeds/` (guarded)

`002_seed.sql`, `004_demo_users.sql`, `005_demo_login_accounts.sql`,
`006_demo_professor_workload.sql`, `999_rollback_demo_data.sql` moved to
`database/dev-seeds/`; each now starts with a guard that aborts unless the session opts in
(`PGOPTIONS='-c edupules.allow_dev_seed=on' psql -d edupules_dev -f <file>`). Startup never runs them; `create_all` runs only
when `AUTO_CREATE_TABLES=true` and `ENVIRONMENT` is not production; schema changes go
through Alembic (`backend/alembic`, baseline `0001`). `database/schema.sql` (duplicate
"unified" schema) moved to `database/legacy/`.

## 5. Handoff fixtures (development only)

| Fixture | Guard |
|---|---|
| `team-handoffs/team-2-ai/INPUT/academic-provider/fixtures/` (4 synthetic "DEV" students) | `FixtureAcademicProvider` refuses `ENVIRONMENT=production`; file must be marked `development_only` |
| `team-handoffs/shared/python/edupules_auth/fixtures/identities.json` (one identity per role, no passwords, `@example.invalid`) | `DevIdentityProvider` refuses production |
| `team-handoffs/team-3-platform/INPUT/notification-events/examples/` | `ExampleEventSource` refuses production |

All ids are in the `00000000-0000-4000-8000-…` range; no real names, institutions or records.

## 6. Secrets

`.gitignore` now covers `.env`, `.env.*` (except `.env.example`), `**/.env`,
`frontend/.env.local`. `backend/.env.example` and `frontend/.env.example` contain
placeholders only. **Rotate** the PostgreSQL password that was committed in
`backend/.env.example`, `backend/app/core/config.py` and the `bundle*` dumps
(see `PROJECT_AUDIT.md §3.5`).
