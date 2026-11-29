# EduPules — Project Audit (Phase 1)

> Audit date: 2026-11-29 · Branch `main` @ `c63e780` · Auditor: production-preparation pass
>
> This document describes the project **as it was found**, before the
> production-preparation changes. The changes made afterwards are listed in
> [`docs/MOCK_DATA_REMOVAL.md`](./MOCK_DATA_REMOVAL.md) and
> [`docs/TEAM_INTEGRATION_GUIDE.md`](./TEAM_INTEGRATION_GUIDE.md).

---

## 1. Existing architecture

```text
EduPules/
├── frontend/      React 19 + TypeScript 5.6 + Vite 6 + Tailwind 4 + Recharts
│   └── src/
│       ├── pages/            65 page components (dean/, professor/, ta/, advisor/, student/, root)
│       ├── components/       layout, ui kit, professor modals, AIAssistant
│       ├── context/          AuthContext (JWT in localStorage), ThemeContext
│       ├── lib/              api.ts, adminPanelApi.ts, hooks.ts, 4 × *MockData.ts
│       └── types/index.ts    shared TS types (string ids)
├── backend/       FastAPI 0.115 + SQLAlchemy 2.0 + psycopg2 + python-jose + bcrypt
│   ├── main.py               app factory, middleware, router registration
│   └── app/
│       ├── api/              auth, students, courses, quizzes, risk, interventions,
│       │                     notifications, admin_panel, analytics, analytics_extended,
│       │                     career_roadmap, v1/endpoints/{ai,analytics,health}
│       ├── ai/               risk_model.py (v1, unused), risk_model_v2.py (active)
│       ├── models/models.py  16 SQLAlchemy models (integer PKs)
│       ├── core/             config (pydantic-settings), logging
│       └── db/database.py    engine/session, Base
├── database/      Raw SQL: 001_schema, 002_seed, 003_views, 004–006 demo, 999 rollback, schema.sql
├── ai-model/      EMPTY directory
├── docs/          API.md, SETUP.md, seminar decks/diagrams, older audit
└── bundle.txt, bundle (3).md   4–6 MB concatenated source dumps (committed)
```

* **Shape:** a single FastAPI process + single PostgreSQL database + Vite SPA
  (dev proxy `/api → localhost:8000`). This is already a monolith; it is not yet
  *modular* — routers are organised by screen ("analytics_extended",
  "ta-full-dashboard") rather than by domain.
* **API versioning:** all routes are under `/api/v1/…` (good), but the same
  router is mounted under several unrelated prefixes as path-compat shims
  (e.g. `risk.router` is mounted at `/api/v1/ai/assess`, `/api/v1/ai/attendance`
  **and** `/api/v1/students/stats`).
* **Auth:** JWT (HS256) access token only; no refresh token, no revocation, no
  sessions table. Roles are a fixed PostgreSQL enum
  (`student, professor, advisor, admin, ta`); there is no permissions model.
* **Schema management:** none. `main.py` calls `Base.metadata.create_all()` at
  startup; the real schema lives in hand-run SQL files. No Alembic.
* **OpenAPI:** FastAPI auto-docs at `/docs` exist, but most routes have no
  response models, so the spec is incomplete.

## 2. Existing features (inventory)

### 2.1 Frontend routes (`App.tsx`)

| Area | Routes | Notes |
|---|---|---|
| Public | `/auth` | Login with 4 quick-fill demo credentials embedded in the bundle |
| Dean/Admin | `/admin/cmd`, `/students`, `/instructors`, `/admin-staff`, `/courses`, `/departments`, `/attendance`, `/exams`, `/analytics`, `/alerts`, `/reports`, `/interventions`, `/dsettings`, `/admin/data-panel` | Most Dean pages already call `AnalyticsExtAPI` |
| Professor | `/professor`, `/courses`, `/students`, `/risk`, `/quizzes`, `/settings`, `/attendance`, `/communication`, `/ta-management`, `/reports` | Mostly mock / inline data |
| TA (+Advisor) | `/ta`, `/sections`, `/attendance`, `/grading`, `/tracking`, `/communication`, `/materials`, `/reports`, `/schedule`, `/my-students`, `/interventions`, `/progress` | All on `taMockData` or inline arrays |
| Student | `/student`, `/progress`, `/courses`, `/quizzes`, `/simulation`, `/financial`, `/inbox`, `/documents`, `/exams`, `/announcements`, `/career-roadmap`, `/payment-methods` | All inline data except Career Roadmap (real Gemini call via backend) |
| Legacy | `/simulation`, `/quiz/builder`, `/admin-legacy` | |

