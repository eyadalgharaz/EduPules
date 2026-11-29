/**
 * Team 2 · AI — page view models (generated from the shapes the existing pages render).
 * These ARE the response schemas of the matching contract operations in
 * team-handoffs/team-2-ai/OUTPUT/ai-api-contract.yaml.
 * Optional UI-only fields (color, avatarBg …) are never sent by the API; the
 * service layer assigns them client-side.
 */

export interface SkillScore {
  skill: string;
  score: number;
}

export interface CaseloadStudent {
  id: string;
  name: string;
  major: string;
  year: number;
  gpa: number;
  attendance: number;
  risk: string;
  interventions: number;
}

export interface CaseloadProgressStudent {
  name: string;
  gpa: number;
  risk: string;
}

export interface CaseloadOutcomeTrend {
  month: string;
  improved: number;
  stable: number;
  declined: number;
}

export interface InstitutionRecommendation {
  icon?: string;
  title: string;
  desc: string;
  confidence: number;
  type: string;
}

export interface DepartmentGpaForecast {
  semester: string;
  cs: number;
  math: number;
  physics: number;
  bio: number;
}
