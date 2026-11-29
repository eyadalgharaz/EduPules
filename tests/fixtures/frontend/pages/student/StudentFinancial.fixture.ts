/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentFinancial.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const paymentHistory = [
  { id: 'PAY-2024-001', desc: 'Fall 2024 Tuition – 1st Installment', amount: 8500, date: 'Sep 1, 2024', status: 'paid', method: 'Bank Transfer' },
  { id: 'PAY-2024-002', desc: 'Fall 2024 Tuition – 2nd Installment', amount: 8500, date: 'Oct 1, 2024', status: 'paid', method: 'Online Payment' },
  { id: 'PAY-2024-003', desc: 'Fall 2024 Tuition – 3rd Installment', amount: 8500, date: 'Nov 1, 2024', status: 'upcoming', method: null },
  { id: 'PAY-2023-004', desc: 'Spring 2024 Tuition – Full', amount: 25500, date: 'Feb 1, 2024', status: 'paid', method: 'Bank Transfer' },
  { id: 'PAY-2023-005', desc: 'Fall 2023 Tuition – Full', amount: 25500, date: 'Sep 1, 2023', status: 'paid', method: 'Bank Transfer' },
];

export const installments = [
  { label: '1st Installment', amount: 8500, due: 'Sep 1, 2024', paid: true },
  { label: '2nd Installment', amount: 8500, due: 'Oct 1, 2024', paid: true },
  { label: '3rd Installment', amount: 8500, due: 'Nov 1, 2024', paid: false },
];

export const scholarships = [
  {
    name: 'Academic Excellence Scholarship',
    amount: 5000,
    status: 'awarded',
    semester: 'Spring 2024',
    criteria: 'GPA ≥ 3.5, Full-time enrollment',
    notes: 'Automatically renewed each semester if criteria are met.'
  },
  {
    name: 'STEM Achievement Grant',
    amount: 3000,
    status: 'pending',
    semester: 'Fall 2024',
    criteria: 'CS/Engineering majors, GPA ≥ 3.2',
    notes: 'Application under review. Expected decision by Oct 15.'
  },
  {
    name: 'Need-Based Financial Aid',
    amount: 7500,
    status: 'ineligible',
    semester: 'Fall 2024',
    criteria: 'Family income < $40,000/yr',
    notes: 'Not eligible based on current financial profile.'
  },
];