**Unrouted page components** (compiled but unreachable — duplicates of Dean
pages): `AdminAnalytics`, `AdminQuizzes`, `AdminRiskMonitor`, `AdminSettings`,
`AdminStudents`, `AdvisorDashboard`, `SimulationPage`. They are *not* deleted;
they are flagged as duplicates in §7.

### 2.2 Backend endpoints (98 routes)

| Router file | Mounted at | Auth | State |
|---|---|---|---|
| `auth.py` | `/api/v1/auth` | login/me | Works. **`/register` is public and accepts any role, including `admin`.** |
| `students.py` | `/api/v1/students` | JWT | `StudentResponse` expects `name`/`email` on `Student` (they live on `User`) → list/detail serialization fails at runtime |
| `courses.py` | `/api/v1/courses` | partial | list/create only (frontend also calls get/update/delete/students → 404) |
| `quizzes.py` | `/api/v1/ai/quizzes` | partial | list/get/create/submissions/analytics; frontend `update/delete/submit` → 404/405 |
| `interventions.py` | `/api/v1/ai/interventions` | partial | list/create/patch-status; frontend calls `GET /{id}` and `PUT /{id}` → 404/405 |
| `risk.py` | `/api/v1/ai/assess`, `/api/v1/ai/attendance`, `/api/v1/students/stats` | **none** | `dashboard/stats` returns **hardcoded** `attendance_rate: 76`, `intervention_count: 4` |
| `notifications.py` | `/api/v1/ai/notifications` | partial | |
| `analytics_extended.py` (2 580 lines) | `/api/v1/analytics` | mostly JWT | Real SQL for dashboards; contains **fabricated fallbacks** (see §3.3) |
| `v1/endpoints/analytics.py` | `/api/v1/analytics` | **none** | Real SQL; shadowed by `analytics_extended` for overlapping paths |
| `analytics.py` (legacy) | *not mounted* | — | Dead code; two endpoints return `[]` placeholders |
| `v1/endpoints/ai.py` | `/api/v1/ai` | **none** | predict / batch-predict / simulate / model-info / explain (rule-based model) |
| `admin_panel.py` | `/api/v1/admin-panel` | admin | **Generic CRUD over any registered table**, incl. `users`; auto-creates users with `@auto.eduguard.edu` emails |
| `career_roadmap.py` | `/api/v1/generate` | student | Calls Google Gemini with `GEMINI_API_KEY` |
| `health.py` | `/health` | none | |

Frontend calls with **no backend implementation**: `POST /ai/simulate/{id}`
(backend has `POST /ai/simulate` with a different body), `/courses/{id}`,
`/courses/{id}/students`, `PUT/DELETE /courses/{id}`, `PUT/DELETE /ai/quizzes/{id}`,
`POST /ai/quizzes/{id}/submit`, `GET/PUT /ai/interventions/{id}`.

### 2.3 Database

`database/001_schema.sql` (authoritative, 22 tables) vs `models.py` (16 models):

| Table | In SQL | In ORM | Notes |
|---|---|---|---|
| users, students, professors, advisors, courses, enrollments, attendances, activity_logs, risk_assessments, intervention_plans, intervention_actions, notifications, quizzes, questions, quiz_submissions, audit_logs | ✓ | ✓ | ORM columns are a subset of SQL columns (e.g. `courses.is_active`, `max_students`, `department_id` exist only in SQL) |
| departments, teaching_assistants, course_sections, announcements, grade_records | ✓ | ✗ | Queried with raw `text()` SQL from `analytics_extended.py` |
| personal_access_tokens | ✓ | ✗ | Laravel Sanctum leftover — unused by FastAPI |

* Integer `SERIAL`/`BIGSERIAL` PKs, mixed `INTEGER` vs `BIGINT` FKs.
* No faculties, programs, academic years, semesters (semester is a free-text
  column on `courses`), regulations, prerequisites, grade components, transcripts.
* Triggers: `updated_at`, **`update_student_gpa`** (GPA recomputed in SQL from
  `enrollments.grade` — an academic calculation that must become Team 1's
  single calculation contract), `audit_user_changes`.
* `003_views.sql`: 5 views + 2 materialized views (risk summary, course analytics, department analytics, quiz performance).
* `schema.sql` is an older "unified" duplicate of `001_schema.sql` → conflicting source of truth.

## 3. Mock, hardcoded, static and simulated data

### 3.1 Mock modules (`frontend/src/lib/*MockData.ts`) — actual usage

