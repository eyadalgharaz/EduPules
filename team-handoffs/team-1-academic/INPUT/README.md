# Team 1 — Academic Management System · INPUT package

You can start **today** without Team 3: authenticate with dev identities, publish
events to an in-memory publisher, and serve the frontend pages that already call
your contract paths.

## Start here
1. Read `../../shared/` (architecture, database/API/event/frontend standards, integration rules).
2. `auth-provider/` — `edupules_auth` package. Run your API with `AUTH_PROVIDER=dev`
   and call it with `Authorization: Bearer dev:professor` (or `dev:student`, `dev:teaching_assistant`, …).
   Switch: `AUTH_PROVIDER=platform` (see `auth-provider/README.md`).
3. `contracts/` — read-only copies of what you consume (auth, identity, permissions,
   event envelope, **academic-feature-input-schema.json = what Team 2 needs from you**). See `contracts/MANIFEST.json`.
4. Your deliverables: `../OUTPUT/README.md` (delivery order + definition of done).

## Responsibilities
Faculties, departments, programs, academic years, semesters, regulations (bylaws);
student academic profiles, staff academic profiles (professor/TA/advisor);
courses, prerequisites, study plans, sections, instructor/TA assignment;
enrollment rules; grade components, gradebook, publication, amendments;
**the GPA/CGPA/standing/attendance calculation engine** (`OUTPUT/academic-module/edupules_academic/calculation.py`);
attendance sessions; assessments (quizzes/assignments/exams) and submissions;
course materials; transcripts and document requests; academic reports;
**AcademicFeatureSource for Team 2**; academic events.

## Existing code you take over (legacy → target)

| Legacy | Where | Target |
|---|---|---|
| `students`, `professors`, `advisors`, `teaching_assistants`, `courses`, `course_sections`, `enrollments`, `attendances`, `grade_records`, `departments`, `quizzes`, `questions`, `quiz_submissions` tables | `database/001_schema.sql`, `backend/app/models/models.py` | `academic.*` (`OUTPUT/academic-database-schema.sql`, data dictionary has the mapping) |
| `update_student_gpa` SQL trigger | `database/001_schema.sql` | **delete after migration** — GPA only via `calculation.py` |
| `/students/*`, `/courses/*` routers | `backend/app/api/students.py`, `courses.py` | `/api/v1/students`, `/courses` |
| academic parts of `/analytics/*` (departments, courses, attendance-summary, ta-*, exam-analytics, instructors, student/professor dashboards) | `backend/app/api/analytics_extended.py`, `analytics.py` | Team 1 endpoints per `x-legacy-path` in `OUTPUT/academic-api-contract.yaml` |
| `/ai/quizzes/*` (quizzes are academic assessments) | `backend/app/api/quizzes.py` (mounted at `/api/v1/ai/quizzes`) | `/assessments/*` |
| Frontend service | `frontend/src/modules/academic/{api.ts,views.ts,viewModels.ts,courseViews.ts}` | yours — every function documents its contract path |

Fabricated values already removed from the legacy endpoints are listed in
`docs/MOCK_DATA_REMOVAL.md`; those fields now return `null` until you compute them.

## UI you own
See `../../integration/integration-map.md` → Pages (Team 1 rows): Student dashboard/progress/courses/quizzes/exams/documents,
Professor dashboard/courses/course detail/students/quizzes/attendance/TA management/reports,
all TA academic pages, Dean students/instructors/courses/departments/attendance/exams/reports.

## Do not
- implement login, users, roles, notifications, messaging (Team 3) or risk/prediction logic (Team 2);
- store names/emails (resolve through `IdentityProvider.get_user`);
- call Team 2/Team 3 synchronously from write paths (publish events instead).
