/**
 * TEAM 1 — Course workspace endpoints used by the professor pages.
 * Contract: team-handoffs/team-1-academic/OUTPUT/academic-api-contract.yaml
 * All CONTRACT unless marked IMPLEMENTED. No fabricated data.
 */
import { apiFetch } from '../../lib/api';
import type { ProfCourse, CourseModule, Assessment, Assignment, GradebookEntry, Announcement } from './professorTypes';

export interface CourseRosterEntry { id: string; name: string; email: string; gpa: number | null; attendance: number | null; risk: string | null }
export interface CourseStat { course: string; enrolled: number; avgGrade: number | null; passRate: number | null }
export interface GradeBucketView { grade: string; count: number }
export interface TeachingAssistantView {
  id: string; name: string; email: string; avatar?: string; sections: string[];
  courses: string[]; tasks: Array<{ id: string; title: string; done: boolean; due?: string }>;
  permissions: { grading: boolean; attendance: boolean; announcements: boolean; materials: boolean };
  joinedAt: string;
}

const COURSE_COLORS = ['bg-red-600', 'bg-blue-600', 'bg-emerald-600', 'bg-orange-500', 'bg-purple-600', 'bg-amber-500'];

export const CourseViews = {
  /** CONTRACT GET /me/teaching-courses — the professor's course workspaces */
  myCourses: () => apiFetch<ProfCourse[]>('/me/teaching-courses')
    .then(cs => cs.map((c, i) => ({ ...c, color: c.color ?? COURSE_COLORS[i % COURSE_COLORS.length], coverIcon: c.coverIcon ?? '📚' }))),
  /** CONTRACT GET /me/teaching-courses/stats */
  myCourseStats: () => apiFetch<CourseStat[]>('/me/teaching-courses/stats'),
  /** CONTRACT GET /me/teaching-courses/grade-distribution */
  myGradeDistribution: () => apiFetch<GradeBucketView[]>('/me/teaching-courses/grade-distribution'),

  modules: (courseId: string) => apiFetch<CourseModule[]>(`/courses/${courseId}/modules`),
  roster: (courseId: string) => apiFetch<CourseRosterEntry[]>(`/courses/${courseId}/students`),
  assessments: (courseId: string) => apiFetch<Assessment[]>(`/courses/${courseId}/assessments`),
  gradebook: (courseId: string) => apiFetch<GradebookEntry[]>(`/courses/${courseId}/gradebook`),
  assignments: (courseId: string) => apiFetch<Assignment[]>(`/courses/${courseId}/assignments`),
  /** Team 3 — announcements scoped to a course */
  announcements: (courseId: string) => apiFetch<Announcement[]>(`/announcements?course_id=${encodeURIComponent(courseId)}`),

  /** CONTRACT GET /me/teaching-assistants */
  myTeachingAssistants: () => apiFetch<TeachingAssistantView[]>('/me/teaching-assistants'),
};
