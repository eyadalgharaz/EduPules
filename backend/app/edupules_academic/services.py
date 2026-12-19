"""
Business logic layer for Team 1 Academic.

Person 1 owns: structure, students, enrollments, attendance, feature_source
Person 2 owns: regulations, courses, sections, grades, assessments, materials, documents
Shared:      calculation.py (never rewrite GPA logic)
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Optional

from . import calculation
from . import feature_source as fs
from .errors import conflict, not_found, validation_error
from .store import MemoryStore, get_memory_store

# Path to the regulations template shipped with the package
_TEMPLATE_PATH = Path(__file__).resolve().parent.parent / "academic-regulations-template.json"


def _load_template_document() -> dict:
    with open(_TEMPLATE_PATH, encoding="utf-8") as f:
        tpl = json.load(f)
    examples = tpl.get("examples") or []
    if examples:
        return examples[0]
    # fallback minimal
    return {
        "id": "00000000-0000-4000-8000-00000000f001",
        "code": "TEMPLATE-4PT-CREDIT-HOURS",
        "name": "TEMPLATE",
        "version": 1,
        "grading": {"scale": [], "special_grades": [], "passing_score": 60,
                    "rounding": {"course_score_decimals": 0, "gpa_decimals": 2, "mode": "half_up"}},
        "gpa": {"max_points": 4.0, "repeat_policy": "latest_attempt"},
        "credits": {"degree_total": 132},
        "attendance": {"warning_absence_pct": 15, "deprivation_absence_pct": 25},
        "standing": {"probation_below": 2.0, "dismissal_below": 1.5},
    }


class AcademicService:
    """High-level operations used by the router."""

    def __init__(self, store: MemoryStore | None = None) -> None:
        self.store = store or get_memory_store()

    # ══════════════════════════════════════════════════════════════════════
    # STRUCTURE (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    def list_faculties(self) -> list[dict]:
        return self.store.list_(self.store.faculties)

    def create_faculty(self, body: dict) -> dict:
        if not body.get("code") or not body.get("name"):
            validation_error("academic.validation", "code and name are required")
        existing = [f for f in self.store.faculties.values() if f["code"] == body["code"]]
        if existing:
            conflict("academic.conflict", f"Faculty code already exists: {body['code']}")
        return self.store.create(self.store.faculties, {
            "code": body["code"], "name": body["name"],
            "dean_user_id": body.get("dean_user_id"),
        })

    def list_departments(self, faculty_id: str | None = None) -> list[dict]:
        return self.store.list_(self.store.departments, faculty_id=faculty_id)

    def create_department(self, body: dict) -> dict:
        if not body.get("code") or not body.get("name") or not body.get("faculty_id"):
            validation_error("academic.validation", "code, name, faculty_id are required")
        if body["faculty_id"] not in self.store.faculties:
            not_found("Faculty", body["faculty_id"])
        return self.store.create(self.store.departments, {
            "faculty_id": body["faculty_id"], "code": body["code"],
            "name": body["name"], "head_user_id": body.get("head_user_id"),
        })

    def list_programs(self, department_id: str | None = None) -> list[dict]:
        return self.store.list_(self.store.programs, department_id=department_id)

    def create_program(self, body: dict) -> dict:
        required = ("code", "name", "department_id", "degree")
        for r in required:
            if not body.get(r):
                validation_error("academic.validation", f"{r} is required")
        if body["department_id"] not in self.store.departments:
            not_found("Department", body["department_id"])
        return self.store.create(self.store.programs, {
            "department_id": body["department_id"],
            "code": body["code"], "name": body["name"],
            "degree": body["degree"],
            "regulation_id": body.get("regulation_id"),
            "required_credits": body.get("required_credits"),
            "duration_years": body.get("duration_years"),
            "status": body.get("status", "active"),
        })

    def list_academic_years(self) -> list[dict]:
        return self.store.list_(self.store.academic_years)

    def create_academic_year(self, body: dict) -> dict:
        if not body.get("code") or not body.get("starts_on") or not body.get("ends_on"):
            validation_error("academic.validation", "code, starts_on, ends_on are required")
        return self.store.create(self.store.academic_years, {
            "code": body["code"], "starts_on": body["starts_on"], "ends_on": body["ends_on"],
        })

    def list_semesters(self, status: str | None = None) -> list[dict]:
        return self.store.list_(self.store.semesters, status=status)

    def create_semester(self, body: dict) -> dict:
        if not body.get("code") or not body.get("academic_year_id") or not body.get("term"):
            validation_error("academic.validation", "code, academic_year_id, term are required")
        if body["academic_year_id"] not in self.store.academic_years:
            not_found("AcademicYear", body["academic_year_id"])
        return self.store.create(self.store.semesters, {
            "academic_year_id": body["academic_year_id"],
            "code": body["code"], "term": body["term"],
            "starts_on": body.get("starts_on"), "ends_on": body.get("ends_on"),
            "registration_opens": body.get("registration_opens"),
            "registration_closes": body.get("registration_closes"),
            "status": body.get("status", "planned"),
        })

    # ══════════════════════════════════════════════════════════════════════
    # REGULATIONS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    def list_regulations(self) -> list[dict]:
        items = self.store.list_(self.store.regulations)
        # Attach full document when available
        for it in items:
            if it.get("document") is None and it["code"].startswith("TEMPLATE"):
                it["document"] = _load_template_document()
        return items

    def get_regulation(self, id_: str) -> dict:
        reg = self.store.get(self.store.regulations, id_)
        if not reg:
            not_found("Regulation", id_)
        if reg.get("document") is None:
            reg["document"] = _load_template_document()
            reg["document"]["id"] = reg["id"]
        return reg

    def create_regulation(self, body: dict) -> dict:
        if not body.get("code") or not body.get("name"):
            validation_error("academic.validation", "code and name are required")
        # Basic structural validation against template keys
        doc = body.get("document") or body
        if "grading" not in doc:
            validation_error("academic.regulation.invalid", "document.grading is required")
        return self.store.create(self.store.regulations, {
            "code": body["code"], "name": body["name"],
            "version": body.get("version", 1),
            "status": body.get("status", "draft"),
            "effective_from": body.get("effective_from"),
            "document": doc,
        })

    def regulation_document_for(self, student_or_program_id: str) -> dict:
        """Resolve the active regulation document for a student or program."""
        student = self.store.students.get(student_or_program_id)
        if student:
            reg_id = student.get("regulation_id") or (
                self.store.programs.get(student.get("program_id") or "", {}).get("regulation_id")
            )
        else:
            prog = self.store.programs.get(student_or_program_id)
            reg_id = prog.get("regulation_id") if prog else None
        if not reg_id:
            # fallback to the seeded template
            reg_id = next(iter(self.store.regulations))
        return self.get_regulation(reg_id)["document"]

    # ══════════════════════════════════════════════════════════════════════
    # STUDENTS + ENROLLMENTS (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    def list_students(self, q: str | None = None, program_id: str | None = None,
                      status: str | None = None) -> list[dict]:
        items = self.store.list_(self.store.students, program_id=program_id, status=status)
        if q:
            ql = q.lower()
            items = [s for s in items if ql in (s.get("student_number") or "").lower()
                     or ql in (s.get("full_name") or "").lower()]
        return items

    def get_student(self, id_: str) -> dict:
        s = self.store.get(self.store.students, id_)
        if not s:
            not_found("Student", id_)
        return s

    def create_student(self, body: dict) -> dict:
        if not body.get("student_number") or not body.get("user_id"):
            validation_error("academic.validation", "student_number and user_id are required")
        existing = [s for s in self.store.students.values()
                    if s["student_number"] == body["student_number"]]
        if existing:
            conflict("academic.conflict", f"student_number already exists: {body['student_number']}")
        return self.store.create(self.store.students, {
            "user_id": body["user_id"],
            "student_number": body["student_number"],
            "full_name": body.get("full_name"),
            "program_id": body.get("program_id"),
            "regulation_id": body.get("regulation_id"),
            "level": body.get("level"),
            "admission_semester_id": body.get("admission_semester_id"),
            "status": body.get("status", "active"),
            "advisor_staff_id": body.get("advisor_staff_id"),
        })

    def list_enrollments(self, student_id: str | None = None, section_id: str | None = None) -> list[dict]:
        items = list(self.store.enrollments.values())
        if student_id:
            items = [e for e in items if e["student_id"] == student_id]
        if section_id:
            items = [e for e in items if e["section_id"] == section_id]
        return items

    def enroll(self, body: dict) -> dict:
        student_id = body.get("student_id")
        section_id = body.get("section_id")
        if not student_id or not section_id:
            validation_error("academic.validation", "student_id and section_id are required")
        if student_id not in self.store.students:
            not_found("Student", student_id)
        if section_id not in self.store.sections:
            not_found("Section", section_id)
        # prevent double enrollment
        for e in self.store.enrollments.values():
            if e["student_id"] == student_id and e["section_id"] == section_id and e["status"] == "enrolled":
                conflict("academic.already_enrolled", "Student already enrolled in this section")
        return self.store.create(self.store.enrollments, {
            "student_id": student_id,
            "section_id": section_id,
            "attempt_number": body.get("attempt_number", 1),
            "status": "enrolled",
        })

    def drop_enrollment(self, enrollment_id: str) -> dict:
        e = self.store.get(self.store.enrollments, enrollment_id)
        if not e:
            not_found("Enrollment", enrollment_id)
        return self.store.update(self.store.enrollments, enrollment_id, {"status": "dropped"}) or e

    # ══════════════════════════════════════════════════════════════════════
    # COURSES + SECTIONS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    def list_courses(self, department_id: str | None = None) -> list[dict]:
        return self.store.list_(self.store.courses, department_id=department_id)

    def create_course(self, body: dict) -> dict:
        if not body.get("code") or not body.get("name") or body.get("credits") is None:
            validation_error("academic.validation", "code, name, credits are required")
        return self.store.create(self.store.courses, {
            "code": body["code"], "name": body["name"],
            "credits": body["credits"],
            "department_id": body.get("department_id"),
            "level": body.get("level"),
            "description": body.get("description"),
            "status": body.get("status", "active"),
        })

    def list_sections(self, course_id: str | None = None, semester_id: str | None = None) -> list[dict]:
        items = list(self.store.sections.values())
        if course_id:
            items = [s for s in items if s["course_id"] == course_id]
        if semester_id:
            items = [s for s in items if s["semester_id"] == semester_id]
        return items

    def create_section(self, body: dict) -> dict:
        if not body.get("course_id") or not body.get("semester_id") or not body.get("code"):
            validation_error("academic.validation", "course_id, semester_id, code are required")
        if body["course_id"] not in self.store.courses:
            not_found("Course", body["course_id"])
        if body["semester_id"] not in self.store.semesters:
            not_found("Semester", body["semester_id"])
        return self.store.create(self.store.sections, {
            "course_id": body["course_id"],
            "semester_id": body["semester_id"],
            "code": body["code"],
            "capacity": body.get("capacity", 40),
            "instructor_staff_id": body.get("instructor_staff_id"),
            "status": body.get("status", "open"),
        })

    def add_prerequisite(self, course_id: str, prerequisite_course_id: str) -> dict:
        if course_id not in self.store.courses:
            not_found("Course", course_id)
        if prerequisite_course_id not in self.store.courses:
            not_found("Course", prerequisite_course_id)
        row = {
            "id": None, "course_id": course_id,
            "prerequisite_course_id": prerequisite_course_id,
        }
        # store uses list for prerequisites
        from .store import _new_id
        row["id"] = _new_id()
        self.store.prerequisites.append(row)
        return row

    # ══════════════════════════════════════════════════════════════════════
    # GRADES (Person 2) + GPA read (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    def set_grade_components(self, section_id: str, components: list[dict]) -> list[dict]:
        if section_id not in self.store.sections:
            not_found("Section", section_id)
        # replace existing for section
        to_del = [k for k, v in self.store.grade_components.items() if v["section_id"] == section_id]
        for k in to_del:
            del self.store.grade_components[k]
        created = []
        for c in components:
            row = self.store.create(self.store.grade_components, {
                "section_id": section_id,
                "key": c["key"], "label": c.get("label", c["key"]),
                "weight": c["weight"], "max_score": c.get("max_score", 100),
            })
            created.append(row)
        return created

    def enter_score(self, enrollment_id: str, component_id: str, score: float, entered_by: str | None = None) -> dict:
        if enrollment_id not in self.store.enrollments:
            not_found("Enrollment", enrollment_id)
        if component_id not in self.store.grade_components:
            not_found("GradeComponent", component_id)
        # upsert by (enrollment, component)
        for sid, s in self.store.component_scores.items():
            if s["enrollment_id"] == enrollment_id and s["component_id"] == component_id:
                return self.store.update(self.store.component_scores, sid, {
                    "score": score, "entered_by": entered_by,
                }) or s
        return self.store.create(self.store.component_scores, {
            "enrollment_id": enrollment_id, "component_id": component_id,
            "score": score, "entered_by": entered_by,
        })

    def publish_grades(self, section_id: str) -> dict:
        """Compute final grade_records for all enrollments in section using calculation.py."""
        section = self.store.sections.get(section_id)
        if not section:
            not_found("Section", section_id)
        course = self.store.courses.get(section["course_id"], {})
        components = [c for c in self.store.grade_components.values() if c["section_id"] == section_id]
        if not components:
            validation_error("academic.grades.no_components", "No grade components defined for section")

        enrollments = [e for e in self.store.enrollments.values()
                       if e["section_id"] == section_id and e["status"] == "enrolled"]
        published = []
        for enr in enrollments:
            student = self.store.students.get(enr["student_id"], {})
            reg_doc = self.regulation_document_for(enr["student_id"])
            total = 0.0
            weight_sum = 0.0
            for comp in components:
                score_row = next(
                    (s for s in self.store.component_scores.values()
                     if s["enrollment_id"] == enr["id"] and s["component_id"] == comp["id"]),
                    None,
                )
                if score_row and score_row.get("score") is not None:
                    total += (float(score_row["score"]) / float(comp["max_score"])) * float(comp["weight"])
                    weight_sum += float(comp["weight"])
            if weight_sum <= 0:
                continue
            # normalize if weights don't sum to 100
            final_score = (total / weight_sum) * 100.0 if weight_sum != 100 else total
            letter_res = calculation.letter_for(reg_doc, score=final_score)
            # upsert grade_record
            existing = next(
                (g for g in self.store.grade_records.values() if g["enrollment_id"] == enr["id"]),
                None,
            )
            payload = {
                "enrollment_id": enr["id"],
                "total_score": round(final_score, 2),
                "letter": letter_res.letter,
                "grade_points": letter_res.points,
                "special_grade": None,
                "calculation_contract_version": calculation.CALCULATION_CONTRACT_VERSION,
                "status": "published",
            }
            if existing:
                gr = self.store.update(self.store.grade_records, existing["id"], payload)
            else:
                gr = self.store.create(self.store.grade_records, payload)
            published.append(gr)
        return {"section_id": section_id, "published_count": len(published), "records": published}

    def student_grades(self, student_id: str) -> dict:
        student = self.get_student(student_id)
        enrollments = [e for e in self.store.enrollments.values() if e["student_id"] == student_id]
        grades = []
        attempts = []
        for enr in enrollments:
            gr = next((g for g in self.store.grade_records.values() if g["enrollment_id"] == enr["id"]), None)
            section = self.store.sections.get(enr["section_id"], {})
            course = self.store.courses.get(section.get("course_id"), {})
            grades.append({
                "enrollment_id": enr["id"],
                "course_code": course.get("code"),
                "course_name": course.get("name"),
                "credits": course.get("credits"),
                "section_code": section.get("code"),
                "status": enr["status"],
                "grade": gr,
            })
            if gr and gr.get("status") == "published" and gr.get("total_score") is not None:
                attempts.append(calculation.CourseAttempt(
                    course_code=course.get("code") or "?",
                    credits=float(course.get("credits") or 0),
                    semester_code=self.store.semesters.get(section.get("semester_id"), {}).get("code") or "?",
                    score=float(gr["total_score"]),
                    attempt_number=enr.get("attempt_number", 1),
                ))
        reg_doc = self.regulation_document_for(student_id)
        gpa_result = calculation.calculate_gpa(reg_doc, attempts) if attempts else None
        return {
            "student_id": student_id,
            "grades": grades,
            "gpa": {
                "cgpa": gpa_result.gpa if gpa_result else None,
                "earned_credits": gpa_result.earned_credits if gpa_result else 0,
                "attempted_credits": gpa_result.attempted_credits if gpa_result else 0,
                "calculation_contract_version": calculation.CALCULATION_CONTRACT_VERSION,
            },
        }

    def student_gpa(self, student_id: str) -> dict:
        data = self.student_grades(student_id)
        return data["gpa"]

    # ══════════════════════════════════════════════════════════════════════
    # ATTENDANCE (Person 1)
    # ══════════════════════════════════════════════════════════════════════
    def create_attendance_session(self, body: dict) -> dict:
        section_id = body.get("section_id")
        if not section_id or section_id not in self.store.sections:
            not_found("Section", section_id or "")
        return self.store.create(self.store.attendance_sessions, {
            "section_id": section_id,
            "session_date": body.get("session_date"),
            "topic": body.get("topic"),
            "created_by": body.get("created_by"),
        })

    def record_attendance(self, session_id: str, records: list[dict]) -> list[dict]:
        if session_id not in self.store.attendance_sessions:
            not_found("AttendanceSession", session_id)
        out = []
        for r in records:
            row = self.store.create(self.store.attendance_records, {
                "session_id": session_id,
                "student_id": r["student_id"],
                "status": r.get("status", "present"),  # present|absent|late|excused
            })
            out.append(row)
        return out

    def attendance_summary(self, student_id: str, section_id: str | None = None) -> dict:
        sessions = list(self.store.attendance_sessions.values())
        if section_id:
            sessions = [s for s in sessions if s["section_id"] == section_id]
        session_ids = {s["id"] for s in sessions}
        records = [r for r in self.store.attendance_records.values()
                   if r["student_id"] == student_id and r["session_id"] in session_ids]
        total = len(records)
        absent = sum(1 for r in records if r["status"] == "absent")
        late = sum(1 for r in records if r["status"] == "late")
        excused = sum(1 for r in records if r["status"] == "excused")
        reg_doc = self.regulation_document_for(student_id)
        if "attendance" not in reg_doc:
            reg_doc = {**reg_doc, "attendance": {
                "warning_absence_pct": 15,
                "deprivation_absence_pct": 25,
                "late_counts_as": 0.5,
                "excused_counts": False,
            }}
        status_info = calculation.attendance_status(
            reg_doc, sessions_total=total, absences=absent, lates=late, excused=excused,
        )
        return {
            "student_id": student_id,
            "section_id": section_id,
            "sessions_counted": total,
            "absent_count": absent,
            "absence_pct": status_info.get("absence_pct"),
            "status": status_info.get("status"),
        }

    # ══════════════════════════════════════════════════════════════════════
    # ASSESSMENTS + MATERIALS + DOCUMENTS (Person 2)
    # ══════════════════════════════════════════════════════════════════════
    def create_assessment(self, body: dict) -> dict:
        if not body.get("section_id") or not body.get("title") or not body.get("type"):
            validation_error("academic.validation", "section_id, title, type are required")
        return self.store.create(self.store.assessments, {
            "section_id": body["section_id"],
            "title": body["title"],
            "type": body["type"],  # quiz|assignment|exam
            "max_score": body.get("max_score", 100),
            "due_at": body.get("due_at"),
            "status": body.get("status", "published"),
        })

    def submit_assessment(self, assessment_id: str, body: dict) -> dict:
        if assessment_id not in self.store.assessments:
            not_found("Assessment", assessment_id)
        return self.store.create(self.store.submissions, {
            "assessment_id": assessment_id,
            "student_id": body["student_id"],
            "content_ref": body.get("content_ref"),
            "score": body.get("score"),
            "status": "submitted",
        })

    def create_material(self, body: dict) -> dict:
        if not body.get("section_id") or not body.get("title"):
            validation_error("academic.validation", "section_id and title are required")
        return self.store.create(self.store.materials, {
            "section_id": body["section_id"],
            "title": body["title"],
            "kind": body.get("kind", "file"),  # file|link|note
            "url": body.get("url"),
            "uploaded_by": body.get("uploaded_by"),
        })

    def list_materials(self, section_id: str) -> list[dict]:
        return [m for m in self.store.materials.values() if m["section_id"] == section_id]

    def create_document_request(self, body: dict) -> dict:
        if not body.get("student_id") or not body.get("type"):
            validation_error("academic.validation", "student_id and type are required")
        return self.store.create(self.store.document_requests, {
            "student_id": body["student_id"],
            "type": body["type"],  # transcript|enrollment_letter|...
            "status": "pending",
            "notes": body.get("notes"),
        })

    def list_document_requests(self, student_id: str | None = None) -> list[dict]:
        items = list(self.store.document_requests.values())
        if student_id:
            items = [d for d in items if d["student_id"] == student_id]
        return items

    # ══════════════════════════════════════════════════════════════════════
    # FEATURE SOURCE (Team 2 integration — high priority)
    # ══════════════════════════════════════════════════════════════════════
    def get_feature_source(self, student_id: str) -> dict:
        student = self.get_student(student_id)
        reg_doc = self.regulation_document_for(student_id)
        # Build attempts from published grades
        grades_data = self.student_grades(student_id)
        attempts = []
        for g in grades_data["grades"]:
            gr = g.get("grade")
            if gr and gr.get("status") == "published" and gr.get("total_score") is not None:
                attempts.append({
                    "course_code": g.get("course_code") or "?",
                    "credits": float(g.get("credits") or 0),
                    "semester_code": "?",  # simplified
                    "score": float(gr["total_score"]),
                    "attempt_number": 1,
                })
        course_attempts = fs.attempts_from_rows(attempts)
        student_payload = {
            "id": student_id,
            "student_number": student.get("student_number"),
            "program_id": student.get("program_id"),
            "level": student.get("level"),
            "status": student.get("status"),
        }
        from datetime import datetime, timezone
        att = self.attendance_summary(student_id)
        return fs.build_feature_source(
            student=student_payload,
            regulation=reg_doc,
            completed=course_attempts,
            attendance={"absence_pct": att.get("absence_pct"), "status": att.get("status")},
            assessments={},
            current_semester=None,
            as_of=datetime.now(timezone.utc),
        )

    def batch_get_feature_sources(self, student_ids: list[str]) -> dict:
        items = []
        missing = []
        for sid in student_ids[:500]:
            try:
                items.append(self.get_feature_source(sid))
            except Exception:
                missing.append(sid)
        return {"items": items, "missing": missing}

    def project_gpa(self, student_id: str, hypothetical: list[dict], target_cgpa: float | None = None) -> dict:
        reg_doc = self.regulation_document_for(student_id)
        grades_data = self.student_grades(student_id)
        history = []
        for g in grades_data["grades"]:
            gr = g.get("grade")
            if gr and gr.get("status") == "published" and gr.get("total_score") is not None:
                history.append(calculation.CourseAttempt(
                    course_code=g.get("course_code") or "?",
                    credits=float(g.get("credits") or 0),
                    semester_code="?",
                    score=float(gr["total_score"]),
                ))
        hypo = [
            calculation.CourseAttempt(
                course_code=h.get("course_code", "HYP"),
                credits=float(h.get("credits", 3)),
                semester_code=h.get("semester_code", "CURRENT"),
                score=h.get("score"),
                special_grade=h.get("special_grade"),
            )
            for h in hypothetical
        ]
        return calculation.project_gpa(reg_doc, history, hypo, target_cgpa=target_cgpa)
