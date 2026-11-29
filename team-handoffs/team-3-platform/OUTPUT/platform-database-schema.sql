-- ============================================================================
-- EduPules — Team 3 (Platform, Security & Communication) target schema  v1.0.0
-- Owner: team-3-platform · PostgreSQL 15+ · schema "platform"
-- Applied through Alembic branch "platform" (this file is the reviewed DDL the
-- migrations must produce). No data is inserted here except NOTHING: default
-- roles/permissions are created by the platform bootstrap command from
-- roles-permissions-contract.json, never by migrations with demo users.
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE SCHEMA IF NOT EXISTS platform;

CREATE OR REPLACE FUNCTION platform.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

-- ── Identity ────────────────────────────────────────────────────────────────
CREATE TABLE platform.users (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id        INTEGER UNIQUE,                       -- public.users.id during transition
    email            CITEXT NOT NULL,
    display_name     TEXT   NOT NULL,
    given_name       TEXT,
    family_name      TEXT,
    display_name_ar  TEXT,
    avatar_url       TEXT,
    locale           TEXT   NOT NULL DEFAULT 'en',
    status           TEXT   NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active','disabled','locked')),
    password_hash    TEXT,                                 -- argon2id/bcrypt; NULL until invitation accepted
    password_changed_at TIMESTAMPTZ,
    mfa_secret_enc   BYTEA,                                -- encrypted with KMS key; NULL = MFA off
    failed_login_count INTEGER NOT NULL DEFAULT 0,
    locked_until     TIMESTAMPTZ,
    last_login_at    TIMESTAMPTZ,
    external_ref     TEXT,                                 -- e.g. student number from import
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ,
    CONSTRAINT uq_users_email UNIQUE (email)
);
CREATE INDEX ix_users_status ON platform.users(status);
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON platform.users FOR EACH ROW EXECUTE FUNCTION platform.touch_updated_at();

CREATE TABLE platform.roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key         TEXT NOT NULL UNIQUE CHECK (key ~ '^[a-z][a-z0-9_]*$'),
    name        TEXT NOT NULL,
    description TEXT,
    is_system   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_roles_updated BEFORE UPDATE ON platform.roles FOR EACH ROW EXECUTE FUNCTION platform.touch_updated_at();

CREATE TABLE platform.permissions (
    key         TEXT PRIMARY KEY CHECK (key ~ '^(academic|ai|platform)\.[a-z_]+\.[a-z_]+$'),
    owner_team  TEXT NOT NULL CHECK (owner_team IN ('team-1-academic','team-2-ai','team-3-platform')),
    description TEXT NOT NULL,
    scope_rule  TEXT NOT NULL CHECK (scope_rule IN ('none','institution','faculty','department','section_teacher','advisee','self'))
);

CREATE TABLE platform.role_permissions (
    role_id        UUID NOT NULL REFERENCES platform.roles(id) ON DELETE CASCADE,
    permission_key TEXT NOT NULL REFERENCES platform.permissions(key) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_key)
);

CREATE TABLE platform.user_roles (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    role_id       UUID NOT NULL REFERENCES platform.roles(id) ON DELETE RESTRICT,
    -- organisational scope; ids are Team 1 entities referenced by UUID only (no FK across schemas
    -- to keep Team 3 deployable before Team 1 tables exist; validated by Team 1 event handler)
    scope_faculty_id    UUID,
    scope_department_id UUID,
    granted_by    UUID REFERENCES platform.users(id),
    granted_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at    TIMESTAMPTZ,
    CONSTRAINT uq_user_roles UNIQUE (user_id, role_id, scope_faculty_id, scope_department_id)
);
CREATE INDEX ix_user_roles_user_id ON platform.user_roles(user_id);

