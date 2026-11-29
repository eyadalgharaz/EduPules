/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/dean/DeanAnalytics.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const aiRecommendations = [
  { icon: '🚨', title: 'Urgent: Mathematics Intervention', desc: 'Predicted 21% increase in at-risk students next semester. Recommend mandatory tutoring program.', confidence: 91, type: 'critical' as const },
  { icon: '📚', title: 'Curriculum Review: Real Analysis', desc: 'MATH301 consistently shows >40% failure rate. Syllabus redesign recommended.', confidence: 87, type: 'warning' as const },
  { icon: '🏆', title: 'Scale Biology Success Model', desc: "Biology department's mentorship model shows best outcomes. Propose college-wide adoption.", confidence: 83, type: 'success' as const },
  { icon: '👥', title: 'Instructor Development Program', desc: '2 instructors below threshold. Structured development plan could improve outcomes by 15%.', confidence: 78, type: 'warning' as const },
];

export const forecastGpa = [
  { semester: 'S1 2024', cs: 3.2, math: 2.9, physics: 3.0, bio: 3.4 },
  { semester: 'S2 2024', cs: 3.15, math: 2.85, physics: 2.95, bio: 3.38 },
  { semester: 'S1 2025', cs: 3.1, math: 2.8, physics: 2.9, bio: 3.3 },
  { semester: 'S2 2025*', cs: 3.05, math: 2.7, physics: 2.85, bio: 3.35 },
];