| Module | Imported by | Used as |
|---|---|---|
| `mockData.ts` | AdvisorDashboard*, ProfessorDashboard, StudentDashboard, QuizBuilder, SimulationPage*, professor/ProfessorQuizzes, professor/ProfessorStudents, professor/RiskHeatmap | Students, courses, risk assessments, interventions, quizzes, submissions; **`generateTimeSeries()` uses `Math.random()`**; **`simulateWhatIf()` is a client-side GPA/risk engine** that conflicts with the backend model |
| `professorMockData.ts` | professor/MyCourses, professor/CourseDetail, components/professor/QuizBuilderModal (type only) | Courses, modules, assessments, assignments, gradebook, announcements + **type definitions** (`QuizQuestion`, `ProfCourse` …) |
| `taMockData.ts` | ta/TADashboard, TASections, TAAttendance, TAGrading, TATracking, TACommunication, TAMaterials, TAReports, TASchedule | TA students, sections, materials, announcements, schedule + types |
| `deanMockData.ts` | **no importer** (Dean pages were already migrated to `AnalyticsExtAPI`) | Interfaces + arrays; dead code |

\* unrouted page.

### 3.2 Inline hardcoded data inside pages (not via mock modules)

| Page | Inline fake data |
|---|---|
| `components/layout/DashboardLayout.tsx` | Header notification dropdown (4 hardcoded alerts) |
| `pages/AuthPage.tsx` | Demo e-mails **and passwords** (`1`, `11`, `111`, `1111`) shipped in the production bundle |
| `pages/AdminQuizzes.tsx`* | `initialQuizzes` |
| `pages/AdminSettings.tsx`* · `dean/DeanSettings.tsx` · `professor/ProfessorSettings.tsx` | "Save" shows success without calling any API (**silent fake success**) |
| `pages/advisor/AdvisorInterventions.tsx` | `INITIAL` plans, `STUDENTS` names |
| `pages/advisor/AdvisorProgress.tsx`, `AdvisorStudents.tsx` | Student lists, trend |
| `pages/AdvisorDashboard.tsx`* | `improvementData` |
| `pages/dean/DeanAdminStaff.tsx` | `adminStaff` |
| `pages/dean/DeanAnalytics.tsx` | `aiRecommendations`, `forecastGpa` |
| `pages/dean/DeanInterventions.tsx` | `interventions` |
| `pages/dean/DeanReports.tsx` | `reportTemplates` (UI config — acceptable) |
| `pages/dean/DeanStudents.tsx` | `DEPARTMENTS` list (should come from Team 1) |
| `pages/professor/CourseDetail.tsx`, `MyCourses.tsx` | `enrolledStudents`, `courseStats`, `gradeDistribution` |
| `pages/professor/ProfessorAttendance.tsx`, `ProfessorReports.tsx` | `arabStudents`, `sessions` |
| `pages/professor/ProfessorCommunication.tsx` | `inbox`, `forumPosts` |
| `pages/professor/TAManagement.tsx` | `mockTAs` |
| `pages/ProfessorDashboard.tsx` | `coursePerformance`, `studentRadar` |
| `pages/student/*` | Announcements, calendar, current/available courses, schedule, document requests, exams, payment history, installments, scholarships, inbox, **saved payment cards**, semester GPAs, skill radar, quiz history, practice questions, simulation courses |
| `pages/ta/TADashboard.tsx`, `TAReports.tsx`, `TACommunication.tsx` | `weekData`, `TREND`, `FORUM` |
| `components/AIAssistant.tsx` | Canned starter messages (UI copy — acceptable) |

Pure UI configuration (option lists, tab definitions, colour palettes,
`ORDER` of weekdays, form select options) is **not** fake data and was left in place.

### 3.3 Backend hardcoded / fabricated responses

| Location | Issue |
|---|---|
| `risk.py::get_dashboard_stats` | `attendance_rate: 76`, `intervention_count: 4` literals; `at_risk_count` counts all historical assessments, not latest per student |
| `analytics_extended.py::ta_full_dashboard` | `quiz1 = labGrade × 0.95`, `quiz2 = labGrade × 0.90` (invented scores); `section` defaults to `"Sec 1"`; weekly chart falls back to a **hardcoded W1–W5 array**; `sec2 = sec1 − 3` (invented second series) |
| `analytics_extended.py::ta_sections` | When no sections exist, **fabricates** sections (`"Lab 3"`, `"Sun/Tue"`, `"09:00"`) |
| `analytics_extended.py::ta_report` | Defaults `87.0` / `80.0` when no data; hardcoded W7–W9 fallback; `sec2 = sec1 − 3` |
| `analytics_extended.py::departments` | `att_rate` defaults to `75.0` when no attendance records |
| `analytics.py` (unmounted) | `legacy-department`, `legacy-trends` return `[]` placeholders |
| `core/config.py` | Default `DATABASE_URL` contains a real-looking password |

