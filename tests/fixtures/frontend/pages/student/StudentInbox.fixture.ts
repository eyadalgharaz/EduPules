/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentInbox.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const conversations = [
  {
    id: 1,
    with: 'Dr. Amr Hassan',
    role: 'Professor – CS301',
    avatar: 'AH',
    avatarBg: 'bg-red-600',
    unread: 2,
    messages: [
      { id: 1, from: 'them', text: 'Hello! Just a reminder that Quiz 3 on Dynamic Programming is scheduled for October 8th at 9:30 AM. Please come prepared with the chapter 7 material.', time: '10:15 AM', date: 'Today' },
      { id: 2, from: 'me', text: 'Thank you Dr. Hassan. Should we focus on the memoization approach or all DP techniques?', time: '10:42 AM', date: 'Today' },
      { id: 3, from: 'them', text: 'Focus on top-down (memoization) and bottom-up (tabulation) approaches. Also review the knapsack and LCS problems from the problem sets.', time: '11:05 AM', date: 'Today' },
      { id: 4, from: 'me', text: 'Understood! Will review those. Thank you.', time: '11:10 AM', date: 'Today' },
    ]
  },
  {
    id: 2,
    with: 'Dr. Layla Nour',
    role: 'Professor – CS310',
    avatar: 'LN',
    avatarBg: 'bg-blue-600',
    unread: 0,
    messages: [
      { id: 1, from: 'me', text: 'Dr. Nour, I had trouble understanding the page replacement algorithms in Lecture 6. Could I attend your office hours on Monday?', time: '2:30 PM', date: 'Yesterday' },
      { id: 2, from: 'them', text: 'Of course! Office hours are Monday 2-3 PM in Room 204. Bring your questions and we can go through LRU vs FIFO together.', time: '3:15 PM', date: 'Yesterday' },
    ]
  },
  {
    id: 3,
    with: 'Registrar Office',
    role: 'Administrative Staff',
    avatar: 'RO',
    avatarBg: 'bg-neutral-600',
    unread: 1,
    messages: [
      { id: 1, from: 'them', text: 'Dear Student, your enrollment certificate request (REQ-2024-089) has been processed and is ready for pickup at the Registrar\'s Office (Building A, Floor 2). Office hours: Sunday–Thursday, 9 AM–3 PM.', time: '9:00 AM', date: 'Oct 1' },
    ]
  },
  {
    id: 4,
    with: 'Ahmed Khaled (TA)',
    role: 'Teaching Assistant – CS301',
    avatar: 'AK',
    avatarBg: 'bg-emerald-600',
    unread: 0,
    messages: [
      { id: 1, from: 'me', text: 'Hi Ahmed, could you check my solution for problem set 2, question 4? I\'m getting O(n²) but I think there\'s a better approach.', time: '4:00 PM', date: 'Sep 28' },
      { id: 2, from: 'them', text: 'Sure! Send me your code and I\'ll take a look. Hint: think about using a hash map to reduce the lookup time.', time: '4:45 PM', date: 'Sep 28' },
    ]
  },
];

