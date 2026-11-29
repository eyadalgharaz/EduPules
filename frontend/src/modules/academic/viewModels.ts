/**
 * Team 1 · Academic — page view models (generated from the shapes the existing pages render).
 * These ARE the response schemas of the matching contract operations in
 * team-handoffs/team-1-academic/OUTPUT/academic-api-contract.yaml.
 * Optional UI-only fields (color, avatarBg …) are never sent by the API; the
 * service layer assigns them client-side.
 */

export interface DegreeProgressCategoriesCredits {
  required: number;
  completed: number;
  inProgress: number;
}

export interface DegreeProgressCategoriesCourses {
  code: string;
  name: string;
  credits: number;
  status: string;
  grade: string | null;
  semester: string | null;
}

export interface DegreeProgressCategories {
  name: string;
  credits: DegreeProgressCategoriesCredits;
  courses: DegreeProgressCategoriesCourses[];
}

export interface DegreeProgress {
  totalCredits: number;
  completedCredits: number;
  inProgressCredits: number;
  categories: DegreeProgressCategories[];
}

export interface SemesterGpaPoint {
  semester: string;
  gpa: number;
}

export interface StudentCurrentCourseSchedule {
  day: string;
  time: string;
  type: string;
  room: string;
}

export interface StudentCurrentCourse {
  code: string;
  name: string;
  credits: number;
  professor: string;
  section: string;
  schedule: StudentCurrentCourseSchedule[];
  attendance: number;
  grade: number;
  quizzes: number;
  assignments: number;
  color?: string;
}

export interface OpenSectionView {
  code: string;
  name: string;
  credits: number;
  professor: string;
  seats: number;
  prereqs: string[];
  hasPrereq: boolean;
}

export interface CourseMaterialItem {
  type: string;
  name: string;
  size: string;
  date: string;
}

export type CourseMaterialItemMap = Record<string, CourseMaterialItem[]>;

export interface ScheduleBlock {
  day: string;
  start: number;
  duration: number;
  code: string;
  name: string;
  room: string;
  type: string;
  color?: string;
}

export interface StudentExamView {
  course: string;
  name: string;
  type: string;
  date: string;
  time: string;
  duration: number;
  hall: string;
  seat: string;
  floor: string;
  building: string;
  status: string;
}

export interface QuizHistoryItem {
  id: string;
  course: string;
  title: string;
  score: number;
  max: number;
  date: string;
  time: string;
  status: string;
}

export interface UpcomingQuizItem {
  course: string;
  title: string;
  date: string;
  time: string;
  duration: number;
  room: string;
}

export interface PracticeQuestionView {
  id: number;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface DocumentRequestView {
  id: string;
  type: string;
  status: string;
  requested: string;
  completed: string | null;
  note: string;
}

export interface AdminRequestView {
  id: string;
  type: string;
  status: string;
  submitted: string;
  updated: string;
  priority: string;
}

export interface StudentProfileViewPersonal {
  fullName: string;
  arabicName: string;
  nationalId: string;
  dob: string;
  nationality: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
}

export interface StudentProfileViewAcademic {
  studentId: string;
  major: string;
  faculty: string;
  year: string;
  enrollment: string;
  advisor: string;
  creditHours: string;
  gpa: string;
  status: string;
}

export interface StudentProfileViewEmergency {
  name: string;
  relation: string;
  phone: string;
  email: string;
}

export interface StudentProfileView {
  personal: StudentProfileViewPersonal;
  academic: StudentProfileViewAcademic;
  emergency: StudentProfileViewEmergency;
}