### 3.4 Seed scripts and demo accounts

| File | Content | Risk |
|---|---|---|
| `002_seed.sql` | **`TRUNCATE … CASCADE` of all core tables**, then 8 departments, ~120 fake students, professors, TAs, 24 courses, enrollments, attendance, risk rows. All passwords `password123` | Catastrophic if run against production |
| `004_demo_users.sql` | `UPDATE` password hashes for 4 demo accounts | |
| `005_demo_login_accounts.sql` | Inserts `admin@eduguard.edu` / `1`, professor `11`, TA `111`, student `1111` | Trivial admin password |
| `006_demo_professor_workload.sql` | Demo courses CS310/CS320 + enrollments + attendance | |
| `999_rollback_demo_data.sql` | Removes 005/006 data | |

Startup does **not** run these automatically (only `create_all`), but they sat
next to the production schema with a "Run order 1 of 3 → 002_seed" header.

### 3.5 Secrets

* `backend/.env` is git-ignored and **not** in history ✓. It contains a
  `GEMINI_API_KEY`, `API_KEY`, `SECRET_KEY`, `DATABASE_URL` (values not reproduced here).
* **Committed:** `backend/.env.example` and `backend/app/core/config.py` contain the
  real local PostgreSQL password for user `postgres`; the same value appears 10× in
  `bundle.txt` / `bundle (3).md`. The repository has a GitHub remote.
  → **Rotate that PostgreSQL password** and any server that reuses it.
* Demo passwords and bcrypt hashes are committed in `database/00{2,4,5}_*.sql`
  and in `AuthPage.tsx`. Never reuse these accounts outside local development.
* `bundle.txt` / `bundle (3).md` are full source dumps (≈170 k lines) committed to
  git; they duplicate code and leak config. Recommend removing from the repo
  (not deleted in this pass — see remaining tasks).

## 4. Backend readiness

| Concern | Status |
|---|---|
| Domain modularity | ✗ Screen-oriented routers; academic, AI and platform logic mixed in `analytics_extended.py` |
| Authorization | ✗ Role checks are ad-hoc string compares; a large share of routes had no auth dependency at all (all of `ai`, `v1/analytics`, `risk`; parts of quizzes/interventions/courses/notifications) |
| Response contracts | ✗ Few `response_model`s; envelope inconsistent (`{success,data}` vs bare objects) |
| Error handling | ◐ Middleware converts unhandled errors to JSON 500; no error code contract |
| Migrations | ✗ None (create_all + manual SQL) |
| Tests | ✗ `pytest` in requirements, zero tests |
| Logging | ◐ stdout logging; no request IDs |
| Config | ◐ pydantic-settings; insecure defaults (`SECRET_KEY`, DB URL) |
| Rate limiting / lockout | ✗ |
| CORS | ◐ hardcoded localhost origins added to configured ones |

## 5. Database readiness

| Concern | Status |
|---|---|
| Single source of truth | ✗ `001_schema.sql` and `schema.sql` diverge; ORM covers 16/22 tables |
| UUID identifiers | ✗ Integer PKs everywhere |
| UTC timestamps | ◐ `TIMESTAMPTZ` used for most columns; `enrollment_date` is `DATE` |
| Academic structure | ✗ No faculties / programs / academic years / semesters / regulations / prerequisites |
| Grades | ◐ `enrollments.grade` (single float) + `grade_records` (unused by ORM); GPA computed by DB trigger |
| Ownership | ✗ `risk_assessments` FK → `students` (fine), but `students.gpa` is written both by trigger and by admin panel |
| Seeds separated | ✗ (fixed in this pass) |

## 6. AI readiness

* `risk_model_v2.py` is a **deterministic, rule-based weighted score** with
  hand-tuned weights and thresholds (labelled "SHAP-style" but not SHAP). It is
  not a trained ML model; there is no training data pipeline, no evaluation, no
  persisted model artefact, no versions table. `ai-model/` is empty.
* `risk_model.py` (v1) is an unused duplicate.
* Feature inputs (`gpa`, `attendance_rate`, `quiz_average`, …) are passed in by
  the caller; nothing builds features from the database.
* What-if simulation exists twice: backend `POST /ai/simulate` (model-based)
  and frontend `simulateWhatIf()` (independent formula) — **conflicting engines**.
