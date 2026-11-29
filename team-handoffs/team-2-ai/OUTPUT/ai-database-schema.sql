-- ============================================================================
-- EduPules — Team 2 (AI & Academic Intelligence) target schema  v1.0.0
-- Owner: team-2-ai · PostgreSQL 15+ · schema "ai"
-- Team 2 stores ONLY derived data (features, predictions, alerts, plans).
-- Academic facts stay in schema "academic" (Team 1). student_id columns hold
-- academic.students.id UUIDs; the FK is added by the integration migration
-- once academic.students exists (see bottom), so Team 2 can develop first.
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS ai;

CREATE OR REPLACE FUNCTION ai.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

-- ── Models ──────────────────────────────────────────────────────────────────
CREATE TABLE ai.model_versions (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version              TEXT NOT NULL UNIQUE,              -- e.g. risk-gbm-2026.11.0
    task                 TEXT NOT NULL CHECK (task IN ('risk','dropout','course_failure','gpa_forecast')),
    algorithm            TEXT NOT NULL,
    feature_set_version  TEXT NOT NULL,
    artifact_uri         TEXT,                              -- object storage path of the serialized model
    artifact_sha256      TEXT,
    training_window_from DATE,
    training_window_to   DATE,
    hyperparameters      JSONB,
    status               TEXT NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate','active','retired')),
    created_by           UUID,                              -- platform.users.id
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    promoted_at          TIMESTAMPTZ,
    retired_at           TIMESTAMPTZ
);
-- at most one active model per task
CREATE UNIQUE INDEX uq_model_versions_active_task ON ai.model_versions(task) WHERE status = 'active';

CREATE TABLE ai.model_metrics (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_version_id UUID NOT NULL REFERENCES ai.model_versions(id) ON DELETE CASCADE,
    dataset          TEXT NOT NULL CHECK (dataset IN ('train','validation','test','backtest','production')),
    metric           TEXT NOT NULL,                         -- auc_roc, pr_auc, brier, ece, recall_at_k, …
    value            NUMERIC(10,6) NOT NULL,
    segment          TEXT,                                  -- e.g. 'program=CS', 'gender=*' for fairness slices
    computed_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_model_metrics UNIQUE (model_version_id, dataset, metric, segment)
);

