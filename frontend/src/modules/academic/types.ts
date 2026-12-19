/**
 * TEAM 1 — Academic types (frontend view of academic-api-contract.yaml).
 * Nullable fields are nullable on purpose: missing data is shown as "—",
 * never replaced by invented numbers.
 */
import type { Student as LegacyStudent } from '../../types';
export type Id = number | string;
/** GET /me/students — the caller's students across all their sections */
export type MyStudent = LegacyStudent & {
  student_number: string | null; course_code?: string; grade: number | null;
  attendance_rate: number | null; risk_level: 'Normal' | 'Low' | 'High' | 'Critical' | null;
};

export interface StudentSummary {
  id: Id; user_id?: Id; student_number: string | null; name: string | null; email: string | null;
  major: string | null; year: number | null; gpa: number | null;
  attendance_rate: number | null; enrolled_courses?: number;
  risk_level: 'Normal' | 'Low' | 'High' | 'Critical' | null;   // provided by Team 2 join
  risk_score: number | null; risk_trend: string | null; has_intervention?: boolean;
}
export interface StudentPage { total: number; page: number; page_size: number; total_pages: number; students: StudentSummary[] }

export interface AcademicRecord { student_id: Id; program: string | null; level: number | null; cgpa: number | null; earned_credits: number; standing: string | null }
export interface GradeRecord { course_code: string; course_name: string; semester: string; component: string; score: number | null; max_score: number; weight: number | null }
export interface GpaSummary { student_id: Id; gpa: number | null; cgpa: number | null; scale: number; regulation_id: string | null; calculated_at: string }
export interface Transcript { student_id: Id; semesters: Array<{ semester: string; gpa: number | null; courses: Array<{ code: string; name: string; credits: number; grade: string | null; points: number | null }> }> }
export interface SemesterGpa { semester: string; gpa: number | null; credits: number | null }

export interface StudentDashboard {
  student: { id: Id; name: string; student_number: string | null; major: string | null; year: number | null; gpa: number | null; email: string };
  risk: { level: string; probability: number; trend: string } | null;
  enrollments: Array<{ course_id: Id; code: string; name: string; grade: number | null; semester: string | null }>;
  attendance_rate: number;
  unread_notifications: number;
  active_interventions: number;
}

export interface ScheduleEvent { day: string; start: string; end: string; course_code: string; course_name: string; room: string | null; kind: 'lecture' | 'section' | 'lab' | 'exam' }
export interface TeachingScheduleEvent { day: string; time: string; label: string; room: string | null; type: 'section' | 'lecture' | 'office' | 'extra' }
export interface ExamScheduleItem { id: Id; course_code: string; course_name: string; type: string; date: string; start: string | null; duration_minutes: number | null; room: string | null; seat: string | null; status: 'upcoming' | 'completed'; score?: number | null; max_score?: number | null }
export interface StudentAssessment { id: Id; title: string; course_code: string; due_at: string | null; duration_minutes: number | null; status: 'upcoming' | 'available' | 'completed'; score: number | null; max_score: number | null }
export interface PracticeQuestion { id: Id; text: string; options: string[]; correct_index: number }

export interface CourseDetail { id: Id; code: string; name: string; description: string | null; credits: number; semester: string | null; year: number | null; professor_id: Id | null; enrolled: number }
export interface CourseCreate { code: string; name: string; credits: number; semester_id?: string; description?: string; department_id?: Id }
export interface CourseStudent { id: Id; name: string; student_number: string | null; email?: string | null; course_code?: string; grade: number | null; attendance_rate: number | null; risk_level?: StudentSummary['risk_level'] }
export interface CourseModule { id: Id; title: string; week: number | null; order: number; files: Array<{ id: Id; name: string; type: string; size_bytes: number | null; uploaded_at: string }> }
export interface Assessment { id: Id; title: string; type: 'quiz' | 'midterm' | 'final' | 'assignment' | 'project' | 'lab'; weight: number | null; due_at: string | null; max_score: number; status: string; submissions?: number }
export interface GradebookRow { student_id: Id; student_name: string; components: Record<string, number | null>; total: number | null; letter: string | null }
export interface GradeBucket { range: string; count: number }
export interface OpenSection { id: Id; course_code: string; course_name: string; credits: number; instructor: string | null; schedule: string | null; seats_available: number | null; prerequisites_met: boolean | null }
export interface Enrollment { id: Id; student_id: Id; section_id: Id; status: string; final_grade?: number | null }
export interface SectionCreate { course_id: Id; name: string; schedule?: Record<string, string>; room?: string; capacity?: number; ta_id?: Id }

