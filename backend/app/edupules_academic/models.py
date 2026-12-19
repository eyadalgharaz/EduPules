"""
SQLAlchemy 2.0 ORM models for the Team 1 "academic" schema.

The DDL of record is academic-database-schema.sql; Alembic branch "academic"
autogenerates from these models and must match it (CI: alembic check).
Cross-schema references to platform.users are plain UUID columns here; the
FK is added by the integration migration.
"""
from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, Numeric, SmallInteger,
                        String, Text, UniqueConstraint, func, text)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

SCHEMA = "academic"


class AcademicBase(DeclarativeBase):
    """Separate metadata per module → Alembic branch 'academic'."""


def _pk() -> Mapped[uuid.UUID]:
    return mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))


def _ts() -> Mapped[datetime]:
    return mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class Faculty(AcademicBase):
    __tablename__ = "faculties"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    code: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text)
    dean_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class Department(AcademicBase):
    __tablename__ = "departments"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    faculty_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.faculties.id", ondelete="RESTRICT"))
    code: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text)
    head_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class Regulation(AcademicBase):
    __tablename__ = "regulations"
    __table_args__ = (CheckConstraint("status IN ('draft','active','retired')"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    code: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text)
    version: Mapped[str] = mapped_column(Text)
    document: Mapped[dict] = mapped_column(JSONB)
    effective_from: Mapped[date] = mapped_column(Date)
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class Program(AcademicBase):
    __tablename__ = "programs"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    department_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.departments.id", ondelete="RESTRICT"))
    code: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text)
    degree: Mapped[str] = mapped_column(Text)
    regulation_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.regulations.id"))
    required_credits: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 1))
    duration_years: Mapped[Optional[int]] = mapped_column(SmallInteger)
    status: Mapped[str] = mapped_column(Text, server_default="active")
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class AcademicYear(AcademicBase):
    __tablename__ = "academic_years"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    code: Mapped[str] = mapped_column(Text, unique=True)
    starts_on: Mapped[date] = mapped_column(Date)
    ends_on: Mapped[date] = mapped_column(Date)


class Semester(AcademicBase):
    __tablename__ = "semesters"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    academic_year_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.academic_years.id"))
    code: Mapped[str] = mapped_column(Text, unique=True)
    term: Mapped[str] = mapped_column(Text)
    starts_on: Mapped[date] = mapped_column(Date)
    ends_on: Mapped[date] = mapped_column(Date)
    registration_opens: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    registration_closes: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(Text, server_default="planned")


class Staff(AcademicBase):
    __tablename__ = "staff"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True)
    staff_number: Mapped[Optional[str]] = mapped_column(Text, unique=True)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.departments.id"))
    academic_rank: Mapped[Optional[str]] = mapped_column(Text)
    is_advisor: Mapped[bool] = mapped_column(Boolean, server_default="false")
    status: Mapped[str] = mapped_column(Text, server_default="active")
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class Student(AcademicBase):
    __tablename__ = "students"
    __table_args__ = (CheckConstraint("level BETWEEN 1 AND 8"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True)
    student_number: Mapped[str] = mapped_column(Text, unique=True)
    program_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.programs.id"))
    regulation_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.regulations.id"))
    level: Mapped[Optional[int]] = mapped_column(SmallInteger)
    admission_semester_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.semesters.id"))
    status: Mapped[str] = mapped_column(Text, server_default="active")
    advisor_staff_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.staff.id", ondelete="SET NULL"))
    is_scholarship: Mapped[Optional[bool]] = mapped_column(Boolean)
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()
    enrollments: Mapped[list["Enrollment"]] = relationship(back_populates="student")


class Course(AcademicBase):
    __tablename__ = "courses"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    department_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.departments.id"))
    code: Mapped[str] = mapped_column(Text, unique=True)
    title: Mapped[str] = mapped_column(Text)
    credits: Mapped[Decimal] = mapped_column(Numeric(4, 1))
    level: Mapped[Optional[int]] = mapped_column(SmallInteger)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="active")
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


