/** DEV/TEST FIXTURE ONLY — moved from pages/professor/ProfessorCommunication.tsx. Never import from src/. */

export const inbox = [
  { id: 'm1', from: 'Ahmed Hassan', course: 'CS301', subject: 'Question about assignment deadline', preview: 'Professor, I was wondering if the deadline for the algorithm analysis report could be extended...', time: '10 min ago', read: false, avatar: 'A' },
  { id: 'm2', from: 'Fatima Ali', course: 'CS301', subject: 'Midterm clarification', preview: 'Could you clarify what topics will be covered in the midterm exam? Specifically regarding graph algorithms...', time: '1 hr ago', read: false, avatar: 'F' },
  { id: 'm3', from: 'Mohamed Ibrahim', course: 'MATH201', subject: 'Office hours request', preview: 'I would like to schedule an office hours meeting to go over my last quiz results...', time: '3 hr ago', read: true, avatar: 'M' },
  { id: 'm4', from: 'Sara Mahmoud', course: 'CS301', subject: 'Code submission issue', preview: 'I am having trouble submitting my code for the graph implementation project. The file upload...', time: '1 day ago', read: true, avatar: 'S' },
  { id: 'm5', from: 'Omar Khalid', course: 'BIO301', subject: 'Lab report format', preview: 'Dear Professor, I need clarification on the format required for the molecular biology lab report...', time: '2 days ago', read: true, avatar: 'O' },
  { id: 'm6', from: 'Nour Adel', course: 'CS301', subject: 'Re: DP homework solution', preview: 'Thank you for your feedback on my dynamic programming solutions. I have revised the approach...', time: '3 days ago', read: true, avatar: 'N' },
];

export const forumPosts = [
  {
    id: 'f1', course: 'CS301 – Advanced Algorithms', title: 'How to approach Knapsack problem?',
    author: 'Youssef Samir', time: '2 hr ago', replies: 5, solved: false,
    preview: 'I understand the concept but I am confused about the recursive vs iterative approach...',
  },
  {
    id: 'f2', course: 'CS301 – Advanced Algorithms', title: 'BFS vs DFS — when to use which?',
    author: 'Layla Mostafa', time: '5 hr ago', replies: 8, solved: true,
    preview: 'After the lecture I am still not sure which algorithm to use in which situation...',
  },
  {
    id: 'f3', course: 'MATH201 – Linear Algebra', title: 'Eigenvalues interpretation in real life?',
    author: 'Karim Nasser', time: '1 day ago', replies: 3, solved: false,
    preview: 'Can anyone explain the practical applications of eigenvalues beyond what was covered?',
  },
  {
    id: 'f4', course: 'CS301 – Advanced Algorithms', title: 'Dijkstra implementation — am I correct?',
    author: 'Hana Sayed', time: '2 days ago', replies: 12, solved: true,
    preview: 'I have implemented Dijkstra using a min-heap. Can you verify if my approach is optimal?',
  },
];

export const alertAudienceCounts = { absence: 2, grade: 3, exam: 32, assignment: 28 };
