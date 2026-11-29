/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentPaymentMethods.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const initialRecentPayments = [
  { id: 'PAY-1024', item: 'Tuition Fees', method: 'Visa / Mastercard', amount: 'EGP 12,500', status: 'Paid' },
  { id: 'PAY-1025', item: 'Exam Registration', method: 'InstaPay', amount: 'EGP 750', status: 'Pending Review' },
];

