/**
 * TEAM 2 — AI & Academic Intelligence · frontend service layer
 * Contract: team-handoffs/team-2-ai/OUTPUT/ai-api-contract.yaml
 *
 * IMPLEMENTED = backend route exists today (sometimes under a legacy path).
 * CONTRACT    = target route; UI shows "not connected yet" until Team 2 ships it.
 *
 * The what-if simulation is computed ONLY by Team 2 on the server (which in
 * turn uses Team 1's academic calculation contract for GPA). The former
 * client-side simulateWhatIf() engine was removed.
 */
import { apiFetch } from '../../lib/api';
import type { RiskAssessment as LegacyRiskAssessment } from '../../types';

export type RiskLevel = 'Normal' | 'Low' | 'High' | 'Critical';

export interface RiskAssessment {
  id: number | string; student_id: number | string; risk_level: RiskLevel; probability: number;
  grades_impact: number | null; attendance_impact: number | null; activity_impact: number | null;
  dropout_probability: number | null; graduation_delay_likelihood: number | null;
  scholarship_eligibility: number | null; trend: string | null; assessed_at: string;
}
export interface RiskFactor { name: string; value: number | null; contribution: number; direction: 'increases_risk' | 'decreases_risk'; explanation?: string }
export interface StudentInsight { student_id: number | string; risk: RiskAssessment | null; factors: RiskFactor[]; recommendations: string[]; model_version: string }
export interface SimulationScenario {
  /** Hypothetical final score (0-100) per currently enrolled course */
  course_grades: Array<{ course_code: string; expected_score: number }>;
  future_credits_per_semester?: number;
  target_cgpa?: number;
  attendance_rate?: number;
}
export interface SimulationResult {
  student_id: number | string;
  /** Per-course grade mapping is produced by Team 1's regulation (letter + points), never by the client */
  courses: Array<{ course_code: string; expected_score: number; letter: string | null; grade_points: number | null; credits: number }>;
  semester_gpa: number | null;
  current_cgpa: number | null;
  projected_cgpa: number | null;
  credits: { completed_after_semester: number; required_for_degree: number | null; remaining: number | null };
  graduation: { semesters_remaining: number | null; expected_term: string | null; on_track: boolean | null };
  target: { target_cgpa: number; required_average_gpa: number | null; achievable: boolean | null } | null;
  timeline: Array<{ label: string; cgpa: number | null }>;
  projected_risk: { risk_level: RiskLevel; probability: number; dropout_probability: number | null };
  scholarship: { eligible: boolean | null; rule: string | null };
  recommendations: string[];
  /** Must equal "team-1-academic-calculation-contract" — Team 2 never computes GPA itself */
  gpa_calculation_source: 'team-1-academic-calculation-contract';
  model_version: string;
}
export interface Intervention {
  id: number | string; title: string; description: string | null;
  status: 'pending' | 'active' | 'completed' | 'cancelled'; priority: 'low' | 'medium' | 'high';
  student_id: number | string; student_name: string | null; advisor_id: number | string | null; advisor_name: string | null;
  created_at: string | null; deadline: string | null;
}
export interface InterventionCreate { student_id: number; title: string; description?: string; priority?: 'low' | 'medium' | 'high'; deadline?: string; advisor_id?: number }
export interface ProgressPoint { period: string; avg_risk_probability: number | null; avg_gpa: number | null; students: number }
export interface InstitutionInsight { id: string; title: string; detail: string; severity: 'info' | 'warning' | 'critical'; impact?: string | null; generated_at: string; model_version: string }
export interface Forecast { metric: 'gpa'; points: Array<{ period: string; actual: number | null; predicted: number | null; lower: number | null; upper: number | null }>; model_version: string }
export interface Engagement { points: number; streak_days: number; level: string; next_level: string | null; points_to_next: number | null; percentile: number | null; badges: Array<{ name: string; earned: boolean }> }
export interface ModelInfo { version: string; weights: Record<string, number>; thresholds: Record<string, number>; features: string[] }

const post = <R>(path: string, body: unknown) => apiFetch<R>(path, { method: 'POST', body: JSON.stringify(body) });