CREATE TABLE platform.user_sessions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    refresh_hash   TEXT NOT NULL,                          -- SHA-256 of current refresh token
    family_id      UUID NOT NULL,                          -- rotation family for reuse detection
    ip             INET,
    user_agent     TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at     TIMESTAMPTZ NOT NULL,
    revoked_at     TIMESTAMPTZ,
    revoked_reason TEXT
);
CREATE INDEX ix_user_sessions_user_id ON platform.user_sessions(user_id);
CREATE UNIQUE INDEX uq_user_sessions_refresh_hash ON platform.user_sessions(refresh_hash);

CREATE TABLE platform.password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    request_ip  INET
);
CREATE INDEX ix_password_reset_tokens_user_id ON platform.password_reset_tokens(user_id);

-- ── Institution configuration ───────────────────────────────────────────────
CREATE TABLE platform.institution_settings (
    id          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),   -- singleton
    document    JSONB NOT NULL DEFAULT '{}'::jsonb,            -- institution-settings-schema.json
    version     INTEGER NOT NULL DEFAULT 1,
    updated_by  UUID REFERENCES platform.users(id),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE platform.user_settings (
    user_id     UUID PRIMARY KEY REFERENCES platform.users(id) ON DELETE CASCADE,
    document    JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Notifications ───────────────────────────────────────────────────────────
CREATE TABLE platform.notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id    UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    category        TEXT NOT NULL,
    title           TEXT NOT NULL,
    message         TEXT NOT NULL,
    priority        TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
    link            TEXT,
    source_event_id UUID,
    created_by      UUID REFERENCES platform.users(id),
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_notifications_recipient_unread ON platform.notifications(recipient_id) WHERE read_at IS NULL;
CREATE INDEX ix_notifications_created_at ON platform.notifications(created_at DESC);

CREATE TABLE platform.notification_deliveries (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id  UUID NOT NULL REFERENCES platform.notifications(id) ON DELETE CASCADE,
    channel          TEXT NOT NULL CHECK (channel IN ('in_app','email','sms')),
    status           TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','suppressed')),
    attempts         INTEGER NOT NULL DEFAULT 0,
    last_error       TEXT,
    sent_at          TIMESTAMPTZ
);
CREATE INDEX ix_notification_deliveries_notification_id ON platform.notification_deliveries(notification_id);

CREATE TABLE platform.notification_preferences (
    user_id     UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    category    TEXT NOT NULL,
    channel     TEXT NOT NULL CHECK (channel IN ('in_app','email','sms')),
    enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (user_id, category, channel)
);

-- ── Announcements & messaging ───────────────────────────────────────────────
CREATE TABLE platform.announcements (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id   UUID NOT NULL REFERENCES platform.users(id),
    title       TEXT NOT NULL,
    body        TEXT NOT NULL,
    priority    TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
    status      TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
    pinned      BOOLEAN NOT NULL DEFAULT FALSE,
    publish_at  TIMESTAMPTZ,
    expires_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_announcements_status_publish_at ON platform.announcements(status, publish_at DESC);

CREATE TABLE platform.announcement_targets (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    announcement_id  UUID NOT NULL REFERENCES platform.announcements(id) ON DELETE CASCADE,
    target_type      TEXT NOT NULL CHECK (target_type IN ('all','role','faculty','department','course','section','user')),
    target_value     TEXT,          -- role key or UUID of the Team 1 entity / user
    CONSTRAINT uq_announcement_targets UNIQUE (announcement_id, target_type, target_value)
);
CREATE INDEX ix_announcement_targets_announcement_id ON platform.announcement_targets(announcement_id);

CREATE TABLE platform.announcement_reads (
    announcement_id UUID NOT NULL REFERENCES platform.announcements(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    read_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (announcement_id, user_id)
);

CREATE TABLE platform.message_threads (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject     TEXT,
    context     JSONB,               -- e.g. {"course_id": "..."}
    created_by  UUID NOT NULL REFERENCES platform.users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE platform.message_participants (
    thread_id    UUID NOT NULL REFERENCES platform.message_threads(id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    last_read_at TIMESTAMPTZ,
    PRIMARY KEY (thread_id, user_id)
);
CREATE TABLE platform.messages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id   UUID NOT NULL REFERENCES platform.message_threads(id) ON DELETE CASCADE,
    sender_id   UUID NOT NULL REFERENCES platform.users(id),
    body        TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_messages_thread_id_created_at ON platform.messages(thread_id, created_at);

-- ── Audit ───────────────────────────────────────────────────────────────────
CREATE TABLE platform.audit_logs (
    id           BIGSERIAL PRIMARY KEY,         -- append-only, high volume (UUID not needed)
    occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_id     UUID,                          -- NULL = system
    action       TEXT NOT NULL,                 -- e.g. platform.user.role_granted, academic.grade.published
    module       TEXT NOT NULL CHECK (module IN ('academic','ai','platform')),
    entity_type  TEXT NOT NULL,
    entity_id    TEXT,
    before       JSONB,
    after        JSONB,
    ip           INET,
    user_agent   TEXT,
    request_id   TEXT
);
CREATE INDEX ix_audit_logs_occurred_at ON platform.audit_logs(occurred_at DESC);
CREATE INDEX ix_audit_logs_entity ON platform.audit_logs(entity_type, entity_id);
CREATE INDEX ix_audit_logs_actor_id ON platform.audit_logs(actor_id);
-- audit rows are immutable for the application role
REVOKE UPDATE, DELETE ON platform.audit_logs FROM PUBLIC;

CREATE TABLE platform.user_activity_logs (
    id           BIGSERIAL PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES platform.users(id) ON DELETE CASCADE,
    activity     TEXT NOT NULL CHECK (activity IN ('login','logout','login_failed','password_changed','mfa_enabled','session_revoked')),
    ip           INET,
    user_agent   TEXT,
    occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_user_activity_logs_user_id ON platform.user_activity_logs(user_id, occurred_at DESC);

-- ── Jobs & events (shared infrastructure owned by Team 3) ───────────────────
CREATE TABLE platform.import_jobs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type          TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
    dry_run       BOOLEAN NOT NULL DEFAULT FALSE,
    file_key      TEXT NOT NULL,                -- object storage key
    owner_module  TEXT NOT NULL CHECK (owner_module IN ('academic','ai','platform')),
    total_rows    INTEGER,
    ok_rows       INTEGER,
    error_rows    INTEGER,
    errors        JSONB,
    created_by    UUID NOT NULL REFERENCES platform.users(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at   TIMESTAMPTZ
);
CREATE TABLE platform.export_jobs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type          TEXT NOT NULL,
    format        TEXT NOT NULL CHECK (format IN ('pdf','xlsx','csv','zip')),
    params        JSONB,
    status        TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
    result_key    TEXT,
    expires_at    TIMESTAMPTZ,
    created_by    UUID NOT NULL REFERENCES platform.users(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at   TIMESTAMPTZ
);
CREATE INDEX ix_export_jobs_created_by ON platform.export_jobs(created_by, created_at DESC);

CREATE TABLE platform.event_outbox (
    event_id      UUID PRIMARY KEY,
    event_type    TEXT NOT NULL,
    event_version INTEGER NOT NULL,
    producer      TEXT NOT NULL,
    subject_type  TEXT NOT NULL,
    subject_id    UUID NOT NULL,
    envelope      JSONB NOT NULL,
    occurred_at   TIMESTAMPTZ NOT NULL,
    status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','dispatched','dead')),
    attempts      INTEGER NOT NULL DEFAULT 0,
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_error    TEXT
);
CREATE INDEX ix_event_outbox_pending ON platform.event_outbox(next_attempt_at) WHERE status = 'pending';

CREATE TABLE platform.event_consumption (
    consumer     TEXT NOT NULL,                 -- e.g. platform.notifications.risk_alert
    event_id     UUID NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (consumer, event_id)
);
