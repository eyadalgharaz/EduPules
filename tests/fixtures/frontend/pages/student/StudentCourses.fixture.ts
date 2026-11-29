/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentCourses.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const currentCourses = [
  {
    code: 'CS301', name: 'Algorithms', credits: 3,
    professor: 'Dr. Amr Hassan', section: 'Sec 1',
    schedule: [
      { day: 'Sun', time: '09:00–10:30', type: 'Lecture', room: 'Hall A-201' },
      { day: 'Tue', time: '11:00–12:00', type: 'Tutorial', room: 'Lab 3' },
    ],
    attendance: 78, grade: 72, quizzes: 3, assignments: 2,
    color: 'border-red-500',
  },
  {
    code: 'CS310', name: 'Operating Systems', credits: 3,
    professor: 'Dr. Layla Nour', section: 'Sec 2',
    schedule: [
      { day: 'Mon', time: '10:00–11:30', type: 'Lecture', room: 'Hall B-105' },
      { day: 'Wed', time: '13:00–14:00', type: 'Lab', room: 'Lab 1' },
    ],
    attendance: 92, grade: 85, quizzes: 2, assignments: 3,
    color: 'border-blue-500',
  },
  {
    code: 'MATH301', name: 'Probability & Statistics', credits: 3,
    professor: 'Dr. Khaled Ibrahim', section: 'Sec 1',
    schedule: [
      { day: 'Sun', time: '11:00–12:30', type: 'Lecture', room: 'Hall C-302' },
      { day: 'Thu', time: '09:00–10:00', type: 'Tutorial', room: 'Room 204' },
    ],
    attendance: 85, grade: 79, quizzes: 4, assignments: 2,
    color: 'border-emerald-500',
  },
  {
    code: 'HUM201', name: 'Ethics in Technology', credits: 3,
    professor: 'Dr. Sara Mostafa', section: 'Sec 3',
    schedule: [
      { day: 'Tue', time: '14:00–15:30', type: 'Lecture', room: 'Hall A-104' },
    ],
    attendance: 95, grade: 91, quizzes: 1, assignments: 4,
    color: 'border-purple-500',
  },
  {
    code: 'CS320', name: 'Computer Architecture', credits: 3,
    professor: 'Dr. Mohamed Ali', section: 'Sec 2',
    schedule: [
      { day: 'Wed', time: '09:00–10:30', type: 'Lecture', room: 'Hall B-201' },
      { day: 'Sun', time: '14:00–15:00', type: 'Lab', room: 'Lab 5' },
    ],
    attendance: 70, grade: 65, quizzes: 3, assignments: 1,
    color: 'border-orange-500',
  },
];

export const availableCourses = [
  { code: 'CS410', name: 'Computer Networks', credits: 3, professor: 'Dr. Hany Samir', seats: 8, prereqs: ['CS301'], hasPrereq: true },
  { code: 'CS450', name: 'Software Engineering', credits: 3, professor: 'Dr. Nadia Kamal', seats: 15, prereqs: ['CS301', 'CS401'], hasPrereq: true },
  { code: 'CS470', name: 'Machine Learning', credits: 3, professor: 'Dr. Rami Fawzy', seats: 3, prereqs: ['MATH301', 'CS401'], hasPrereq: false },
  { code: 'CS480', name: 'Computer Vision', credits: 3, professor: 'Dr. Amr Hassan', seats: 12, prereqs: ['CS470'], hasPrereq: false },
  { code: 'MATH350', name: 'Numerical Methods', credits: 3, professor: 'Dr. Khaled Ibrahim', seats: 20, prereqs: ['MATH201', 'MATH102'], hasPrereq: true },
];

export const courseMaterials = {
  'CS301': [
    { type: 'pdf', name: 'Lecture 1 - Introduction to Algorithms', size: '2.4 MB', date: 'Sep 2' },
    { type: 'pdf', name: 'Lecture 2 - Big O Notation', size: '1.8 MB', date: 'Sep 9' },
    { type: 'video', name: 'Tutorial: Sorting Algorithms Explained', size: '124 MB', date: 'Sep 14' },
    { type: 'pdf', name: 'Problem Set 1', size: '0.5 MB', date: 'Sep 16' },
  ],
  'CS310': [
    { type: 'pdf', name: 'OS Lecture Slides 1-4', size: '5.1 MB', date: 'Sep 3' },
    { type: 'video', name: 'Lab Demo: Process Scheduling', size: '89 MB', date: 'Sep 10' },
    { type: 'pdf', name: 'Assignment 1 Brief', size: '0.3 MB', date: 'Sep 17' },
  ],
};

export const scheduleEvents = [
  { day: 'Sun', start: 9, duration: 1.5, code: 'CS301', name: 'Algorithms', room: 'Hall A-201', type: 'Lecture', color: 'bg-red-100 border-red-400 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
  { day: 'Sun', start: 11, duration: 1.5, code: 'MATH301', name: 'Probability', room: 'Hall C-302', type: 'Lecture', color: 'bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
  { day: 'Sun', start: 14, duration: 1, code: 'CS320', name: 'Comp. Arch.', room: 'Lab 5', type: 'Lab', color: 'bg-orange-100 border-orange-400 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300' },
  { day: 'Mon', start: 10, duration: 1.5, code: 'CS310', name: 'OS', room: 'Hall B-105', type: 'Lecture', color: 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
  { day: 'Tue', start: 11, duration: 1, code: 'CS301', name: 'Algorithms', room: 'Lab 3', type: 'Tutorial', color: 'bg-red-100 border-red-400 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
  { day: 'Tue', start: 14, duration: 1.5, code: 'HUM201', name: 'Ethics', room: 'Hall A-104', type: 'Lecture', color: 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' },
  { day: 'Wed', start: 9, duration: 1.5, code: 'CS320', name: 'Comp. Arch.', room: 'Hall B-201', type: 'Lecture', color: 'bg-orange-100 border-orange-400 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300' },
  { day: 'Wed', start: 13, duration: 1, code: 'CS310', name: 'OS', room: 'Lab 1', type: 'Lab', color: 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
  { day: 'Thu', start: 9, duration: 1, code: 'MATH301', name: 'Probability', room: 'Room 204', type: 'Tutorial', color: 'bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
];