export interface ProfessorDashboard {
  professor: { id: Id; name: string; department: string | null; title: string | null };
  courses: Array<{ id: Id; code: string; name: string; semester: string | null; year: number | null; credits: number | null; enrolled: number }>;
  total_students: number; at_risk: number; avg_gpa: number; attendance_rate: number;
  recent_quizzes: Array<{ id: Id; title: string; course_id: Id; status: string }>;
}
export interface CoursePerformance { course_id: Id; code: string; average: number | null; highest: number | null; lowest: number | null; pass_rate: number | null; attendance_rate: number | null }
export interface TeachingAssistant { id: Id; user_id: Id; name: string; email: string; sections: Array<{ id: Id; name: string; course_code: string }>; tasks_open?: number }

export interface AttendanceSession { id: Id; course_id: Id; course_code: string; date: string; topic: string | null; present: number; absent: number; late: number; total: number }
export interface AttendanceRecord { student_id: Id; student_name: string; student_number: string | null; status: 'present' | 'absent' | 'late' | 'excused' | null }
export interface AttendanceRecordInput { student_id: Id; status: 'present' | 'absent' | 'late' | 'excused' }

export interface Quiz { id: Id; title: string; course_id: Id; duration_minutes: number | null; attempts_limit: number | null; status: string; created_at: string }
export interface QuizSubmission { id: Id; quiz_id: Id; student_id: Id; score: number | null; max_score: number | null; submitted_at: string; attempt_number: number }
export interface QuizCreate { title: string; course_id: number; duration_minutes: number; attempts_limit?: number; questions?: unknown[] }

// ── TA workspace (shape returned by /analytics/ta-full-dashboard) ─────────
export interface TAStudent {
  id: Id; name: string; studentId: string | null; section: string | null;
  absences: number; absencePct: number; labGrade: number | null;
  quiz1: number | null; quiz2: number | null;
  status: 'good' | 'warning' | 'ban'; notes: string;
}
export interface TADashboard {
  ta_name: string; total_students: number; at_risk_count: number; ban_risk_count: number;
  avg_grade: number | null; students: TAStudent[]; alerts: TAStudent[];
  week_data: Array<{ week: string; week_start: string | null; rate: number | null }>;
}
export interface TASection { id: Id; name: string; course: string; day: string | null; time: string | null; room: string | null; capacity: number | null; enrolled: number }
export interface TAReport {
  week_label: string; week_start: string | null; attendance_rate: number | null; avg_grade: number | null;
  problem_count: number; problem_students: Array<{ id: Id; name: string; labGrade: number }>;
  trend: Array<{ week: string; avg_grade: number | null }>; notes: string;
}
export interface CourseMaterial { id: Id; title: string; week: number | null; type: 'pdf' | 'video' | 'other'; uploaded_at: string; url?: string }

export interface DepartmentSummary { id?: Id; name: string; code?: string; students?: number; avg_gpa?: number | null; at_risk?: number; attendance_rate?: number | null }
export interface DocumentRequest { id: Id; category: 'document' | 'administrative'; type: string; status: 'submitted' | 'in_review' | 'approved' | 'rejected' | 'ready'; submitted_at: string; updated_at: string | null; notes: string | null }
export interface ReportTemplate { id: string; name: string; description: string; formats: Array<'pdf' | 'xlsx' | 'csv'> }

// ── Team1 structure entities (additive; do not redefine existing interfaces) ─
export interface Faculty {
  id: string;
  name: string;
  code?: string;
  created_at?: string;
}

/** Team1 department row from GET /departments (distinct from DepartmentSummary analytics shape) */
export interface Department {
  id: string;
  name: string;
  code?: string;
  faculty_id?: string;
  short_name?: string;
}

export interface Program {
  id: string;
  name: string;
  code?: string;
  department_id?: string;
  degree_level?: string;
}

export interface AcademicYear {
  id: string;
  label: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}

export interface Semester {
  id: string;
  name: string;
  academic_year_id?: string;
  term?: string;
  is_current?: boolean;
}

export interface AcademicRegulation {
  id: string;
  name: string;
  program_id?: string;
  document?: Record<string, unknown>;
  version?: string;
}
