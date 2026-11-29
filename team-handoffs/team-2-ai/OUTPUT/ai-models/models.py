"""
SQLAlchemy 2.0 ORM models for the Team 2 "ai" schema (Alembic branch "ai").
DDL of record: ai-database-schema.sql. Team 2 stores ONLY derived data;
student_id columns are academic.students.id UUIDs (FK added by the
integration migration), user columns are platform.users.id.
"""
from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import BigInteger, Boolean, Date, DateTime, ForeignKey, Integer, Numeric, SmallInteger, Text, func, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

SCHEMA = "ai"


class AIBase(DeclarativeBase):
    """Separate metadata per module → Alembic branch 'ai'."""


def _pk() -> Mapped[uuid.UUID]:
    return mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))


def _ts() -> Mapped[datetime]:
    return mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


def _uuid(nullable: bool = True) -> Mapped:
    return mapped_column(UUID(as_uuid=True), nullable=nullable)


def _fk(target: str, ondelete: Optional[str] = None, nullable: bool = True) -> Mapped:
    return mapped_column(ForeignKey(f"{SCHEMA}.{target}", ondelete=ondelete), nullable=nullable)


class ModelVersion(AIBase):
    __tablename__ = "model_versions"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    version: Mapped[str] = mapped_column(Text, unique=True)
    task: Mapped[str] = mapped_column(Text)
    algorithm: Mapped[str] = mapped_column(Text)
    feature_set_version: Mapped[str] = mapped_column(Text)
    artifact_uri: Mapped[Optional[str]] = mapped_column(Text)
    artifact_sha256: Mapped[Optional[str]] = mapped_column(Text)
    training_window_from: Mapped[Optional[date]] = mapped_column(Date)
    training_window_to: Mapped[Optional[date]] = mapped_column(Date)
    hyperparameters: Mapped[Optional[dict]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(Text, server_default="candidate")
    created_by: Mapped[Optional[uuid.UUID]] = _uuid()
    created_at: Mapped[datetime] = _ts()
    promoted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    retired_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class ModelMetric(AIBase):
    __tablename__ = "model_metrics"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    model_version_id: Mapped[uuid.UUID] = _fk("model_versions.id", "CASCADE", False)
    dataset: Mapped[str] = mapped_column(Text)
    metric: Mapped[str] = mapped_column(Text)
    value: Mapped[Decimal] = mapped_column(Numeric(10, 6))
    segment: Mapped[Optional[str]] = mapped_column(Text)
    computed_at: Mapped[datetime] = _ts()


class ModelConfig(AIBase):
    __tablename__ = "model_config"
    __table_args__ = {"schema": SCHEMA}
    key: Mapped[str] = mapped_column(Text, primary_key=True)
    value: Mapped[dict] = mapped_column(JSONB)
    updated_by: Mapped[Optional[uuid.UUID]] = _uuid()
    updated_at: Mapped[datetime] = _ts()


class StudentFeatures(AIBase):
    __tablename__ = "student_features"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = _uuid(False)
    feature_set_version: Mapped[str] = mapped_column(Text)
    as_of: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    features: Mapped[dict] = mapped_column(JSONB)
    source_hash: Mapped[str] = mapped_column(Text)
    computed_at: Mapped[datetime] = _ts()


class EngagementEvent(AIBase):
    __tablename__ = "engagement_events"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    student_id: Mapped[uuid.UUID] = _uuid(False)
    action: Mapped[str] = mapped_column(Text)
    duration_minutes: Mapped[Optional[int]] = mapped_column(Integer)
    metadata_: Mapped[Optional[dict]] = mapped_column("metadata", JSONB)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class RiskAssessment(AIBase):
    __tablename__ = "risk_assessments"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True)
    prediction_id: Mapped[uuid.UUID] = _uuid(False)
    risk_level: Mapped[str] = mapped_column(Text)
    risk_score: Mapped[Decimal] = mapped_column(Numeric(6, 5))
    previous_risk_level: Mapped[Optional[str]] = mapped_column(Text)
    trend: Mapped[Optional[str]] = mapped_column(Text)
    model_version_id: Mapped[uuid.UUID] = _fk("model_versions.id", nullable=False)
    assessed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = _ts()


class PredictionHistory(AIBase):
    __tablename__ = "prediction_history"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = _uuid(False)
    model_version_id: Mapped[uuid.UUID] = _fk("model_versions.id", nullable=False)
    student_features_id: Mapped[Optional[uuid.UUID]] = _fk("student_features.id")
    task: Mapped[str] = mapped_column(Text)
    risk_level: Mapped[Optional[str]] = mapped_column(Text)
    score: Mapped[Decimal] = mapped_column(Numeric(6, 5))
    outcomes: Mapped[Optional[dict]] = mapped_column(JSONB)
    explanation_method: Mapped[str] = mapped_column(Text)
    data_as_of: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    predicted_at: Mapped[datetime] = _ts()
    run_id: Mapped[Optional[uuid.UUID]] = _uuid()


