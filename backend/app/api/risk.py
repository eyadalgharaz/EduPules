"""Risk Assessment API"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from app.db.database import get_db
from app.models.models import RiskAssessment, Student
from app.api.auth import get_current_user

router = APIRouter()

class RiskAssessmentCreate(BaseModel):
    student_id: int
    risk_level: str
    probability: float
    grades_impact: float
    attendance_impact: float
    activity_impact: float
    dropout_probability: float
    graduation_delay_likelihood: float
    scholarship_eligibility: float
    trend: str

class RiskAssessmentResponse(BaseModel):
    id: int
    student_id: int
    risk_level: str
    probability: float
    grades_impact: Optional[float] = None
    attendance_impact: Optional[float] = None
    activity_impact: Optional[float] = None
    dropout_probability: Optional[float] = None
    graduation_delay_likelihood: Optional[float] = None
    scholarship_eligibility: Optional[float] = None
    trend: Optional[str] = None
    # was `str`, which fails validation against the DateTime column
    assessed_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[RiskAssessmentResponse])
def list_assessments(
    student_id: Optional[int] = None,
    risk_level: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(RiskAssessment)
    if student_id:
        query = query.filter(RiskAssessment.student_id == student_id)
    if risk_level:
        query = query.filter(RiskAssessment.risk_level == risk_level)
    return query.order_by(RiskAssessment.assessed_at.desc()).all()

@router.get("/student/{student_id}/latest", response_model=RiskAssessmentResponse)
def get_latest_assessment(student_id: int, db: Session = Depends(get_db)):
    assessment = db.query(RiskAssessment).filter(
        RiskAssessment.student_id == student_id
    ).order_by(RiskAssessment.assessed_at.desc()).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="No assessment found")
    return assessment

@router.post("/", response_model=RiskAssessmentResponse)
def create_assessment(assessment: RiskAssessmentCreate, db: Session = Depends(get_db)):
    db_assessment = RiskAssessment(**assessment.dict())
    db.add(db_assessment)
    db.commit()
    db.refresh(db_assessment)
    return db_assessment

@router.get("/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """KPI summary. Every value is computed from the database; no literals.

    Previously this returned hardcoded ``attendance_rate: 76`` and
    ``intervention_count: 4`` and counted *all historical* assessments as
    at-risk. Values are now based on each student's latest assessment.
    ``attendance_rate`` / ``avg_gpa`` are ``null`` when there is no data.
    """
    from sqlalchemy import text
    total = db.query(Student).count()
    row = db.execute(text("""
        WITH latest AS (
            SELECT DISTINCT ON (student_id) student_id, risk_level
            FROM risk_assessments
            ORDER BY student_id, assessed_at DESC, id DESC
        )
        SELECT
            COUNT(*) FILTER (WHERE risk_level IN ('High','Critical')) AS at_risk,
            COUNT(*) FILTER (WHERE risk_level = 'Critical')           AS critical
        FROM latest
    """)).fetchone()
    avg_gpa = db.execute(text("SELECT AVG(gpa) FROM students")).scalar()
    att = db.execute(text("""
        SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE status IN ('present','late'))
                     / NULLIF(COUNT(*), 0), 1)
        FROM attendances
    """)).scalar()
    interventions = db.execute(text(
        "SELECT COUNT(*) FROM intervention_plans WHERE status IN ('active','pending')"
    )).scalar() or 0

    return {
        "total_students":     total,
        "at_risk_count":      int(row.at_risk or 0) if row else 0,
        "critical_count":     int(row.critical or 0) if row else 0,
        "avg_gpa":            round(float(avg_gpa), 2) if avg_gpa is not None else None,
        "attendance_rate":    float(att) if att is not None else None,
        "intervention_count": int(interventions),
    }
