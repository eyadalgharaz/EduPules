# Database Standards (v1.0.0)

## 1. One database, three owners

* Final deployment: **one PostgreSQL database per university**.
* Each team owns one PostgreSQL schema: `academic` (Team 1), `ai` (Team 2), `platform` (Team 3).
  Alembic's `version_table` lives in `public.alembic_version`.
* **Every table has exactly one owner.** Only the owner creates, alters or writes it.
* Another team reads it **only** through the owner's published interface or the
  owner's published read-only **view** (`<schema>.v_*`).

## 2. Identifiers

| Rule | Detail |
|---|---|
| Primary keys | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` (pgcrypto) on every new table |
| Public identifiers | APIs expose UUIDs as strings (`"id": "1b9d…"`). Never expose sequential integers in new contracts |
| Natural keys | Human codes stay separate & unique: `student_number`, `course.code`, `department.code` |
| Legacy integer ids | Existing tables keep their `SERIAL id` during transition and gain `uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE`. Contracts expose `id = uuid`, plus `legacy_id` (int, deprecated, removed in v2) |
| Cross-team FKs | Reference the owner's UUID column: e.g. `academic.students.user_id UUID REFERENCES platform.users(id)` |

## 3. Time

* All timestamps are `TIMESTAMPTZ`, stored and transmitted in **UTC**, ISO-8601 with `Z` (`2026-11-29T05:31:00Z`).
* Calendar dates without time (birth date, exam date) use `DATE`.
* Every table: `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` (+ trigger).
* Soft delete where history matters: `deleted_at TIMESTAMPTZ NULL`.

## 4. Naming

| Object | Convention | Example |
|---|---|---|
| Tables | plural `snake_case` | `academic.course_sections` |
| Columns | `snake_case`, FK = `<entity>_id` | `semester_id` |
| Enums | prefer `TEXT` + `CHECK` constraint (easier migrations) | `CHECK (status IN ('active','dropped'))` |
| Indexes | `ix_<table>_<cols>` | `ix_enrollments_student_id` |
| Unique | `uq_<table>_<cols>` | `uq_students_student_number` |
| FKs | `fk_<table>_<col>` | `fk_enrollments_section_id` |
| Views for other teams | `v_<name>` | `academic.v_student_feature_source` |

## 5. Integrity

* Every FK has an index. `ON DELETE RESTRICT` by default; `CASCADE` only for pure child rows (e.g. grade components of a deleted draft assessment).
* Monetary/score values: `NUMERIC(p,s)`, never float. GPA: `NUMERIC(4,3)` (scale defined by regulation).
* Multi-tenant note: one DB per university, so **no** `tenant_id` columns. `institution_settings` is a singleton.
* No PII in AI tables beyond `student_id` (UUID). Names/emails are joined at read time by the API that is allowed to show them.

## 6. Cross-module reads

| Need | Allowed mechanism |
|---|---|
| Team 2 needs academic features | `AcademicReadService` (Python interface) or the read-only view `academic.v_student_feature_source` (granted `SELECT` to role `edupules_ai_reader`) |
| Team 1/2 need user display name | `IdentityProvider.get_user(id)` — never `SELECT` from `platform.users` |
| Team 3 needs entity labels for notifications | event payload carries the needed labels; or `academic.v_entity_labels` |

Writing to another team's table is a **blocking** review finding.

## 7. Migrations (Alembic)

* One Alembic history for the whole app. Baseline revision `0001_baseline` = the existing schema (`database/001_schema.sql` + `003_views.sql`).
* During parallel work each team uses its **own branch label**: `academic`, `ai`, `platform`
  (`alembic revision -m "..." --head=0001_baseline --branch-label=academic` for the first, then `--head=academic@head`).
* Each revision touches **only its owner's schema**. File header must state `Owner team:`.
* `depends_on` expresses cross-team FK prerequisites (e.g. an `academic` revision that adds `students.user_id → platform.users.id` depends on the `platform` revision creating `platform.users`).
* **Consolidation owner: the Integration Lead** (see `integration/final-integration-checklist.md` §3). Before release the three branches are merged with `alembic merge` into one head, tested on an empty DB *and* on a copy of the legacy DB. Blind merges of conflicting histories are forbidden.
* Data migrations (legacy int → UUID, legacy tables → new tables) are separate revisions with explicit reversible steps and a dry-run report.

## 8. Seeds & fixtures

* Production startup **never** seeds data and never runs `create_all`.
* Dev seeds live in `database/dev-seeds/` and require `SET edupules.allow_dev_seed = on`.
* Fixtures for automated tests live in `tests/fixtures/` and in each team's INPUT package; IDs in fixtures use the `00000000-0000-4000-8000-…` UUID range and names prefixed with `DEV ` so they are recognisable.

## 9. Legacy table → owner map

| Existing table | Owner | Target | Notes |
|---|---|---|---|
| users | Team 3 | `platform.users` | role enum → `platform.user_roles` |
| personal_access_tokens | Team 3 | drop | Laravel leftover, unused |
| students, professors, advisors, teaching_assistants | Team 1 (academic profile) | `academic.students`, `academic.staff_appointments` | identity fields move to `platform.users` |
| departments | Team 1 | `academic.departments` | + `academic.faculties` |
| courses, course_sections, enrollments | Team 1 | `academic.courses`, `academic.course_offerings`, `academic.course_sections`, `academic.enrollments` | `courses.semester` text → `academic.semesters` FK |
| attendances | Team 1 | `academic.attendance_sessions` + `academic.attendance_records` | |
| grade_records, enrollments.grade | Team 1 | `academic.grade_components`, `academic.grade_records` | GPA trigger replaced by calculation service |
| quizzes, questions, quiz_submissions | Team 1 | `academic.assessments`, `academic.assessment_items`, `academic.assessment_submissions` | |
| activity_logs | Team 2 (feature source) | `ai.engagement_events` | LMS activity is AI input, not academic record |
| risk_assessments | Team 2 | `ai.risk_assessments` | |
| intervention_plans, intervention_actions | Team 2 | `ai.intervention_plans`, `ai.intervention_actions` | |
| notifications | Team 3 | `platform.notifications` | |
| announcements | Team 3 | `platform.announcements` + `platform.announcement_targets` | |
| audit_logs | Team 3 | `platform.audit_logs` | |