class CoursePrerequisite(AcademicBase):
    __tablename__ = "course_prerequisites"
    __table_args__ = {"schema": SCHEMA}
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.courses.id", ondelete="CASCADE"), primary_key=True)
    prerequisite_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.courses.id", ondelete="RESTRICT"), primary_key=True)
    min_letter: Mapped[Optional[str]] = mapped_column(Text)
    kind: Mapped[str] = mapped_column(Text, server_default="pre")


class ProgramCourse(AcademicBase):
    __tablename__ = "program_courses"
    __table_args__ = {"schema": SCHEMA}
    program_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.programs.id", ondelete="CASCADE"), primary_key=True)
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.courses.id", ondelete="RESTRICT"), primary_key=True)
    category: Mapped[str] = mapped_column(Text)
    recommended_level: Mapped[Optional[int]] = mapped_column(SmallInteger)


class Section(AcademicBase):
    __tablename__ = "sections"
    __table_args__ = (UniqueConstraint("course_id", "semester_id", "code"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    course_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.courses.id"))
    semester_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.semesters.id"))
    code: Mapped[str] = mapped_column(Text)
    kind: Mapped[str] = mapped_column(Text, server_default="lecture")
    capacity: Mapped[Optional[int]] = mapped_column(Integer)
    schedule: Mapped[Optional[list]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(Text, server_default="open")
    created_at: Mapped[datetime] = _ts()


class SectionInstructor(AcademicBase):
    __tablename__ = "section_instructors"
    __table_args__ = {"schema": SCHEMA}
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="CASCADE"), primary_key=True)
    staff_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.staff.id", ondelete="RESTRICT"), primary_key=True)
    role: Mapped[str] = mapped_column(Text, primary_key=True)


class Enrollment(AcademicBase):
    __tablename__ = "enrollments"
    __table_args__ = (UniqueConstraint("student_id", "section_id"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    student_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.students.id", ondelete="RESTRICT"))
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="RESTRICT"))
    attempt_number: Mapped[int] = mapped_column(SmallInteger, server_default="1")
    status: Mapped[str] = mapped_column(Text, server_default="enrolled")
    enrolled_at: Mapped[datetime] = _ts()
    dropped_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    student: Mapped[Student] = relationship(back_populates="enrollments")


class GradeComponent(AcademicBase):
    __tablename__ = "grade_components"
    __table_args__ = (UniqueConstraint("section_id", "key"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="CASCADE"))
    key: Mapped[str] = mapped_column(Text)
    label: Mapped[str] = mapped_column(Text)
    weight: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    max_score: Mapped[Decimal] = mapped_column(Numeric(6, 2), server_default="100")


class ComponentScore(AcademicBase):
    __tablename__ = "component_scores"
    __table_args__ = (UniqueConstraint("enrollment_id", "component_id"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    enrollment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.enrollments.id", ondelete="CASCADE"))
    component_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.grade_components.id", ondelete="CASCADE"))
    score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2))
    entered_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    entered_at: Mapped[datetime] = _ts()


class GradeRecord(AcademicBase):
    __tablename__ = "grade_records"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    enrollment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.enrollments.id", ondelete="RESTRICT"), unique=True)
    total_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2))
    letter: Mapped[Optional[str]] = mapped_column(Text)
    grade_points: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2))
    special_grade: Mapped[Optional[str]] = mapped_column(Text)
    calculation_contract_version: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    published_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    updated_at: Mapped[datetime] = _ts()


class GradeAmendment(AcademicBase):
    __tablename__ = "grade_amendments"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    grade_record_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.grade_records.id", ondelete="CASCADE"))
    old_value: Mapped[dict] = mapped_column(JSONB)
    new_value: Mapped[dict] = mapped_column(JSONB)
    reason: Mapped[str] = mapped_column(Text)
    amended_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True))
    amended_at: Mapped[datetime] = _ts()