class RiskFactor(AIBase):
    __tablename__ = "risk_factors"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    prediction_id: Mapped[uuid.UUID] = _fk("prediction_history.id", "CASCADE", False)
    feature: Mapped[str] = mapped_column(Text)
    value_text: Mapped[Optional[str]] = mapped_column(Text)
    value_num: Mapped[Optional[Decimal]] = mapped_column(Numeric)
    contribution: Mapped[Decimal] = mapped_column(Numeric(10, 6))
    direction: Mapped[str] = mapped_column(Text)
    rank: Mapped[int] = mapped_column(SmallInteger)


class PerformanceInsight(AIBase):
    __tablename__ = "performance_insights"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    scope_type: Mapped[str] = mapped_column(Text)
    scope_id: Mapped[Optional[uuid.UUID]] = _uuid()
    insight_type: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    detail: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(Text)
    confidence: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 3))
    payload: Mapped[Optional[dict]] = mapped_column(JSONB)
    model_version_id: Mapped[Optional[uuid.UUID]] = _fk("model_versions.id")
    generated_at: Mapped[datetime] = _ts()
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class Recommendation(AIBase):
    __tablename__ = "recommendations"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    prediction_id: Mapped[Optional[uuid.UUID]] = _fk("prediction_history.id", "CASCADE")
    student_id: Mapped[uuid.UUID] = _uuid(False)
    code: Mapped[str] = mapped_column(Text)
    text: Mapped[str] = mapped_column(Text)
    priority: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="open")
    created_at: Mapped[datetime] = _ts()


class EarlyWarningAlert(AIBase):
    __tablename__ = "early_warning_alerts"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = _uuid(False)
    alert_type: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    summary: Mapped[str] = mapped_column(Text)
    recommended_action: Mapped[str] = mapped_column(Text)
    prediction_id: Mapped[Optional[uuid.UUID]] = _fk("prediction_history.id")
    status: Mapped[str] = mapped_column(Text, server_default="open")
    acknowledged_by: Mapped[Optional[uuid.UUID]] = _uuid()
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    event_id: Mapped[Optional[uuid.UUID]] = _uuid()
    created_at: Mapped[datetime] = _ts()


class InterventionType(AIBase):
    __tablename__ = "intervention_types"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    label: Mapped[str] = mapped_column(Text)
    active: Mapped[bool] = mapped_column(Boolean, server_default="true")


class InterventionPlan(AIBase):
    __tablename__ = "intervention_plans"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    student_id: Mapped[uuid.UUID] = _uuid(False)
    type_id: Mapped[Optional[str]] = _fk("intervention_types.id")
    title: Mapped[str] = mapped_column(Text)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="pending")
    priority: Mapped[str] = mapped_column(Text, server_default="medium")
    assigned_to: Mapped[Optional[uuid.UUID]] = _uuid()
    created_by: Mapped[Optional[uuid.UUID]] = _uuid()
    source_alert_id: Mapped[Optional[uuid.UUID]] = _fk("early_warning_alerts.id")
    deadline: Mapped[Optional[date]] = mapped_column(Date)
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class InterventionAction(AIBase):
    __tablename__ = "intervention_actions"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    plan_id: Mapped[uuid.UUID] = _fk("intervention_plans.id", "CASCADE", False)
    type: Mapped[str] = mapped_column(Text)
    description: Mapped[Optional[str]] = mapped_column(Text)
    due_date: Mapped[Optional[date]] = mapped_column(Date)
    completed: Mapped[bool] = mapped_column(Boolean, server_default="false")
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    performed_by: Mapped[Optional[uuid.UUID]] = _uuid()
    order_index: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    created_at: Mapped[datetime] = _ts()


class InterventionOutcome(AIBase):
    __tablename__ = "intervention_outcomes"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    plan_id: Mapped[uuid.UUID] = _fk("intervention_plans.id", "CASCADE", False)
    outcome: Mapped[str] = mapped_column(Text)
    risk_before: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 5))
    risk_after: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 5))
    cgpa_before: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 3))
    cgpa_after: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 3))
    attendance_before: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    attendance_after: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    measured_at: Mapped[datetime] = _ts()
    notes: Mapped[Optional[str]] = mapped_column(Text)


class SimulationRun(AIBase):
    __tablename__ = "simulation_runs"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = _uuid(False)
    requested_by: Mapped[uuid.UUID] = _uuid(False)
    scenario: Mapped[dict] = mapped_column(JSONB)
    result: Mapped[dict] = mapped_column(JSONB)
    model_version_id: Mapped[Optional[uuid.UUID]] = _fk("model_versions.id")
    created_at: Mapped[datetime] = _ts()


__all__ = ["AIBase", "SCHEMA", "ModelVersion", "ModelMetric", "ModelConfig", "StudentFeatures", "EngagementEvent",
           "RiskAssessment", "PredictionHistory", "RiskFactor", "PerformanceInsight", "Recommendation",
           "EarlyWarningAlert", "InterventionType", "InterventionPlan", "InterventionAction",
           "InterventionOutcome", "SimulationRun"]
