type AttStatus = 'present' | 'absent' | 'late' | 'excused';
/** DEV/TEST FIXTURE ONLY — moved from pages/professor/ProfessorAttendance.tsx. Never import from src/. */

export const arabStudents = [
  { id: 's1', name: 'Ahmed Hassan', email: 'ahmed.hassan@uni.edu' },
  { id: 's2', name: 'Fatima Ali', email: 'fatima.ali@uni.edu' },
  { id: 's3', name: 'Mohamed Ibrahim', email: 'mohamed.ibrahim@uni.edu' },
  { id: 's4', name: 'Sara Mahmoud', email: 'sara.mahmoud@uni.edu' },
  { id: 's5', name: 'Omar Khalid', email: 'omar.khalid@uni.edu' },
  { id: 's6', name: 'Nour Adel', email: 'nour.adel@uni.edu' },
  { id: 's7', name: 'Youssef Samir', email: 'youssef.samir@uni.edu' },
  { id: 's8', name: 'Layla Mostafa', email: 'layla.mostafa@uni.edu' },
  { id: 's9', name: 'Karim Nasser', email: 'karim.nasser@uni.edu' },
  { id: 's10', name: 'Hana Sayed', email: 'hana.sayed@uni.edu' },
  { id: 's11', name: 'Amr Fathy', email: 'amr.fathy@uni.edu' },
  { id: 's12', name: 'Rania Gomaa', email: 'rania.gomaa@uni.edu' },
];

export const sessions: Array<{ id: string; date: string; topic: string; courseCode: string; records: { studentId: string; status: AttStatus }[] }> = [
  {
    id: 'ses1', date: '2025-10-01', topic: 'Introduction to Complexity', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 10 ? 'present' : i < 11 ? 'late' : 'absent' })),
  },
  {
    id: 'ses2', date: '2025-10-08', topic: 'Sorting Algorithms', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 9 ? 'present' : i < 10 ? 'excused' : 'absent' })),
  },
  {
    id: 'ses3', date: '2025-10-15', topic: 'Dynamic Programming', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 11 ? 'present' : 'absent' })),
  },
  {
    id: 'ses4', date: '2025-10-22', topic: 'Graph Algorithms', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 8 ? 'present' : i < 10 ? 'late' : 'absent' })),
  },
  {
    id: 'ses5', date: '2025-10-29', topic: 'Greedy Algorithms', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 10 ? 'present' : i < 11 ? 'late' : 'absent' })),
  },
  {
    id: 'ses6', date: '2025-11-05', topic: 'NP-Completeness', courseCode: 'CS301',
    records: arabStudents.map((s, i) => ({ studentId: s.id, status: i < 9 ? 'present' : 'absent' })),
  },
];