CREATE TABLE ai.model_config (
    key         TEXT PRIMARY KEY,                           -- e.g. risk.thresholds, alerts.rules
    value       JSONB NOT NULL,
    updated_by  UUID,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Features ────────────────────────────────────────────────────────────────
CREATE TABLE ai.student_features (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id          UUID NOT NULL,
    feature_set_version TEXT NOT NULL,
    as_of               TIMESTAMPTZ NOT NULL,               -- AcademicFeatureSource.as_of
    features            JSONB NOT NULL,                     -- {name: value}
    source_hash         TEXT NOT NULL,                      -- sha256 of the source document (dedupe)
    computed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_student_features UNIQUE (student_id, feature_set_version, as_of)
);
CREATE INDEX ix_student_features_student_id ON ai.student_features(student_id, as_of DESC);

CREATE TABLE ai.engagement_events (                          -- LMS activity (legacy activity_logs)
    id           BIGSERIAL PRIMARY KEY,
    student_id   UUID NOT NULL,
    action       TEXT NOT NULL,
    duration_minutes INTEGER,
    metadata     JSONB,
    occurred_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_engagement_events_student_id ON ai.engagement_events(student_id, occurred_at DESC);

-- ── Predictions ─────────────────────────────────────────────────────────────
CREATE TABLE ai.risk_assessments (                          -- latest per student (current view)
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id           UUID NOT NULL UNIQUE,
    prediction_id        UUID NOT NULL,                     -- ai.prediction_history.id
    risk_level           TEXT NOT NULL CHECK (risk_level IN ('Normal','Low','High','Critical')),
    risk_score           NUMERIC(6,5) NOT NULL CHECK (risk_score BETWEEN 0 AND 1),
    previous_risk_level  TEXT CHECK (previous_risk_level IN ('Normal','Low','High','Critical')),
    trend                TEXT CHECK (trend IN ('improving','stable','declining','sudden_drop')),
    model_version_id     UUID NOT NULL REFERENCES ai.model_versions(id),
    assessed_at          TIMESTAMPTZ NOT NULL,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_risk_assessments_level ON ai.risk_assessments(risk_level);
CREATE TRIGGER trg_risk_assessments_updated BEFORE UPDATE ON ai.risk_assessments FOR EACH ROW EXECUTE FUNCTION ai.touch_updated_at();

CREATE TABLE ai.prediction_history (                        -- immutable log of every prediction
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id         UUID NOT NULL,
    model_version_id   UUID NOT NULL REFERENCES ai.model_versions(id),
    student_features_id UUID REFERENCES ai.student_features(id),
    task               TEXT NOT NULL,
    risk_level         TEXT CHECK (risk_level IN ('Normal','Low','High','Critical')),
    score              NUMERIC(6,5) NOT NULL,
    outcomes           JSONB,                               -- dropout/graduation_delay/course_failure probabilities
    explanation_method TEXT NOT NULL CHECK (explanation_method IN ('shap_tree','shap_kernel','linear_exact','rule_based')),
    data_as_of         TIMESTAMPTZ NOT NULL,
    predicted_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    run_id             UUID                                 -- batch scoring run
);
CREATE INDEX ix_prediction_history_student_id ON ai.prediction_history(student_id, predicted_at DESC);

CREATE TABLE ai.risk_factors (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prediction_id  UUID NOT NULL REFERENCES ai.prediction_history(id) ON DELETE CASCADE,
    feature        TEXT NOT NULL,
    value_text     TEXT,
    value_num      NUMERIC,
    contribution   NUMERIC(10,6) NOT NULL,
    direction      TEXT NOT NULL CHECK (direction IN ('increases_risk','decreases_risk')),
    rank           SMALLINT NOT NULL
);
CREATE INDEX ix_risk_factors_prediction_id ON ai.risk_factors(prediction_id);

CREATE TABLE ai.performance_insights (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope_type    TEXT NOT NULL CHECK (scope_type IN ('student','section','course','department','institution')),
    scope_id      UUID,
    insight_type  TEXT NOT NULL,                            -- forecast, recommendation, anomaly, …
    title         TEXT NOT NULL,
    detail        TEXT NOT NULL,
    severity      TEXT NOT NULL CHECK (severity IN ('info','warning','critical','success')),
    confidence    NUMERIC(4,3),
    payload       JSONB,
    model_version_id UUID REFERENCES ai.model_versions(id),
    generated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at    TIMESTAMPTZ
);
CREATE INDEX ix_performance_insights_scope ON ai.performance_insights(scope_type, scope_id, generated_at DESC);

CREATE TABLE ai.recommendations (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prediction_id  UUID REFERENCES ai.prediction_history(id) ON DELETE CASCADE,
    student_id     UUID NOT NULL,
    code           TEXT NOT NULL,
    text           TEXT NOT NULL,
    priority       TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
    status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','accepted','dismissed','converted')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_recommendations_student_id ON ai.recommendations(student_id);

-- ── Alerts ──────────────────────────────────────────────────────────────────
CREATE TABLE ai.early_warning_alerts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL,
    alert_type      TEXT NOT NULL CHECK (alert_type IN ('risk_level_increase','sudden_drop','attendance_threshold','low_engagement','failing_course')),
    severity        TEXT NOT NULL CHECK (severity IN ('info','warning','critical')),
    title           TEXT NOT NULL,
    summary         TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    prediction_id   UUID REFERENCES ai.prediction_history(id),
    status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved','dismissed')),
    acknowledged_by UUID,
    acknowledged_at TIMESTAMPTZ,
    event_id        UUID,                                  -- outbox event that announced it
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- one open alert of a type per student (re-raise updates instead of duplicating)
CREATE UNIQUE INDEX uq_early_warning_alerts_open ON ai.early_warning_alerts(student_id, alert_type) WHERE status = 'open';
CREATE INDEX ix_early_warning_alerts_status ON ai.early_warning_alerts(status, severity);

-- ── Interventions ───────────────────────────────────────────────────────────
CREATE TABLE ai.intervention_types (
    id      TEXT PRIMARY KEY,                               -- academic_counseling, tutoring_referral, …
    label   TEXT NOT NULL,
    active  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE ai.intervention_plans (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id        INTEGER UNIQUE,
    student_id       UUID NOT NULL,
    type_id          TEXT REFERENCES ai.intervention_types(id),
    title            TEXT NOT NULL,
    description      TEXT,
    status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','completed','cancelled')),
    priority         TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
    assigned_to      UUID,                                  -- platform.users.id (advisor)
    created_by       UUID,
    source_alert_id  UUID REFERENCES ai.early_warning_alerts(id),
    deadline         DATE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at     TIMESTAMPTZ,
    deleted_at       TIMESTAMPTZ
);
CREATE INDEX ix_intervention_plans_student_id ON ai.intervention_plans(student_id);
CREATE INDEX ix_intervention_plans_assigned_to ON ai.intervention_plans(assigned_to, status);
CREATE TRIGGER trg_intervention_plans_updated BEFORE UPDATE ON ai.intervention_plans FOR EACH ROW EXECUTE FUNCTION ai.touch_updated_at();

CREATE TABLE ai.intervention_actions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id       UUID NOT NULL REFERENCES ai.intervention_plans(id) ON DELETE CASCADE,
    type          TEXT NOT NULL,
    description   TEXT,
    due_date      DATE,
    completed     BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at  TIMESTAMPTZ,
    performed_by  UUID,
    order_index   SMALLINT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_intervention_actions_plan_id ON ai.intervention_actions(plan_id);

CREATE TABLE ai.intervention_outcomes (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id           UUID NOT NULL REFERENCES ai.intervention_plans(id) ON DELETE CASCADE,
    outcome           TEXT NOT NULL CHECK (outcome IN ('improved','no_change','worsened','withdrawn')),
    risk_before       NUMERIC(6,5),
    risk_after        NUMERIC(6,5),
    cgpa_before       NUMERIC(4,3),
    cgpa_after        NUMERIC(4,3),
    attendance_before NUMERIC(5,2),
    attendance_after  NUMERIC(5,2),
    measured_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    notes             TEXT
);
CREATE INDEX ix_intervention_outcomes_plan_id ON ai.intervention_outcomes(plan_id);

-- ── Simulations (audit of what-if requests; no academic data stored) ────────
CREATE TABLE ai.simulation_runs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id    UUID NOT NULL,
    requested_by  UUID NOT NULL,
    scenario      JSONB NOT NULL,
    result        JSONB NOT NULL,
    model_version_id UUID REFERENCES ai.model_versions(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_simulation_runs_student_id ON ai.simulation_runs(student_id, created_at DESC);

-- ── Integration migration (applied by Integration Lead after academic.students exists) ─
-- ALTER TABLE ai.risk_assessments      ADD CONSTRAINT fk_risk_assessments_student_id      FOREIGN KEY (student_id) REFERENCES academic.students(id);
-- ALTER TABLE ai.prediction_history    ADD CONSTRAINT fk_prediction_history_student_id    FOREIGN KEY (student_id) REFERENCES academic.students(id);
-- ALTER TABLE ai.student_features      ADD CONSTRAINT fk_student_features_student_id      FOREIGN KEY (student_id) REFERENCES academic.students(id);
-- ALTER TABLE ai.early_warning_alerts  ADD CONSTRAINT fk_early_warning_alerts_student_id  FOREIGN KEY (student_id) REFERENCES academic.students(id);
-- ALTER TABLE ai.intervention_plans    ADD CONSTRAINT fk_intervention_plans_student_id    FOREIGN KEY (student_id) REFERENCES academic.students(id);
-- ALTER TABLE ai.intervention_plans    ADD CONSTRAINT fk_intervention_plans_assigned_to   FOREIGN KEY (assigned_to) REFERENCES platform.users(id);
