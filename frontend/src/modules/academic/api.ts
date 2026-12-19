/**
 * TEAM 1 — Academic Management · frontend service layer
 * ─────────────────────────────────────────────────────────────────────────────
 * Contract: team-handoffs/team-1-academic/OUTPUT/academic-api-contract.yaml
 *
 * Every function here maps to ONE contract operation. Where the backend
 * already has a working endpoint the function calls it (marked IMPLEMENTED,
 * sometimes via a legacy path); otherwise it calls the target contract path
 * (marked CONTRACT) and the UI shows a "not connected yet" state until Team 1
 * ships it. No function returns fabricated data.
 */
import { apiFetch, ApiError, BASE_URL, TOKEN_KEY } from '../../lib/api';
import type * as T from './types';

const qs = (p?: Record<string, unknown>) => {
  if (!p) return '';
  const e = Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return e.length ? '?' + new URLSearchParams(e.map(([k, v]) => [k, String(v)])).toString() : '';
};
const post = <R>(path: string, body: unknown) => apiFetch<R>(path, { method: 'POST', body: JSON.stringify(body) });
const put  = <R>(path: string, body: unknown) => apiFetch<R>(path, { method: 'PUT',  body: JSON.stringify(body) });

export const AcademicAPI = {
  // ── Students ──────────────────────────────────────────────────────────────
  students: {
    /** IMPLEMENTED (legacy path GET /analytics/students). Target: GET /students */
    list: (p?: { page?: number; page_size?: number; search?: string; major?: string; risk_level?: string }) =>
      apiFetch<T.StudentPage>(`/analytics/students${qs(p)}`),
    /** CONTRACT GET /students/{id}/academic-record */
    academicRecord: (id: number | string) => apiFetch<T.AcademicRecord>(`/students/${id}/academic-record`),
    /** CONTRACT GET /students/{id}/grades */
    grades: (id: number | string) => apiFetch<T.GradeRecord[]>(`/students/${id}/grades`),
    /** CONTRACT GET /students/{id}/gpa  — single source of GPA/CGPA truth */
    gpa: (id: number | string) => apiFetch<T.GpaSummary>(`/students/${id}/gpa`),
    /** CONTRACT GET /students/{id}/transcript */
    transcript: (id: number | string) => apiFetch<T.Transcript>(`/students/${id}/transcript`),
  },

  // ── Current student self-service ─────────────────────────────────────────
  me: {
    /** IMPLEMENTED GET /analytics/student-dashboard (role=student) */
    dashboard: () => apiFetch<T.StudentDashboard>('/analytics/student-dashboard'),
    /** CONTRACT GET /me/gpa-history — per-semester GPA */
    gpaHistory: () => apiFetch<T.SemesterGpa[]>('/me/gpa-history'),
    /** CONTRACT GET /me/schedule — timetable of enrolled sections */
    schedule: () => apiFetch<T.ScheduleEvent[]>('/me/schedule'),
    /** CONTRACT GET /me/exams — upcoming exams for the student */
    exams: () => apiFetch<T.ExamScheduleItem[]>('/me/exams'),
    /** CONTRACT GET /me/assessments — quizzes/assessments available or taken */
    assessments: () => apiFetch<T.StudentAssessment[]>('/me/assessments'),
    /** CONTRACT GET /me/teaching-schedule (TA / professor) */
    teachingSchedule: () => apiFetch<T.TeachingScheduleEvent[]>('/me/teaching-schedule'),
  },

  // ── Courses & sections ───────────────────────────────────────────────────
  courses: {
    /** IMPLEMENTED (legacy) GET /analytics/courses */
    analytics: (p?: Record<string, unknown>) => apiFetch<unknown>(`/analytics/courses${qs(p)}`),
    /** CONTRACT GET /courses/{id} */
    get: (id: number | string) => apiFetch<T.CourseDetail>(`/courses/${id}`),
    /** CONTRACT GET /courses/{id}/students */
    students: (id: number | string) => apiFetch<T.CourseStudent[]>(`/courses/${id}/students`),
    /** CONTRACT GET /courses/{id}/modules */
    modules: (id: number | string) => apiFetch<T.CourseModule[]>(`/courses/${id}/modules`),
    /** CONTRACT GET /courses/{id}/assessments */
    assessments: (id: number | string) => apiFetch<T.Assessment[]>(`/courses/${id}/assessments`),
    /** CONTRACT GET /courses/{id}/gradebook */
    gradebook: (id: number | string) => apiFetch<T.GradebookRow[]>(`/courses/${id}/gradebook`),
    /** CONTRACT GET /courses/{id}/grade-distribution */
    gradeDistribution: (id: number | string) => apiFetch<T.GradeBucket[]>(`/courses/${id}/grade-distribution`),
    /** CONTRACT POST /courses */
    create: (body: T.CourseCreate) => post<T.CourseDetail>('/courses', body),
  },
  sections: {
    /** CONTRACT GET /sections?open=true — sections open for registration */
    openForRegistration: () => apiFetch<T.OpenSection[]>('/sections?open=true'),
    /** Team1 GET /sections — list sections (optional course_id / semester_id) */
    list: (p?: { course_id?: string; semester_id?: string }) =>
      apiFetch<{ items: T.TASection[]; total: number } | T.TASection[]>(`/sections${qs(p)}`).then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    /** CONTRACT POST /enrollments */
    enroll: (section_id: string | number) => post<T.Enrollment>('/enrollments', { section_id }),
    /** CONTRACT POST /sections */
    create: (body: T.SectionCreate) => post<T.TASection>('/sections', body),
    /** CONTRACT GET /sections/{id}/materials */
    materials: (id: string | number) => apiFetch<T.CourseMaterial[]>(`/sections/${id}/materials`),
  },

  materials: {
    /** CONTRACT GET /materials?mine=true — materials for the caller's sections */
    mine: () => apiFetch<T.CourseMaterial[]>('/materials?mine=true'),
    /** CONTRACT POST /materials (multipart/form-data: file, title, week, type, section_id) */
    upload: (form: FormData) => {
      const token = localStorage.getItem(TOKEN_KEY);
      return fetch(`${BASE_URL}/materials`, {
        method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then(async r => {
        if (!r.ok) {
          let msg = `HTTP ${r.status}`;
          try { const b = await r.json(); if (typeof b?.detail === 'string') msg = b.detail; } catch { /* ignore */ }
          throw new ApiError(msg, r.status, 'POST', '/materials');
        }
        return r.json() as Promise<T.CourseMaterial>;
      });
    },
    /** CONTRACT DELETE /materials/{id} */
    remove: (id: string | number) => apiFetch<void>(`/materials/${id}`, { method: 'DELETE' }),
  },

  // ── Professor workspace ──────────────────────────────────────────────────
  professor: {
    /** IMPLEMENTED GET /analytics/professor-dashboard (role=professor) */
    dashboard: () => apiFetch<T.ProfessorDashboard>('/analytics/professor-dashboard'),
    /** CONTRACT GET /me/students — students across the professor's sections */
    students: () => apiFetch<T.MyStudent[]>('/me/students'),
    /** CONTRACT GET /me/teaching-assistants */
    teachingAssistants: () => apiFetch<T.TeachingAssistant[]>('/me/teaching-assistants'),
    /** CONTRACT GET /me/course-performance — per-course pass rate & average */
    coursePerformance: () => apiFetch<T.CoursePerformance[]>('/me/course-performance'),
  },

  // ── Attendance ───────────────────────────────────────────────────────────
  attendance: {
    /** IMPLEMENTED (legacy) GET /analytics/attendance-summary */
    summary: () => apiFetch<unknown>('/analytics/attendance-summary'),
    /** CONTRACT GET /attendance/sessions?course_id= */
    sessions: (course_id?: number | string) => apiFetch<T.AttendanceSession[]>(`/attendance/sessions${qs({ course_id })}`),
    /** CONTRACT GET /attendance/sessions/{id}/records */
    sessionRecords: (session_id: number | string) => apiFetch<T.AttendanceRecord[]>(`/attendance/sessions/${session_id}/records`),
    /** CONTRACT PUT /attendance/sessions/{id}/records */
    saveSessionRecords: (session_id: number | string, records: T.AttendanceRecordInput[]) =>
      put<{ saved: number }>(`/attendance/sessions/${session_id}/records`, { records }),
  },

  // ── Assessments / quizzes (academic assessments) ─────────────────────────
  quizzes: {
    /** IMPLEMENTED (legacy path GET /ai/quizzes — moves to /assessments) */
    list: (course_id?: number) => apiFetch<T.Quiz[]>(`/ai/quizzes/${qs({ course_id })}`),
    /** IMPLEMENTED GET /ai/quizzes/{id}/submissions */
    submissions: (id: number) => apiFetch<T.QuizSubmission[]>(`/ai/quizzes/${id}/submissions`),
    /** IMPLEMENTED POST /ai/quizzes */
    create: (body: T.QuizCreate) => post<T.Quiz>('/ai/quizzes/', body),
    /** CONTRACT GET /assessments/{id}/practice-questions */
    practiceQuestions: (id: number | string) => apiFetch<T.PracticeQuestion[]>(`/assessments/${id}/practice-questions`),
  },

  // ── Exams (dean-level analytics) ─────────────────────────────────────────
  exams: {
    /** IMPLEMENTED GET /analytics/exam-analytics */
    analytics: () => apiFetch<unknown>('/analytics/exam-analytics'),
  },

  // ── Teaching-assistant workspace (all IMPLEMENTED via legacy paths) ──────
  ta: {
    dashboard: () => apiFetch<T.TADashboard>('/analytics/ta-full-dashboard'),
    sections: () => apiFetch<{ sections: T.TASection[] }>('/analytics/ta-sections').then(r => r.sections),
    saveAttendance: (records: { student_id: number; present: boolean; course_id?: number }[], date: string, course_id?: number) =>
      post<{ success: boolean; saved?: number }>('/analytics/ta-attendance', { records, date, course_id }),
    saveGrades: (records: { student_id: number; grade: number; course_id?: number }[]) =>
      post<{ success: boolean; saved?: number }>('/analytics/ta-grades', { records }),
    report: (weeksBack = 0) => apiFetch<T.TAReport>(`/analytics/ta-report?weeks_back=${weeksBack}`),
  },

  // ── Organisation structure ───────────────────────────────────────────────
  org: {
    /** IMPLEMENTED (legacy) GET /analytics/departments */
    departments: () => apiFetch<T.DepartmentSummary[] | { departments: T.DepartmentSummary[] }>('/analytics/departments'),
  },

  // ── Student document & administrative requests ───────────────────────────
  requests: {
    /** CONTRACT GET /document-requests?mine=true */
    mine: () => apiFetch<T.DocumentRequest[]>('/document-requests?mine=true'),
    /** CONTRACT POST /document-requests */
    create: (body: { category: 'document' | 'administrative'; type: string; notes?: string }) =>
      post<T.DocumentRequest>('/document-requests', body),
  },

  // ── Academic reports ─────────────────────────────────────────────────────
  reports: {
    /** CONTRACT GET /academic/reports/templates */
    templates: () => apiFetch<T.ReportTemplate[]>('/academic/reports/templates'),
    /** CONTRACT POST /academic/reports — returns an export job (Team 3 infra) */
    generate: (template_id: string, params: Record<string, unknown>) =>
      post<{ export_job_id: string }>('/academic/reports', { template_id, params }),
  },

  // ── Team1 Academic module (new router under /api/v1) ─────────────────────
  // Additive only — does not replace professor/ta/quizzes/legacy paths above.
  structure: {
    listFaculties: () =>
      apiFetch<{ items: T.Faculty[]; total: number } | T.Faculty[]>('/faculties').then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    createFaculty: (body: Partial<T.Faculty>) => post<T.Faculty>('/faculties', body),
    listDepartments: (p?: { faculty_id?: string }) =>
      apiFetch<{ items: T.Department[]; total: number } | T.Department[]>(`/departments${qs(p)}`).then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    createDepartment: (body: Partial<T.Department>) => post<T.Department>('/departments', body),
    listPrograms: (p?: { department_id?: string }) =>
      apiFetch<{ items: T.Program[]; total: number } | T.Program[]>(`/programs${qs(p)}`).then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    createProgram: (body: Partial<T.Program>) => post<T.Program>('/programs', body),
    listAcademicYears: () =>
      apiFetch<{ items: T.AcademicYear[]; total: number } | T.AcademicYear[]>('/academic-years').then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    createAcademicYear: (body: Partial<T.AcademicYear>) => post<T.AcademicYear>('/academic-years', body),
    listSemesters: (p?: { academic_year_id?: string }) =>
      apiFetch<{ items: T.Semester[]; total: number } | T.Semester[]>(`/semesters${qs(p)}`).then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    createSemester: (body: Partial<T.Semester>) => post<T.Semester>('/semesters', body),
  },

  regulations: {
    list: () =>
      apiFetch<{ items: T.AcademicRegulation[]; total: number } | T.AcademicRegulation[]>('/academic/regulations').then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    get: (id: string) => apiFetch<T.AcademicRegulation>(`/academic/regulations/${id}`),
    create: (body: Partial<T.AcademicRegulation>) => post<T.AcademicRegulation>('/academic/regulations', body),
  },

  featureSource: {
    get: (studentId: string) => apiFetch<unknown>(`/academic/feature-sources/${studentId}`),
    batchGet: (student_ids: string[]) => post<unknown>('/academic/feature-sources:batchGet', { student_ids }),
  },

  calculations: {
    contractVersion: () => apiFetch<{ name: string; version: string }>('/academic/calculations/contract'),
    gpaProjection: (body: {
      student_id: string;
      hypothetical: { course_code: string; credits: number; score: number }[];
      target_cgpa?: number;
    }) => post<unknown>('/academic/calculations/gpa-projection', body),
  },

  /** Team1 publish grades helper (section gradebook) */
  grades: {
    enterScores: (enrollmentId: string, scores: Record<string, number>) =>
      post<unknown>(`/enrollments/${enrollmentId}/scores`, { scores }),
    publish: (sectionId: string) => post<unknown>(`/sections/${sectionId}/publish-grades`, {}),
  },

  enrollments: {
    list: (p?: { student_id?: string; section_id?: string }) =>
      apiFetch<{ items: T.Enrollment[]; total: number } | T.Enrollment[]>(`/enrollments${qs(p)}`).then((d: any) =>
        Array.isArray(d) ? { items: d, total: d.length } : { items: d.items ?? [], total: d.total ?? 0 },
      ),
    create: (body: { student_id: string; section_id: string }) => post<T.Enrollment>('/enrollments', body),
  },
};
