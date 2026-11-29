/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/AdminQuizzes.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const initialQuizzes = [
  {
    id: 'q1',
    title: 'Advanced Algorithms Quiz #3',
    course: 'CS301',
    status: 'Published',
    students: 120,
    avgScore: 78.5,
    duration: 60,
    attempts: 2,
    startDate: '2025-04-25',
    endDate: '2025-04-30',
    submissions: 118,
  },
  {
    id: 'q2',
    title: 'Linear Algebra Midterm',
    course: 'MATH201',
    status: 'Published',
    students: 95,
    avgScore: 72.3,
    duration: 90,
    attempts: 1,
    startDate: '2025-05-05',
    endDate: '2025-05-05',
    submissions: 92,
  },
  {
    id: 'q3',
    title: 'Chemistry Lab Assessment',
    course: 'CHEM101',
    status: 'Draft',
    students: 110,
    avgScore: 0,
    duration: 45,
    attempts: 3,
    startDate: '2025-05-10',
    endDate: '2025-05-12',
    submissions: 0,
  },
  {
    id: 'q4',
    title: 'Physics Concepts Quiz',
    course: 'PHYS401',
    status: 'Published',
    students: 65,
    avgScore: 81.2,
    duration: 75,
    attempts: 2,
    startDate: '2025-04-20',
    endDate: '2025-04-27',
    submissions: 64,
  },
  {
    id: 'q5',
    title: 'Biology Fundamentals',
    course: 'BIO301',
    status: 'Archived',
    students: 88,
    avgScore: 79.8,
    duration: 60,
    attempts: 1,
    startDate: '2025-03-15',
    endDate: '2025-03-20',
    submissions: 88,
  },
];

