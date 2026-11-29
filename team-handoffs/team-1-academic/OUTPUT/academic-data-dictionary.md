# Academic data dictionary — schema `academic` (Team 1) · v1.0.0

Conventions (shared/database-standards.md): UUID `id` (`gen_random_uuid()`),
`TIMESTAMPTZ` in UTC, snake_case, `legacy_id` = integer id of the legacy
`public` table (migration only, removed in 2.0), `*_user_id` / `created_by`
= `platform.users.id` (Team 3; FK added by the integration migration).
DDL of record: `academic-database-schema.sql`. ORM: `academic-models/models.py`.

| Table | Purpose | Key columns | Legacy source (`database/001_schema.sql`) |
|---|---|---|---|
| faculties | Top of the structure | code (unique), dean_user_id | — (new) |
| departments | Department inside a faculty | faculty_id, code, head_user_id | `departments` |
| regulations | Versioned bylaw document (grading scale, GPA, credits, attendance, progression) | document JSONB (academic-regulations-template.json), status draft/active/retired | — (rules were hard-coded / in the `update_student_gpa` trigger) |
| programs | Degree program | department_id, degree, regulation_id, required_credits | — (new) |
| program_courses | Study plan | category core/elective/…, recommended_level | — |
| academic_years / semesters | Calendar | semesters.code `YYYY-TERM`, status planned→registration→active→grading→closed (one active) | free-text `courses.semester` |
| students | Academic profile of a student user | user_id (unique), student_number, program_id, level 1–8, status, advisor_staff_id | `students` (GPA column dropped → computed) |
| staff | Academic profile of professor / TA / advisor | user_id, department_id, academic_rank, is_advisor | `professors`, `advisors`, `teaching_assistants` |
| courses | Catalogue course | code (unique), credits, department_id | `courses` |
| course_prerequisites | Pre/co-requisites | min_letter (NULL = any pass) | — |
| sections | Course offering in a semester | (course, semester, code) unique, capacity, schedule JSONB | `course_sections` |
| section_instructors | Who teaches a section | role instructor/teaching_assistant/coordinator | `courses.professor_id`, `teaching_assistants` |
| enrollments | Student in a section | attempt_number, status enrolled/dropped/withdrawn/completed | `enrollments` |
| grade_components | Weighted parts of a section grade | key, weight (sum = 100 validated on publish) | — (hard-coded quiz1/quiz2/midterm/final in UI) |
| component_scores | Score per component | score, entered_by | `grade_records` (component columns) |
| grade_records | Final course result | total_score, letter, grade_points, status draft→submitted→published→amended, calculation_contract_version | `enrollments.grade`, `grade_records` |
| grade_amendments | Audit of post-publication changes | old_value, new_value, reason (required) | — |
| term_results | Materialised term GPA / CGPA / standing | recomputed by `edupules_academic.calculation` only | `students.gpa` + trigger |
| attendance_sessions | A class meeting | check_in manual/code/qr, code_hash (never the plain code), code_expires_at | `attendances` (date-based rows) |
| attendance_records | Status per enrollment per session | status present/absent/late/excused | `attendances` |
| assessments | Quiz / assignment / exam | type, questions JSONB, component_id link, status | `quizzes`, `questions` |
| submissions | Student attempt | answers JSONB, score, is_late | `quiz_submissions` |
| course_materials | Files/links per section | file_object_key (Team 3 storage) | — |
| document_requests | Transcript / certificate / administrative requests | category, type, status | — |

## Derived values — never stored by other teams

| Value | Computed by | Exposed via |
|---|---|---|
| letter, grade points | `calculation.letter_for` | grade_records, `/students/{id}/grades` |
| term GPA, CGPA, credits | `calculation.calculate_gpa` | term_results, `/students/{id}/gpa` |
| standing | `calculation.academic_standing` | term_results, feature source |
| attendance warning / deprivation | `calculation.attendance_status` | `/attendance`, event `academic.attendance.threshold_crossed` |
| GPA projection | `calculation.project_gpa` | `/academic/calculations/gpa-projection` (Team 2 what-if) |

## Privacy classes

| Class | Columns | Rule |
|---|---|---|
| Education record (FERPA-like) | all grade, attendance, standing columns | access only via permission + scope (roles-permissions-contract.json) |
| Identity | none here — name/email live in `platform.users` | resolve via user-identity contract at read time |