class TermResult(AcademicBase):
    __tablename__ = "term_results"
    __table_args__ = {"schema": SCHEMA}
    student_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.students.id", ondelete="CASCADE"), primary_key=True)
    semester_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.semesters.id"), primary_key=True)
    gpa: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2))
    cgpa: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2))
    credits_attempted: Mapped[Decimal] = mapped_column(Numeric(6, 1), server_default="0")
    credits_earned: Mapped[Decimal] = mapped_column(Numeric(6, 1), server_default="0")
    standing: Mapped[Optional[str]] = mapped_column(Text)
    calculated_at: Mapped[datetime] = _ts()
    calculation_contract_version: Mapped[str] = mapped_column(Text)


class AttendanceSession(AcademicBase):
    __tablename__ = "attendance_sessions"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="CASCADE"))
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    check_in: Mapped[str] = mapped_column(Text, server_default="manual")
    code_hash: Mapped[Optional[str]] = mapped_column(Text)
    code_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    opened_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()


class AttendanceRecord(AcademicBase):
    __tablename__ = "attendance_records"
    __table_args__ = {"schema": SCHEMA}
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.attendance_sessions.id", ondelete="CASCADE"), primary_key=True)
    enrollment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.enrollments.id", ondelete="CASCADE"), primary_key=True)
    status: Mapped[str] = mapped_column(Text)
    recorded_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    recorded_at: Mapped[datetime] = _ts()


class Assessment(AcademicBase):
    __tablename__ = "assessments"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    legacy_id: Mapped[Optional[int]] = mapped_column(Integer, unique=True)
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="CASCADE"))
    component_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey(f"{SCHEMA}.grade_components.id", ondelete="SET NULL"))
    type: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    questions: Mapped[Optional[list]] = mapped_column(JSONB)
    max_score: Mapped[Decimal] = mapped_column(Numeric(6, 2), server_default="100")
    opens_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    due_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    time_limit_minutes: Mapped[Optional[int]] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(Text, server_default="draft")
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()


class Submission(AcademicBase):
    __tablename__ = "submissions"
    __table_args__ = (UniqueConstraint("assessment_id", "enrollment_id"), {"schema": SCHEMA})
    id: Mapped[uuid.UUID] = _pk()
    assessment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.assessments.id", ondelete="CASCADE"))
    enrollment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.enrollments.id", ondelete="CASCADE"))
    answers: Mapped[Optional[dict]] = mapped_column(JSONB)
    file_object_key: Mapped[Optional[str]] = mapped_column(Text)
    score: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2))
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    graded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    graded_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    is_late: Mapped[bool] = mapped_column(Boolean, server_default="false")


class CourseMaterial(AcademicBase):
    __tablename__ = "course_materials"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    section_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.sections.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(Text)
    type: Mapped[str] = mapped_column(Text)
    week: Mapped[Optional[int]] = mapped_column(SmallInteger)
    file_object_key: Mapped[Optional[str]] = mapped_column(Text)
    url: Mapped[Optional[str]] = mapped_column(Text)
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()


class DocumentRequest(AcademicBase):
    __tablename__ = "document_requests"
    __table_args__ = {"schema": SCHEMA}
    id: Mapped[uuid.UUID] = _pk()
    student_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(f"{SCHEMA}.students.id", ondelete="CASCADE"))
    category: Mapped[str] = mapped_column(Text)
    type: Mapped[str] = mapped_column(Text)
    details: Mapped[Optional[dict]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(Text, server_default="submitted")
    issued_file_object_key: Mapped[Optional[str]] = mapped_column(Text)
    handled_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True))
    created_at: Mapped[datetime] = _ts()
    updated_at: Mapped[datetime] = _ts()


__all__ = ["AcademicBase", "SCHEMA", "Faculty", "Department", "Regulation", "Program", "AcademicYear", "Semester", "Staff", "Student", "Course", "CoursePrerequisite", "ProgramCourse", "Section", "SectionInstructor", "Enrollment", "GradeComponent", "ComponentScore", "GradeRecord", "GradeAmendment", "TermResult", "AttendanceSession", "AttendanceRecord", "Assessment", "Submission", "CourseMaterial", "DocumentRequest"]
