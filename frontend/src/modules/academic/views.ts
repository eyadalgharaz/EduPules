/**
 * Team 1 · Academic — page-level read endpoints (CONTRACT unless noted).
 * Contract: team-handoffs/team-1-academic/OUTPUT/academic-api-contract.yaml
 * Each call hits the real API; nothing here returns fabricated data.
 */
import { apiFetch } from '../../lib/api';
import type * as VM from './viewModels';

const PALETTE = ['border-red-500', 'border-blue-500', 'border-emerald-500', 'border-orange-500', 'border-purple-500', 'border-amber-500'];
const CHIP = ['bg-red-100 border-red-400 text-red-800 dark:bg-red-900/30 dark:text-red-300', 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', 'bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', 'bg-orange-100 border-orange-400 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300', 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'];
/** Assign display colours client-side (colours are not part of any API contract). */
export function withColors<T extends { color?: string }>(items: T[], kind: 'border' | 'chip' = 'border', key?: (t: T) => string): T[] {
  const pal = kind === 'border' ? PALETTE : CHIP; const idx = new Map<string, number>();
  return items.map((t, i) => {
    const k = key ? key(t) : String(i);
    if (!idx.has(k)) idx.set(k, idx.size);
    return { ...t, color: t.color ?? pal[idx.get(k)! % pal.length] };
  });
}

export const AcademicViews = {
  /** CONTRACT GET /me/degree-progress */
  degreeProgress: () => apiFetch<VM.DegreeProgress>('/me/degree-progress'),
  /** CONTRACT GET /me/gpa-history */
  gpaHistory: () => apiFetch<VM.SemesterGpaPoint[]>('/me/gpa-history'),
  /** CONTRACT GET /me/courses */
  myCourses: () => apiFetch<VM.StudentCurrentCourse[]>('/me/courses').then(x => withColors(x)),
  /** CONTRACT GET /sections?open=true */
  openSections: () => apiFetch<VM.OpenSectionView[]>('/sections?open=true'),
  /** CONTRACT GET /me/course-materials */
  myCourseMaterials: () => apiFetch<VM.CourseMaterialItemMap>('/me/course-materials'),
  /** CONTRACT GET /me/schedule */
  mySchedule: () => apiFetch<VM.ScheduleBlock[]>('/me/schedule').then(x => withColors(x, 'chip', e => e.code)),
  /** CONTRACT GET /me/exams */
  myExams: () => apiFetch<VM.StudentExamView[]>('/me/exams'),
  /** CONTRACT GET /me/assessments?status=completed */
  myCompletedAssessments: () => apiFetch<VM.QuizHistoryItem[]>('/me/assessments?status=completed'),
  /** CONTRACT GET /me/assessments?status=upcoming */
  myUpcomingAssessments: () => apiFetch<VM.UpcomingQuizItem[]>('/me/assessments?status=upcoming'),
  /** CONTRACT GET /me/practice-questions */
  myPracticeQuestions: () => apiFetch<VM.PracticeQuestionView[]>('/me/practice-questions'),
  /** CONTRACT GET /document-requests?category=document */
  myDocumentRequests: () => apiFetch<VM.DocumentRequestView[]>('/document-requests?category=document'),
  /** CONTRACT GET /document-requests?category=administrative */
  myAdministrativeRequests: () => apiFetch<VM.AdminRequestView[]>('/document-requests?category=administrative'),
  /** CONTRACT GET /students/me/profile */
  myProfile: () => apiFetch<VM.StudentProfileView>('/students/me/profile'),
};
