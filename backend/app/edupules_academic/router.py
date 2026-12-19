"""
FastAPI router implementing academic-api-contract.yaml (core paths).

Mount with:
    from edupules_academic.router import build_router
    app.include_router(build_router(get_principal), prefix="/api/v1")

get_principal must be a FastAPI dependency that returns the current principal
(from edupules_auth). In pure local demo you can pass a no-op dependency.
"""
from __future__ import annotations

from typing import Any, Callable, Optional

from fastapi import APIRouter, Depends, Query, Body
from fastapi.responses import JSONResponse

from . import calculation
from .errors import not_implemented
from .services import AcademicService


def _ok(data: Any, status: int = 200) -> JSONResponse:
    return JSONResponse(status_code=status, content=data)


def _list(items: list) -> JSONResponse:
    return _ok({"items": items, "total": len(items)})


def build_router(
    get_principal: Callable | None = None,
    service: AcademicService | None = None,
) -> APIRouter:
    """
    Build the academic router.

    - get_principal: optional dependency (auth). If None, no auth dependency is attached.
    - service: inject a custom AcademicService (useful for tests).
    """
    svc = service or AcademicService()
    deps = [Depends(get_principal)] if get_principal is not None else []
    router = APIRouter(tags=["academic"], dependencies=deps)

    # ── meta ──────────────────────────────────────────────────────────────
    @router.get("/academic/calculations/contract")
    def calculation_contract_version():
        return {"name": "academic-calculation-contract", "version": calculation.CALCULATION_CONTRACT_VERSION}

    # ══════════════════════════════════════════════════════════════════════
    # STRUCTURE (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    @router.get("/faculties")
    def list_faculties():
        return _list(svc.list_faculties())

    @router.post("/faculties", status_code=201)
    def create_faculty(body: dict = Body(...)):
        return _ok(svc.create_faculty(body), 201)

    @router.get("/departments")
    def list_departments(faculty_id: Optional[str] = None):
        return _list(svc.list_departments(faculty_id=faculty_id))

    @router.post("/departments", status_code=201)
    def create_department(body: dict = Body(...)):
        return _ok(svc.create_department(body), 201)

    @router.get("/programs")
    def list_programs(department_id: Optional[str] = None):
        return _list(svc.list_programs(department_id=department_id))

    @router.post("/programs", status_code=201)
    def create_program(body: dict = Body(...)):
        return _ok(svc.create_program(body), 201)

    @router.get("/academic-years")
    def list_academic_years():
        return _list(svc.list_academic_years())

    @router.post("/academic-years", status_code=201)
    def create_academic_year(body: dict = Body(...)):
        return _ok(svc.create_academic_year(body), 201)

    @router.get("/semesters")
    def list_semesters(status: Optional[str] = None):
        return _list(svc.list_semesters(status=status))

    @router.post("/semesters", status_code=201)
    def create_semester(body: dict = Body(...)):
        return _ok(svc.create_semester(body), 201)

    # ══════════════════════════════════════════════════════════════════════
    # REGULATIONS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    @router.get("/academic/regulations")
    def list_regulations():
        return _list(svc.list_regulations())

    @router.get("/academic/regulations/{id}")
    def get_regulation(id: str):
        return _ok(svc.get_regulation(id))

    @router.post("/academic/regulations", status_code=201)
    def create_regulation(body: dict = Body(...)):
        return _ok(svc.create_regulation(body), 201)

    # ══════════════════════════════════════════════════════════════════════
    # STUDENTS + ENROLLMENTS (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    @router.get("/students")
    def list_students(
        q: Optional[str] = None,
        program_id: Optional[str] = None,
        status: Optional[str] = None,
    ):
        return _list(svc.list_students(q=q, program_id=program_id, status=status))

    @router.get("/students/{id}")
    def get_student(id: str):
        return _ok(svc.get_student(id))

    @router.post("/students", status_code=201)
    def create_student(body: dict = Body(...)):
        return _ok(svc.create_student(body), 201)

    @router.get("/students/{id}/grades")
    def student_grades(id: str):
        return _ok(svc.student_grades(id))

    @router.get("/students/{id}/gpa")
    def student_gpa(id: str):
        return _ok(svc.student_gpa(id))

    @router.post("/enrollments", status_code=201)
    def create_enrollment(body: dict = Body(...)):
        return _ok(svc.enroll(body), 201)

    @router.get("/enrollments")
    def list_enrollments(student_id: Optional[str] = None, section_id: Optional[str] = None):
        return _list(svc.list_enrollments(student_id=student_id, section_id=section_id))

    # ══════════════════════════════════════════════════════════════════════
    # COURSES + SECTIONS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    @router.get("/courses")
    def list_courses(department_id: Optional[str] = None):
        return _list(svc.list_courses(department_id=department_id))

    @router.post("/courses", status_code=201)
    def create_course(body: dict = Body(...)):
        return _ok(svc.create_course(body), 201)

    @router.get("/sections")
    def list_sections(course_id: Optional[str] = None, semester_id: Optional[str] = None):
        return _list(svc.list_sections(course_id=course_id, semester_id=semester_id))

    @router.post("/sections", status_code=201)
    def create_section(body: dict = Body(...)):
        return _ok(svc.create_section(body), 201)

    # ══════════════════════════════════════════════════════════════════════
    # GRADES (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    @router.post("/sections/{section_id}/grade-components", status_code=201)
    def set_grade_components(section_id: str, body: list = Body(...)):
        return _ok(svc.set_grade_components(section_id, body), 201)

    @router.post("/enrollments/{enrollment_id}/scores", status_code=201)
    def enter_score(enrollment_id: str, body: dict = Body(...)):
        return _ok(svc.enter_score(
            enrollment_id,
            body["component_id"],
            float(body["score"]),
            entered_by=body.get("entered_by"),
        ), 201)

    @router.post("/sections/{section_id}/publish-grades")
    def publish_grades(section_id: str):
        return _ok(svc.publish_grades(section_id))

    # ══════════════════════════════════════════════════════════════════════
    # ATTENDANCE (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    @router.post("/attendance/sessions", status_code=201)
    def create_attendance_session(body: dict = Body(...)):
        return _ok(svc.create_attendance_session(body), 201)

    @router.post("/attendance/sessions/{session_id}/records", status_code=201)
    def record_attendance(session_id: str, body: list = Body(...)):
        return _ok(svc.record_attendance(session_id, body), 201)

    @router.get("/students/{id}/attendance")
    def student_attendance(id: str, section_id: Optional[str] = None):
        return _ok(svc.attendance_summary(id, section_id=section_id))

    # ══════════════════════════════════════════════════════════════════════
    # ASSESSMENTS + MATERIALS + DOCUMENTS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    @router.post("/assessments", status_code=201)
    def create_assessment(body: dict = Body(...)):
        return _ok(svc.create_assessment(body), 201)

    @router.post("/assessments/{assessment_id}/submissions", status_code=201)
    def submit_assessment(assessment_id: str, body: dict = Body(...)):
        return _ok(svc.submit_assessment(assessment_id, body), 201)

    @router.post("/materials", status_code=201)
    def create_material(body: dict = Body(...)):
        return _ok(svc.create_material(body), 201)

    @router.get("/sections/{section_id}/materials")
    def list_materials(section_id: str):
        return _list(svc.list_materials(section_id))

    @router.post("/document-requests", status_code=201)
    def create_document_request(body: dict = Body(...)):
        return _ok(svc.create_document_request(body), 201)

    @router.get("/document-requests")
    def list_document_requests(student_id: Optional[str] = None):
        return _list(svc.list_document_requests(student_id=student_id))

    # ══════════════════════════════════════════════════════════════════════
    # FEATURE SOURCE + PROJECTION (Team 2 critical path)
    # ══════════════════════════════════════════════════════════════════════
    @router.get("/academic/feature-sources/{student_id}")
    def get_feature_source(student_id: str):
        return _ok(svc.get_feature_source(student_id))

    @router.post("/academic/feature-sources:batchGet")
    def batch_get_feature_sources(body: dict = Body(...)):
        ids = body.get("student_ids") or body.get("ids") or []
        return _ok(svc.batch_get_feature_sources(ids))

    @router.post("/academic/calculations/gpa-projection")
    def gpa_projection(body: dict = Body(...)):
        return _ok(svc.project_gpa(
            body["student_id"],
            body.get("hypothetical") or [],
            target_cgpa=body.get("target_cgpa"),
        ))

    return router
