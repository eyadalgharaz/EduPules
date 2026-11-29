/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentAnnouncements.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const announcements = [
  {
    id: 1, type: 'urgent', source: 'university',
    title: 'Midterm Exam Postponement – CS301',
    body: 'Due to a scheduling conflict with the National Engineering Day event, the CS301 Midterm Exam has been rescheduled from October 18 to October 20, 2024, at 9:00 AM in Hall A. All other details remain unchanged. Please check your seat numbers.',
    date: 'Oct 5, 2024', time: '2:30 PM', read: false,
  },
  {
    id: 2, type: 'info', source: 'CS301',
    title: 'Office Hours Update – Dr. Amr Hassan',
    body: 'Starting next week, office hours for CS301 will be held on Monday 2:00–3:00 PM and Thursday 11:00–12:00 PM in Room 204. Students are encouraged to bring specific questions about the Dynamic Programming chapter.',
    date: 'Oct 4, 2024', time: '10:00 AM', read: false,
  },
  {
    id: 3, type: 'info', source: 'university',
    title: 'Spring 2025 Registration Opens November 1',
    body: 'Academic registration for Spring Semester 2025 will open on November 1, 2024 for 3rd and 4th year students. Advising appointments must be completed before you can register. Please schedule your appointment with your academic advisor by October 25.',
    date: 'Oct 3, 2024', time: '9:00 AM', read: true,
  },
  {
    id: 4, type: 'warning', source: 'MATH301',
    title: 'Attendance Warning – MATH301',
    body: 'Your attendance in MATH301 (Probability & Statistics) has dropped to 79%. University policy requires a minimum of 75% attendance to sit for the final exam. Please ensure you attend all remaining classes to avoid being barred from the final examination.',
    date: 'Oct 2, 2024', time: '8:00 AM', read: true,
  },
  {
    id: 5, type: 'info', source: 'CS310',
    title: 'Assignment 2 Posted – OS',
    body: 'Assignment 2 for Operating Systems has been posted on the course portal. Topic: Implementation of a simple process scheduler in C. Due date: October 17, 2024 at 11:59 PM. Late submissions will incur a 20% penalty per day.',
    date: 'Oct 1, 2024', time: '4:00 PM', read: true,
  },
  {
    id: 6, type: 'info', source: 'university',
    title: 'Library Extended Hours During Midterms',
    body: 'The Central University Library will extend its operating hours to 24/7 from October 15–30 to support students during the midterm examination period. A quiet study zone with charging stations will be available on the 3rd floor.',
    date: 'Sep 30, 2024', time: '12:00 PM', read: true,
  },
];

export const calendarEvents = [
  { date: 'Oct 7', event: 'Add/Drop Period Ends', type: 'deadline', color: 'bg-red-500' },
  { date: 'Oct 8', event: 'CS301 Quiz 3', type: 'quiz', color: 'bg-orange-500' },
  { date: 'Oct 10', event: 'CS310 Quiz 2', type: 'quiz', color: 'bg-orange-500' },
  { date: 'Oct 15', event: 'Library 24hr Opens', type: 'event', color: 'bg-blue-500' },
  { date: 'Oct 15', event: 'MATH301 Midterm Quiz', type: 'quiz', color: 'bg-orange-500' },
  { date: 'Oct 20', event: 'CS301 Midterm Exam', type: 'exam', color: 'bg-red-600' },
  { date: 'Oct 22', event: 'CS310 Midterm Exam', type: 'exam', color: 'bg-red-600' },
  { date: 'Oct 24', event: 'MATH301 Midterm Exam', type: 'exam', color: 'bg-red-600' },
  { date: 'Oct 25', event: 'HUM201 Midterm Exam', type: 'exam', color: 'bg-red-600' },
  { date: 'Oct 28', event: 'CS320 Midterm Exam', type: 'exam', color: 'bg-red-600' },
  { date: 'Nov 1', event: 'Spring 2025 Registration Opens', type: 'registration', color: 'bg-emerald-500' },
  { date: 'Nov 30', event: 'Registration Deadline', type: 'deadline', color: 'bg-red-500' },
  { date: 'Dec 15', event: 'Final Exams Begin', type: 'exam', color: 'bg-red-700' },
];

