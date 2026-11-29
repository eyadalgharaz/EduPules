# Academic module — integration guide (Team 1 → everyone)

## What Team 1 provides

| Consumer | What | Contract | Transport |
|---|---|---|---|
| Frontend | academic pages' data | academic-api-contract.yaml (`/api/v1/...`) | HTTP |
| Team 2 | academic facts per student | team-2-ai/OUTPUT/academic-feature-input-schema.json | `AcademicReadService` in-process **or** `GET /academic/feature-sources/*` |
| Team 2 | GPA projection for what-if | academic-calculation-contract.json | `AcademicReadService.project_gpa` or `POST /academic/calculations/gpa-projection` (Team 2 may also call the vendored pure functions with a regulation fetched from Team 1) |
| Team 2, Team 3 | academic events | academic-entities.json `x-events` + shared/event-standards.md | `platform.event_outbox` |
| Team 2 | object scope (who may see which student) | `AcademicScopeResolver` | in-process |

## What Team 1 consumes

| From | What | How (day one → production) |
|---|---|---|
| Team 3 | caller identity & permissions | `INPUT/auth-provider` (`AUTH_PROVIDER=dev`) → `AUTH_PROVIDER=platform` |
| Team 3 | user display data | `IdentityProvider.get_user()` — never join `platform.users` |
| Team 3 | publish events | `EventPublisher.publish()` (in the same DB transaction) |
| Team 3 | file storage | object keys only (`file_object_key`) |

## Mounting the module (modular monolith)

```python
from edupules_auth.fastapi import get_principal          # Team 3 contract package
from edupules_academic.router import build_router
app.include_router(build_router(get_principal), prefix="/api/v1")
```

Legacy endpoints (`/analytics/*`, `/students/`, `/courses/`, `/ai/quizzes/`) stay
mounted until the frontend service layer (`frontend/src/modules/academic/api.ts`)
is switched path by path; each switch is one line in that file.

## Publishing events

| Event | When | `data` (schema: academic-entities.json `x-events`) |
|---|---|---|
| `academic.grade.published` | a component or final grade is published for a student | student_id, section_id, course_code, semester_code, component_id (null = final), is_final — **no scores in events** |
| `academic.attendance.threshold_crossed` | `attendance_status` moves to warning / second_warning / deprived | student_id, section_id, course_code, absence_pct, status, student_label |
| `academic.enrollment.changed` | registered / dropped / withdrawn / completed | student_id, section_id, change |

Write the envelope to the outbox inside the same transaction as the change.
Never call Team 2 or Team 3 synchronously from a write path.

## Errors

Standard envelope (`shared/api-standards.md`). Team 1 codes: `academic.not_found`,
`academic.validation_failed`, `academic.enrollment.prerequisite_not_met`,
`academic.enrollment.section_full`, `academic.enrollment.credit_limit_exceeded`,
`academic.enrollment.registration_closed`, `academic.grades.already_published`,
`academic.regulation.invalid`, `academic.not_implemented` (501).

## Switching consumers from fixtures to Team 1

* Team 2: set `ACADEMIC_PROVIDER=team1-http` (+ `ACADEMIC_API_BASE_URL`, service token)
  or `team1-inprocess` once both modules run in the monolith. No code change.
* Frontend: services already call `/api/v1` paths; planned paths show the
  "not available yet" state until implemented.