* `risk_assessments` rows come only from seeds; no job writes predictions.
* Career roadmap uses Gemini (external LLM) — needs data-processing review
  before sending student data to a third party.

## 7. Duplicated or conflicting implementations

1. `database/schema.sql` vs `database/001_schema.sql`.
2. `app/ai/risk_model.py` vs `risk_model_v2.py`.
3. `app/api/analytics.py` (unmounted) vs `v1/endpoints/analytics.py` vs `analytics_extended.py` (same prefix, first-match wins).
4. Frontend `simulateWhatIf` vs backend `/ai/simulate`.
5. GPA: SQL trigger `update_student_gpa` vs any future application calculation.
6. Admin pages (`Admin*.tsx`, unrouted) vs Dean pages (`dean/*.tsx`, routed).
7. Notifications: `/api/v1/ai/notifications` (notifications.py) vs `/api/v1/analytics/notifications` (analytics_extended).
8. Interventions: `/api/v1/ai/interventions` vs `/api/v1/analytics/interventions`.
9. Type definitions duplicated in `types/index.ts`, `deanMockData.ts`, `professorMockData.ts`, `taMockData.ts`.

## 8. Missing production requirements

* Alembic migrations; UUID strategy; academic calendar & structure tables.
* Refresh tokens, logout revocation, password reset, account lockout, MFA option.
* Permission model separated from roles; per-endpoint permission enforcement.
* Institution settings / branding persistence (Settings pages have no backend).
* Notification preferences, announcement targeting, audit-log API.
* Import/export jobs (CSV/XLSX for students, grades, attendance).
* Trained, evaluated, versioned ML model; feature pipeline; prediction history.
* Automated tests (unit, API, integration), CI, OpenAPI response schemas.
* Structured logging with request IDs; health/readiness split.
* Finance module (fees, installments, scholarships, payment methods) — **no backend
  and no owning team**; payment-card storage must never be built in-house (PCI-DSS).
* Messaging/inbox, discussion forum, course materials storage — no backend.

## 9. Recommended ownership of existing features

| Team | Existing features / pages |
|---|---|
| **Team 1 — Academic** | Students (Dean/Admin students, Professor students, TA tracking), courses & sections (MyCourses, CourseDetail, DeanCourses, TASections, TASchedule, StudentCourses), enrollments, attendance (Dean/Professor/TA attendance), grades & gradebook (TAGrading, CourseDetail gradebook, StudentProgress GPA), exams & quizzes (DeanExams, ProfessorQuizzes, QuizBuilder, StudentQuizzes, StudentExams, AdminQuizzes), departments, instructors & TA assignment (DeanInstructors, TAManagement), academic reports (DeanReports, ProfessorReports, TAReports), transcripts & document requests (StudentDocuments), course materials (TAMaterials) |
| **Team 2 — AI** | Risk heatmap, AdminRiskMonitor, Dean/Admin analytics, AI alert center (DeanAlerts), interventions (DeanInterventions, AdvisorInterventions), advisor caseload & progress (AdvisorStudents, AdvisorProgress, AdvisorDashboard), what-if simulation (StudentSimulation, SimulationPage), AI insights on dashboards, career roadmap, AIAssistant, `risk_model_v2` |
| **Team 3 — Platform** | Auth page, AuthContext, DashboardLayout (navigation, header notifications), user & staff management (DeanAdminStaff, AdminDataPanel), Settings pages (Admin/Dean/Professor), notifications, announcements (StudentAnnouncements, TA/Professor announcement composer), messaging (StudentInbox, ProfessorCommunication, TACommunication), audit logs |
| **Unassigned — decision required** | StudentFinancial, StudentPaymentMethods (finance/bursar domain is outside all three charters) |

Composite dashboards (DeanDashboard, ProfessorDashboard, StudentDashboard,
TADashboard) are **owned by the team that owns the page shell** (Team 1 for
Professor/Student/TA, Team 2 for Dean analytics dashboard) and compose widgets
from each team's service layer; see `docs/TEAM_INTEGRATION_GUIDE.md §7`.

## 10. Baseline checks (before changes)

| Check | Result |
|---|---|
| `npx tsc -b` (frontend) | **Failed — 92 errors** (89 × TS6133 unused symbols, TS2367 in QuizBuilderModal, TS2304 missing `ProgressBar` import in QuizBuilder, TS2322 in RiskHeatmap) |
| Backend import (`import main`) | Imports; 98 routes registered |
| Backend tests | None exist |
