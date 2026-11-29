/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/dean/DeanInterventions.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const interventions = [
  {
    id: 'INT-001',
    student: 'Layla Ibrahim',
    department: 'BIO',
    riskLevel: 'Critical',
    riskScore: 96,
    priority: 'Urgent',
    status: 'In Progress',
    advisor: 'Prof. Hamed Saleh',
    plan: [
      'Immediate advisor meeting within 24 hours',
      'Assign weekly tutoring sessions',
      'Attendance monitoring every week',
      'Review course load and failed subjects',
    ],
    progress: 65,
  },
  {
    id: 'INT-002',
    student: 'Mohamed Tarek',
    department: 'BIO',
    riskLevel: 'Critical',
    riskScore: 89,
    priority: 'Urgent',
    status: 'Pending',
    advisor: 'Dr. Amira Hossam',
    plan: [
      'Schedule academic recovery meeting',
      'Create study improvement plan',
      'Send formal attendance warning',
      'Follow-up after 7 days',
    ],
    progress: 35,
  },
  {
    id: 'INT-003',
    student: 'Fatima Al-Zahra',
    department: 'CS',
    riskLevel: 'High',
    riskScore: 78,
    priority: 'High',
    status: 'Scheduled',
    advisor: 'Dr. Nour Khalid',
    plan: [
      'Bi-weekly advisor check-ins',
      'Enroll in tutoring program',
      'Monitor quiz performance',
      'Send progress report to dean',
    ],
    progress: 50,
  },
];

