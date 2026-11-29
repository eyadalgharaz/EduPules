/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentDocuments.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const documentRequests = [
  { id: 'DOC-2024-089', type: 'Enrollment Certificate', status: 'ready', requested: 'Oct 1, 2024', completed: 'Oct 3, 2024', note: 'Available for pickup at Registrar, Room A-201' },
  { id: 'DOC-2024-072', type: 'Official Transcript', status: 'processing', requested: 'Sep 28, 2024', completed: null, note: 'Processing in progress. Expected by Oct 7.' },
  { id: 'DOC-2024-051', type: 'Grade Statement – Spring 2024', status: 'ready', requested: 'Sep 10, 2024', completed: 'Sep 12, 2024', note: 'Digital copy available for download.' },
];

export const adminRequests = [
  { id: 'REQ-2024-012', type: 'Grade Appeal – MATH101', status: 'under_review', submitted: 'Sep 20', updated: 'Sep 25', priority: 'medium' },
  { id: 'REQ-2024-008', type: 'Course Withdrawal – ENG301', status: 'approved', submitted: 'Sep 5', updated: 'Sep 8', priority: 'high' },
  { id: 'REQ-2024-003', type: 'Semester Study Plan Change', status: 'rejected', submitted: 'Aug 30', updated: 'Sep 2', priority: 'low' },
];

export const studentProfile = {
  personal: {
    fullName: 'Bob Smith',
    arabicName: 'بوب سميث',
    nationalId: '29801234567890',
    dob: 'January 15, 2000',
    nationality: 'Egyptian',
    gender: 'Male',
    phone: '+20 100 234 5678',
    email: 'bob.smith@university.edu',
    address: '45 Tahrir St, Cairo, Egypt',
  },
  academic: {
    studentId: 'STU-20240078',
    major: 'Computer Science',
    faculty: 'Faculty of Engineering',
    year: '3rd Year',
    enrollment: 'Fall 2022',
    advisor: 'Dr. Amr Hassan',
    creditHours: '78 / 130',
    gpa: '3.15',
    status: 'Active',
  },
  emergency: {
    name: 'Mary Smith',
    relation: 'Mother',
    phone: '+20 100 987 6543',
    email: 'mary.smith@gmail.com',
  }
};

