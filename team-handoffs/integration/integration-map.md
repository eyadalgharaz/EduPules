# Integration map — who owns what (v1.0.0)

One FastAPI application (modular monolith), one PostgreSQL database per
university with three schemas, one React SPA. Ownership below is the rule for
code review (`.github/CODEOWNERS`) and for "who fixes it".

## Database schemas

| Schema | Owner | Alembic branch | DDL of record |
|---|---|---|---|
| `academic` | Team 1 | `academic` | `team-1-academic/OUTPUT/academic-database-schema.sql` |
| `ai` | Team 2 | `ai` | `team-2-ai/OUTPUT/ai-database-schema.sql` |
| `platform` | Team 3 | `platform` | `team-3-platform/OUTPUT/platform-database-schema.sql` |
| `public` (legacy) | Integration Lead | baseline `0001` | `database/001_schema.sql` (+ `003_views.sql`) — frozen, migrated out table by table |

Cross-schema rules: no cross-schema JOINs in application code; cross-schema FKs only
`→ platform.users(id)` and `→ academic.students(id)`, added by the integration
migration (`final-integration-checklist.md` §2).

## API prefixes (`/api/v1`)

| Prefix | Owner | Contract |
|---|---|---|
| `/students`, `/courses`, `/sections`, `/enrollments`, `/attendance`, `/assessments`, `/materials`, `/document-requests`, `/departments`, `/faculties`, `/programs`, `/academic-years`, `/semesters`, `/academic/*`, `/grades*`, `/me/{courses,schedule,exams,assessments,gpa-history,degree-progress,students,advisees,teaching-*,academic-profile,course-*,practice-questions}` | Team 1 | academic-api-contract.yaml |
| `/ai/*`, `/interventions/*` | Team 2 | ai-api-contract.yaml |
| `/auth/*`, `/users/*`, `/roles`, `/permissions`, `/settings`, `/notifications/*`, `/announcements/*`, `/messages/*`, `/audit-logs`, `/files/*`, `/imports`, `/exports`, `/export-jobs` | Team 3 | auth-api-contract.yaml |
| `/health` | Integration Lead | — |
| Legacy `/analytics/*` | split: academic aggregates → Team 1, risk/forecast → Team 2 (see `x-legacy-path` in the contracts) | retired endpoint by endpoint |
| Legacy `/admin-panel/*` (generic table CRUD, used by AdminDataPanel) | Team 3 — **must not ship to production as is** (see TEAM_INTEGRATION_GUIDE §13) | — |
| `/finance/*` | **Unassigned** — decision required | `frontend/src/modules/unassigned/finance.ts` |

## Frontend

| Folder | Owner |
|---|---|
| `frontend/src/modules/academic/` | Team 1 |
| `frontend/src/modules/ai/` | Team 2 |
| `frontend/src/modules/platform/`, `src/context/AuthContext.tsx`, `src/components/layout/`, `src/pages/AuthPage.tsx` | Team 3 |
| `frontend/src/lib/{api.ts,useResource.ts,contractOwners.ts,contractAction.ts}`, `src/components/ui/` | Integration Lead (shared; changes need one reviewer from each team) |
| `frontend/src/modules/unassigned/` | Unassigned (finance) |
| `tests/fixtures/frontend/**` | Each team for its own fixtures; never imported by `src/` |

### Pages

| Route | Page | Shell owner | Data from |
|---|---|---|---|
| `/auth` | AuthPage | Team 3 | auth |
| `/student` | StudentDashboard | Team 1 | academic + ai widgets |
| `/student/progress` | StudentProgress | Team 1 | academic + ai |
| `/student/courses`, `/student/quizzes`, `/student/exams`, `/student/documents` | StudentCourses, StudentQuizzes, StudentExams, StudentDocuments | Team 1 | academic |
| `/student/simulation`, `/simulation` | StudentSimulation (SimulationPage re-exports it) | Team 2 | ai (GPA via Team 1 calculation contract) |
| `/student/career-roadmap` | StudentCareerRoadmap | Team 2 | ai |
| `/student/inbox`, `/student/announcements` | StudentInbox, StudentAnnouncements | Team 3 | platform |
| `/student/financial`, `/student/payment-methods` | StudentFinancial, StudentPaymentMethods | **Unassigned** | finance (not implemented; card entry removed) |
| `/professor` | ProfessorDashboard | Team 1 | academic + ai |
| `/professor/courses` | MyCourses → CourseDetail | Team 1 | academic |
| `/professor/students` | ProfessorStudents | Team 1 | academic + ai risk column |
| `/professor/risk` | RiskHeatmap | Team 2 | ai + academic roster |
| `/professor/quizzes`, `/quiz/builder` | ProfessorQuizzes, QuizBuilder, QuizBuilderModal | Team 1 | academic (assessments) |
| `/professor/attendance` | ProfessorAttendance | Team 1 | academic |
| `/professor/ta-management` | TAManagement | Team 1 | academic |
| `/professor/reports` | ProfessorReports | Team 1 | academic + platform branding/exports |
| `/professor/communication` | ProfessorCommunication | Team 3 | platform |
| `/professor/settings` | ProfessorSettings | Team 3 | platform |
| `/ta`, `/ta/sections`, `/ta/attendance`, `/ta/grading`, `/ta/materials`, `/ta/schedule`, `/ta/tracking`, `/ta/reports` | TA pages | Team 1 | academic (+ platform for messages/exports) |
| `/ta/communication` | TACommunication | Team 3 | platform |
| `/ta/my-students`, `/ta/interventions`, `/ta/progress` | AdvisorStudents, AdvisorInterventions, AdvisorProgress | Team 2 | ai |
| `/admin/cmd` | DeanDashboard | Team 2 | academic aggregates + ai analytics |
| `/admin/cmd/students`, `/instructors`, `/courses`, `/departments`, `/attendance`, `/exams`, `/reports` | DeanStudents, DeanInstructors, DeanCourses, DeanDepartments, DeanAttendance, DeanExams, DeanReports | Team 1 | academic (+ ai risk column on students) |
| `/admin/cmd/analytics`, `/alerts`, `/interventions` | DeanAnalytics, DeanAlerts, DeanInterventions | Team 2 | ai |
| `/admin/cmd/admin-staff` | DeanAdminStaff | Team 3 | platform users |
| `/admin/cmd/dsettings` | DeanSettings | Team 3 | platform settings |
| `/admin/data-panel` | AdminDataPanel | Team 3 | legacy generic CRUD — see guide §13 |
| `/admin-legacy` | AdminDashboard, AdminAnalytics, AdminStudents, AdminRiskMonitor, AdminQuizzes, AdminSettings | split as Dean equivalents; candidates for removal once Dean pages cover them | |
| (global) | DashboardLayout, AIAssistant | Team 3 / Team 2 | platform notifications / ai assistant |

Composite pages: the shell owner owns layout and loading/error states; each widget
calls its own team's service (`modules/<team>/…`) and renders that team's
`ResourceState` so one team's outage never blanks the page.
