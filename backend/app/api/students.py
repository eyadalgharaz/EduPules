"""Students API"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from app.db.database import get_db
from app.models.models import Student, User
from app.api.auth import get_current_user

router = APIRouter()

class StudentCreate(BaseModel):
    student_number: str
    major: str
    year: int
    gpa: float = 0.0

class StudentResponse(BaseModel):
    id: int
    student_number: str
    name: Optional[str] = None
    email: Optional[str] = None
    major: Optional[str] = None
    year: Optional[int] = None
    gpa: Optional[float] = None

    class Config:
        from_attributes = True

def _to_response(s: Student) -> dict:
    """name/email live on users, not students — the old response_model
    tried to read them from Student and failed serialization."""
    return {
        "id": s.id, "student_number": s.student_number,
        "name": s.user.name if s.user else None,
        "email": s.user.email if s.user else None,
        "major": s.major, "year": s.year,
        "gpa": float(s.gpa) if s.gpa is not None else None,
    }


@router.get("/", response_model=List[StudentResponse])
def list_students(
    skip: int = 0, 
    limit: int = 100, 
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Student).join(User)
    if search:
        query = query.filter(User.name.ilike(f"%{search}%"))
    return [_to_response(s) for s in query.offset(skip).limit(limit).all()]

@router.get("/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return _to_response(student)

@router.post("/", response_model=StudentResponse)
def create_student(student: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # NOTE (Team 1): creating a student requires a linked users row (Team 3
    # identity). This legacy endpoint is kept for compatibility; the target
    # contract is POST /api/v1/students in academic-api-contract.yaml.
    _role = current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role)
    if _role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    db_student = Student(**student.dict())
    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return _to_response(db_student)
