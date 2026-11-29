/**
 * TEAM 1 — Professor workspace types (moved out of lib/professorMockData.ts so
 * production code no longer imports a mock module). These are the response
 * schemas of the course-workspace operations in academic-api-contract.yaml.
 * `color` / `coverIcon` on ProfCourse are presentation hints chosen client-side.
 */

export interface ProfCourse {
  id: string;
  code: string;
  name: string;
  description: string;
  credits: number;
  semester: string;
  year: number;
  color?: string;
  coverIcon?: string;
  enrolled: number;
  gradeBreakdown: { midterm: number; assignments: number; quizzes: number; final: number };
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  week: number;
  files: CourseFile[];
}

export interface CourseFile {
  id: string;
  moduleId: string;
  name: string;
  type: 'pdf' | 'ppt' | 'video' | 'doc';
  size: string;
  uploadedAt: string;
}

export interface Assessment {
  id: string;
  courseId: string;
  title: string;
  type: 'quiz' | 'exam' | 'assignment';
  status: 'draft' | 'published' | 'closed';
  deadline: string;
  duration?: number;
  attempts?: number;
  totalPoints: number;
  submissions: number;
  avgScore?: number;
  questions?: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer' | 'matching' | 'code';
  text: string;
  options?: string[];
  correctAnswer?: string | string[];
  matchPairs?: { left: string; right: string }[];
  points: number;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  deadline: string;
  submissionType: 'individual' | 'group';
  maxFileSizeMB: number;
  totalPoints: number;
  submissions: AssignmentSubmission[];
}

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  studentName: string;
  submittedAt?: string;
  status: 'submitted' | 'late' | 'missing';
  score?: number;
  feedback?: string;
  fileName?: string;
}

export interface GradebookEntry {
  studentId: string;
  studentName: string;
  email: string;
  scores: Record<string, number | null>;
  total: number;
  letterGrade: string;
}

export interface Announcement {
  id: string;
  courseId: string;
  title: string;
  body: string;
  createdAt: string;
  hasAttachment: boolean;
}