export const AIAPI2 = {
  risk: {
    /** IMPLEMENTED (legacy path GET /ai/assess/) — all assessments */
    assessments: (p?: { student_id?: number; risk_level?: RiskLevel }) => {
      const q = new URLSearchParams(Object.entries(p ?? {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])).toString();
      return apiFetch<RiskAssessment[]>(`/ai/assess/${q ? '?' + q : ''}`);
    },
    /** IMPLEMENTED (legacy) GET /ai/assess/student/{id}/latest */
    latestForStudent: (id: number | string) => apiFetch<RiskAssessment>(`/ai/assess/student/${id}/latest`),
    /** CONTRACT GET /ai/risk/students?scope=mine — latest assessment per student the caller may see */
    forMyStudents: () => apiFetch<LegacyRiskAssessment[]>('/ai/risk/students?scope=mine'),
    /** CONTRACT GET /ai/risk/by-course?scope=mine — risk distribution per course */
    byCourse: () => apiFetch<Array<{ id: number | string; code: string; name: string; distribution: Array<{ level: RiskLevel; pct: number }> }>>('/ai/risk/by-course?scope=mine'),
    /** IMPLEMENTED (legacy) GET /analytics/risk-distribution */
    distribution: () => apiFetch<unknown>('/analytics/risk-distribution'),
    /** IMPLEMENTED (legacy) GET /analytics/top-at-risk */
    topAtRisk: (limit = 10) => apiFetch<unknown>(`/analytics/top-at-risk?limit=${limit}`),
  },
  insights: {
    /** CONTRACT GET /ai/insights/{student_id} — explainable risk factors + recommendations */
    forStudent: (id: number | string) => apiFetch<StudentInsight>(`/ai/insights/${id}`),
    /** CONTRACT GET /ai/insights/institution — AI recommendations for deans */
    institution: () => apiFetch<InstitutionInsight[]>('/ai/insights/institution'),
    /** CONTRACT GET /ai/forecast/gpa */
    gpaForecast: () => apiFetch<Forecast>('/ai/forecast/gpa'),
    /** CONTRACT GET /ai/insights/me/cohort-dimensions — performance dimensions of the caller's students */
    cohortDimensions: () => apiFetch<Array<{ dimension: string; score: number | null }>>('/ai/insights/me/cohort-dimensions'),
    /** CONTRACT GET /ai/analytics/progress?scope=caseload */
    caseloadProgress: () => apiFetch<ProgressPoint[]>('/ai/analytics/progress?scope=caseload'),
  },
  simulation: {
    /** CONTRACT POST /ai/simulate/{student_id} */
    run: (studentId: number | string, scenario: SimulationScenario) =>
      post<SimulationResult>(`/ai/simulate/${studentId}`, scenario),
  },
  interventions: {
    /** IMPLEMENTED (legacy) GET /analytics/interventions */
    list: (p?: { status?: string; page?: number; page_size?: number }) => {
      const q = new URLSearchParams(Object.entries(p ?? {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])).toString();
      return apiFetch<{ total: number; page: number; plans: Intervention[] }>(`/analytics/interventions${q ? '?' + q : ''}`);
    },
    /** IMPLEMENTED POST /ai/interventions/ */
    create: (body: InterventionCreate) => post<Intervention>('/ai/interventions/', body),
    /** IMPLEMENTED PATCH /ai/interventions/{id}/status?status= */
    setStatus: (id: number | string, status: Intervention['status']) =>
      apiFetch<unknown>(`/ai/interventions/${id}/status?status=${encodeURIComponent(status)}`, { method: 'PATCH' }),
    /** CONTRACT GET /interventions?mine=true — the signed-in student's own plans (with actions) */
    mine: () => apiFetch<Array<Intervention & { actions: Array<{ id: number | string; description: string; completed: boolean }> }>>('/interventions?mine=true'),
    /** CONTRACT GET /interventions/types — configurable intervention catalogue */
    types: () => apiFetch<Array<{ id: string; label: string }>>('/interventions/types'),
  },
  engagement: {
    /** CONTRACT GET /ai/engagement/{student_id} — points, streaks, badges (engagement analytics) */
    forStudent: (id: number | string) => apiFetch<Engagement>(`/ai/engagement/${id}`),
  },
  models: {
    /** IMPLEMENTED GET /ai/model-info */
    info: () => apiFetch<{ success: boolean; model: ModelInfo }>('/ai/model-info'),
  },
};
