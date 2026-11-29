/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/advisor/AdvisorProgress.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const STUDENTS = [
  { name: 'Ahmed Hassan',    gpa: 3.8, risk: 'Normal'   },
  { name: 'Fatima Al-Zahra', gpa: 2.1, risk: 'High'     },
  { name: 'Omar Mahmoud',    gpa: 3.5, risk: 'Low'      },
  { name: 'Layla Ibrahim',   gpa: 1.7, risk: 'Critical' },
];

export const TREND = [
  { month: 'Sep', improved: 2, stable: 8, declined: 3 },
  { month: 'Oct', improved: 3, stable: 7, declined: 3 },
  { month: 'Nov', improved: 5, stable: 6, declined: 2 },
  { month: 'Dec', improved: 4, stable: 7, declined: 2 },
];

