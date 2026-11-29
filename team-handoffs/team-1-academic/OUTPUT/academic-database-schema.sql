-- ============================================================================
-- EduPules — Team 1 (Academic Management) target schema  v1.0.0
-- Owner: team-1-academic · PostgreSQL 15+ · schema "academic"
-- One database per university (no institution_id columns needed); UUID keys;
-- TIMESTAMPTZ in UTC; legacy integer ids kept in legacy_id for migration.
-- user_id / created_by columns reference platform.users(id) (Team 3); the FKs
-- are added by the integration migration (bottom) so Team 1 can develop first.
-- Applied through Alembic branch "academic" — this file is the reviewed DDL.
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS academic;

CREATE OR REPLACE FUNCTION academic.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

-- ── Structure ───────────────────────────────────────────────────────────────
CREATE TABLE academic.faculties (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    dean_user_id UUID,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.departments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id   INTEGER UNIQUE,
    faculty_id  UUID NOT NULL REFERENCES academic.faculties(id) ON DELETE RESTRICT,
    code        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    head_user_id UUID,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.regulations (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code         TEXT NOT NULL UNIQUE,                 -- e.g. REG-2024-CH
    name         TEXT NOT NULL,
    version      TEXT NOT NULL,
    document     JSONB NOT NULL,                       -- validates against academic-regulations-template.json
    effective_from DATE NOT NULL,
    status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','retired')),
    created_by   UUID,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.programs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id  UUID NOT NULL REFERENCES academic.departments(id) ON DELETE RESTRICT,
    code           TEXT NOT NULL UNIQUE,
    name           TEXT NOT NULL,
    degree         TEXT NOT NULL CHECK (degree IN ('diploma','bachelor','master','doctorate')),
    regulation_id  UUID REFERENCES academic.regulations(id),
    required_credits NUMERIC(6,1),
    duration_years SMALLINT,
    status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','closed')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Calendar ────────────────────────────────────────────────────────────────
CREATE TABLE academic.academic_years (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code       TEXT NOT NULL UNIQUE,                   -- 2026-2027
    starts_on  DATE NOT NULL,
    ends_on    DATE NOT NULL,
    CHECK (ends_on > starts_on)
);

CREATE TABLE academic.semesters (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_year_id   UUID NOT NULL REFERENCES academic.academic_years(id),
    code               TEXT NOT NULL UNIQUE,           -- 2026-FALL
    term               TEXT NOT NULL CHECK (term IN ('fall','spring','summer','winter')),
    starts_on          DATE NOT NULL,
    ends_on            DATE NOT NULL,
    registration_opens TIMESTAMPTZ,
    registration_closes TIMESTAMPTZ,
    status             TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','registration','active','grading','closed')),
    CHECK (ends_on > starts_on)
);
CREATE UNIQUE INDEX uq_semesters_one_active ON academic.semesters(status) WHERE status = 'active';

-- ── People (academic profiles; identity lives in platform.users) ────────────
CREATE TABLE academic.students (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id       INTEGER UNIQUE,
    user_id         UUID NOT NULL UNIQUE,              -- platform.users.id
    student_number  TEXT NOT NULL UNIQUE,
    program_id      UUID REFERENCES academic.programs(id),
    regulation_id   UUID REFERENCES academic.regulations(id),  -- overrides program regulation
    level           SMALLINT CHECK (level BETWEEN 1 AND 8),
    admission_semester_id UUID REFERENCES academic.semesters(id),
    status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','probation','suspended','on_leave','graduated','withdrawn')),
    advisor_staff_id UUID,                             -- academic.staff.id (FK below)
    is_scholarship  BOOLEAN,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_students_program ON academic.students(program_id);
CREATE INDEX ix_students_advisor ON academic.students(advisor_staff_id);

CREATE TABLE academic.staff (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id      INTEGER UNIQUE,
    user_id        UUID NOT NULL UNIQUE,               -- platform.users.id
    staff_number   TEXT UNIQUE,
    department_id  UUID REFERENCES academic.departments(id),
    academic_rank  TEXT CHECK (academic_rank IN ('teaching_assistant','assistant_lecturer','lecturer','assistant_professor','associate_professor','professor','other')),
    is_advisor     BOOLEAN NOT NULL DEFAULT false,
    status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','on_leave','left')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE academic.students
    ADD CONSTRAINT fk_students_advisor FOREIGN KEY (advisor_staff_id) REFERENCES academic.staff(id) ON DELETE SET NULL;

-- ── Courses & sections ──────────────────────────────────────────────────────
CREATE TABLE academic.courses (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id      INTEGER UNIQUE,
    department_id  UUID NOT NULL REFERENCES academic.departments(id),
    code           TEXT NOT NULL UNIQUE,
    title          TEXT NOT NULL,
    credits        NUMERIC(4,1) NOT NULL CHECK (credits >= 0),
    level          SMALLINT,
    description    TEXT,
    status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.course_prerequisites (
    course_id        UUID NOT NULL REFERENCES academic.courses(id) ON DELETE CASCADE,
    prerequisite_id  UUID NOT NULL REFERENCES academic.courses(id) ON DELETE RESTRICT,
    min_letter       TEXT,                             -- NULL = any passing grade
    kind             TEXT NOT NULL DEFAULT 'pre' CHECK (kind IN ('pre','co')),
    PRIMARY KEY (course_id, prerequisite_id),
    CHECK (course_id <> prerequisite_id)
);

CREATE TABLE academic.program_courses (
    program_id  UUID NOT NULL REFERENCES academic.programs(id) ON DELETE CASCADE,
    course_id   UUID NOT NULL REFERENCES academic.courses(id) ON DELETE RESTRICT,
    category    TEXT NOT NULL CHECK (category IN ('core','elective','university','faculty','free')),
    recommended_level SMALLINT,
    PRIMARY KEY (program_id, course_id)
);

CREATE TABLE academic.sections (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id      UUID NOT NULL REFERENCES academic.courses(id),
    semester_id    UUID NOT NULL REFERENCES academic.semesters(id),
    code           TEXT NOT NULL,                      -- e.g. "01", "LAB-A"
    kind           TEXT NOT NULL DEFAULT 'lecture' CHECK (kind IN ('lecture','lab','tutorial')),
    capacity       INTEGER CHECK (capacity > 0),
    schedule       JSONB,                              -- [{day:'mon', start:'09:00', end:'10:30', room:'B-201'}]
    status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','cancelled')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (course_id, semester_id, code)
);

CREATE TABLE academic.section_instructors (
    section_id  UUID NOT NULL REFERENCES academic.sections(id) ON DELETE CASCADE,
    staff_id    UUID NOT NULL REFERENCES academic.staff(id) ON DELETE RESTRICT,
    role        TEXT NOT NULL CHECK (role IN ('instructor','teaching_assistant','coordinator')),
    PRIMARY KEY (section_id, staff_id, role)
);

CREATE TABLE academic.enrollments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id    INTEGER UNIQUE,
    student_id   UUID NOT NULL REFERENCES academic.students(id) ON DELETE RESTRICT,
    section_id   UUID NOT NULL REFERENCES academic.sections(id) ON DELETE RESTRICT,
    attempt_number SMALLINT NOT NULL DEFAULT 1,
    status       TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled','dropped','withdrawn','completed')),
    enrolled_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    dropped_at   TIMESTAMPTZ,
    UNIQUE (student_id, section_id)
);
CREATE INDEX ix_enrollments_section ON academic.enrollments(section_id);

-- ── Grades ──────────────────────────────────────────────────────────────────
CREATE TABLE academic.grade_components (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id  UUID NOT NULL REFERENCES academic.sections(id) ON DELETE CASCADE,
    key         TEXT NOT NULL,                         -- midterm, final, quiz1, lab …
    label       TEXT NOT NULL,
    weight      NUMERIC(5,2) NOT NULL CHECK (weight > 0 AND weight <= 100),
    max_score   NUMERIC(6,2) NOT NULL DEFAULT 100,
    UNIQUE (section_id, key)
);

CREATE TABLE academic.component_scores (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id  UUID NOT NULL REFERENCES academic.enrollments(id) ON DELETE CASCADE,
    component_id   UUID NOT NULL REFERENCES academic.grade_components(id) ON DELETE CASCADE,
    score          NUMERIC(6,2) CHECK (score >= 0),
    entered_by     UUID,                               -- platform.users.id
    entered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (enrollment_id, component_id)
);

CREATE TABLE academic.grade_records (               -- final course result (one per enrollment)
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id  UUID NOT NULL UNIQUE REFERENCES academic.enrollments(id) ON DELETE RESTRICT,
    total_score    NUMERIC(6,2),
    letter         TEXT,
    grade_points   NUMERIC(4,2),
    special_grade  TEXT,                               -- W, I, P …
    calculation_contract_version TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','published','amended')),
    published_at   TIMESTAMPTZ,
    published_by   UUID,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.grade_amendments (             -- audit trail of changes after publication
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_record_id UUID NOT NULL REFERENCES academic.grade_records(id) ON DELETE CASCADE,
    old_value       JSONB NOT NULL,
    new_value       JSONB NOT NULL,
    reason          TEXT NOT NULL,
    amended_by      UUID NOT NULL,
    amended_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.term_results (                 -- materialised per-term GPA (recomputed by the engine)
    student_id     UUID NOT NULL REFERENCES academic.students(id) ON DELETE CASCADE,
    semester_id    UUID NOT NULL REFERENCES academic.semesters(id),
    gpa            NUMERIC(4,2),
    cgpa           NUMERIC(4,2),
    credits_attempted NUMERIC(6,1) NOT NULL DEFAULT 0,
    credits_earned    NUMERIC(6,1) NOT NULL DEFAULT 0,
    standing       TEXT CHECK (standing IN ('good','warning','probation','dismissal')),
    calculated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    calculation_contract_version TEXT NOT NULL,
    PRIMARY KEY (student_id, semester_id)
);

-- ── Attendance ──────────────────────────────────────────────────────────────
CREATE TABLE academic.attendance_sessions (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id   UUID NOT NULL REFERENCES academic.sections(id) ON DELETE CASCADE,
    starts_at    TIMESTAMPTZ NOT NULL,
    ends_at      TIMESTAMPTZ,
    check_in     TEXT NOT NULL DEFAULT 'manual' CHECK (check_in IN ('manual','code','qr')),
    code_hash    TEXT,                                 -- hash of server-issued check-in code
    code_expires_at TIMESTAMPTZ,
    opened_by    UUID,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_att_sessions_section ON academic.attendance_sessions(section_id, starts_at);

CREATE TABLE academic.attendance_records (
    session_id    UUID NOT NULL REFERENCES academic.attendance_sessions(id) ON DELETE CASCADE,
    enrollment_id UUID NOT NULL REFERENCES academic.enrollments(id) ON DELETE CASCADE,
    status        TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
    recorded_by   UUID,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (session_id, enrollment_id)
);

-- ── Assessments (quizzes / assignments) & content ───────────────────────────
CREATE TABLE academic.assessments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id    INTEGER UNIQUE,
    section_id   UUID NOT NULL REFERENCES academic.sections(id) ON DELETE CASCADE,
    component_id UUID REFERENCES academic.grade_components(id) ON DELETE SET NULL,
    type         TEXT NOT NULL CHECK (type IN ('quiz','assignment','exam','project','practice')),
    title        TEXT NOT NULL,
    questions    JSONB,                                -- quiz definition
    max_score    NUMERIC(6,2) NOT NULL DEFAULT 100,
    opens_at     TIMESTAMPTZ,
    due_at       TIMESTAMPTZ,
    time_limit_minutes INTEGER,
    status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','closed')),
    created_by   UUID,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE academic.submissions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id  UUID NOT NULL REFERENCES academic.assessments(id) ON DELETE CASCADE,
    enrollment_id  UUID NOT NULL REFERENCES academic.enrollments(id) ON DELETE CASCADE,
    answers        JSONB,
    file_object_key TEXT,                              -- platform file storage key
    score          NUMERIC(6,2),
    submitted_at   TIMESTAMPTZ,
    graded_at      TIMESTAMPTZ,
    graded_by      UUID,
    is_late        BOOLEAN NOT NULL DEFAULT false,
    UNIQUE (assessment_id, enrollment_id)
);

CREATE TABLE academic.course_materials (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id    UUID NOT NULL REFERENCES academic.sections(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    type          TEXT NOT NULL CHECK (type IN ('slides','document','video','link','other')),
    week          SMALLINT,
    file_object_key TEXT,
    url           TEXT,
    uploaded_by   UUID,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Requests ────────────────────────────────────────────────────────────────
CREATE TABLE academic.document_requests (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id   UUID NOT NULL REFERENCES academic.students(id) ON DELETE CASCADE,
    category     TEXT NOT NULL CHECK (category IN ('document','administrative')),
    type         TEXT NOT NULL,                        -- transcript, enrollment_certificate, …
    details      JSONB,
    status       TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','in_review','approved','rejected','issued')),
    issued_file_object_key TEXT,
    handled_by   UUID,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── updated_at triggers ─────────────────────────────────────────────────────
DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['faculties','departments','regulations','programs','students','staff','courses','grade_records','document_requests'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON academic.%1$s FOR EACH ROW EXECUTE FUNCTION academic.touch_updated_at()', t);
  END LOOP;
END $$;

-- ============================================================================
-- INTEGRATION MIGRATION (run by the Integration Lead after platform schema exists)
-- ALTER TABLE academic.students ADD CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES platform.users(id);
-- ALTER TABLE academic.staff    ADD CONSTRAINT fk_staff_user    FOREIGN KEY (user_id) REFERENCES platform.users(id);
-- Events are written to platform.event_outbox (Team 3) in the same transaction.
-- ============================================================================
