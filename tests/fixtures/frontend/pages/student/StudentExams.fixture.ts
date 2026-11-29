/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentExams.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const exams = [
  {
    course: 'CS301', name: 'Algorithms', type: 'Midterm',
    date: '2024-10-20', time: '09:00', duration: 120,
    hall: 'Hall A – Exam Center', seat: 'A-47',
    floor: 'Ground Floor', building: 'Main Building',
    status: 'upcoming',
  },
  {
    course: 'CS310', name: 'Operating Systems', type: 'Midterm',
    date: '2024-10-22', time: '11:00', duration: 90,
    hall: 'Hall B – Exam Center', seat: 'B-23',
    floor: '1st Floor', building: 'Main Building',
    status: 'upcoming',
  },
  {
    course: 'MATH301', name: 'Probability & Statistics', type: 'Midterm',
    date: '2024-10-24', time: '09:00', duration: 120,
    hall: 'Hall C – Science Block', seat: 'C-15',
    floor: '2nd Floor', building: 'Science Block',
    status: 'upcoming',
  },
  {
    course: 'HUM201', name: 'Ethics in Technology', type: 'Midterm',
    date: '2024-10-25', time: '14:00', duration: 60,
    hall: 'Hall D – Humanities', seat: 'D-32',
    floor: 'Ground Floor', building: 'Humanities Block',
    status: 'upcoming',
  },
  {
    course: 'CS320', name: 'Computer Architecture', type: 'Midterm',
    date: '2024-10-28', time: '11:00', duration: 120,
    hall: 'Hall A – Exam Center', seat: 'A-61',
    floor: 'Ground Floor', building: 'Main Building',
    status: 'upcoming',
  },
  {
    course: 'CS301', name: 'Algorithms', type: 'Final',
    date: '2024-12-15', time: '09:00', duration: 180,
    hall: 'Hall A – Exam Center', seat: 'TBA',
    floor: 'Ground Floor', building: 'Main Building',
    status: 'scheduled',
  },
  {
    course: 'CS310', name: 'Operating Systems', type: 'Final',
    date: '2024-12-17', time: '11:00', duration: 180,
    hall: 'Hall B – Exam Center', seat: 'TBA',
    floor: '1st Floor', building: 'Main Building',
    status: 'scheduled',
  },
];

