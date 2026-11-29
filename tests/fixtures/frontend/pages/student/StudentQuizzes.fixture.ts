/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentQuizzes.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const quizHistory = [
  { id: 'q1', course: 'CS301', title: 'Quiz 1 – Big O Notation', score: 18, max: 20, date: 'Sep 10', time: '14 min', status: 'passed' },
  { id: 'q2', course: 'CS310', title: 'Quiz 1 – Process Management', score: 14, max: 20, date: 'Sep 12', time: '18 min', status: 'passed' },
  { id: 'q3', course: 'MATH301', title: 'Quiz 1 – Descriptive Stats', score: 11, max: 20, date: 'Sep 15', time: '22 min', status: 'failed' },
  { id: 'q4', course: 'CS301', title: 'Quiz 2 – Sorting Algorithms', score: 16, max: 20, date: 'Sep 24', time: '17 min', status: 'passed' },
  { id: 'q5', course: 'CS320', title: 'Quiz 1 – Logic Gates', score: 12, max: 20, date: 'Sep 28', time: '19 min', status: 'passed' },
];

export const upcomingQuizzes = [
  { course: 'CS301', title: 'Quiz 3 – Dynamic Programming', date: 'Oct 8', time: '09:30', duration: 20, room: 'Online' },
  { course: 'CS310', title: 'Quiz 2 – Memory Management', date: 'Oct 10', time: '11:00', duration: 25, room: 'Lab 3' },
  { course: 'MATH301', title: 'Midterm Quiz', date: 'Oct 15', time: '09:00', duration: 45, room: 'Hall C-302' },
];

export const practiceQuestions = [
  {
    id: 1,
    text: 'What is the time complexity of binary search?',
    options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
    correct: 1,
    explanation: 'Binary search divides the search space in half each iteration, giving O(log n) complexity.'
  },
  {
    id: 2,
    text: 'Which data structure uses LIFO (Last In First Out)?',
    options: ['Queue', 'Linked List', 'Stack', 'Tree'],
    correct: 2,
    explanation: 'A Stack follows the LIFO principle — the last element added is the first one removed.'
  },
  {
    id: 3,
    text: 'What is the worst-case time complexity of Quick Sort?',
    options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'],
    correct: 2,
    explanation: 'Quick sort has O(n²) worst-case when the pivot is always the smallest or largest element.'
  },
  {
    id: 4,
    text: 'Which sorting algorithm is stable?',
    options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'],
    correct: 2,
    explanation: 'Merge Sort is a stable sorting algorithm — equal elements maintain their relative order.'
  },
  {
    id: 5,
    text: 'The space complexity of Merge Sort is:',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correct: 2,
    explanation: 'Merge Sort requires O(n) extra space to store the divided subarrays during merging.'
  },
];

