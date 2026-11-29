// src/pages/SimulationPage.tsx
// SUPERSEDED (unrouted legacy page). It used the client-side simulateWhatIf()
// engine from lib/mockData.ts, which conflicted with the server-side model.
// The what-if feature now lives in pages/student/StudentSimulation.tsx and is
// computed exclusively by Team 2 (POST /api/v1/ai/simulate/{student_id}).
// Kept as an alias so existing imports keep working.
export { StudentSimulation as SimulationPage } from './student/StudentSimulation';
