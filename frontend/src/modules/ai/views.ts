/**
 * Team 2 · AI — page-level read endpoints (CONTRACT unless noted).
 * Contract: team-handoffs/team-2-ai/OUTPUT/ai-api-contract.yaml
 * Each call hits the real API; nothing here returns fabricated data.
 */
import { apiFetch } from '../../lib/api';
import type * as VM from './viewModels';

const PALETTE = ['border-red-500', 'border-blue-500', 'border-emerald-500', 'border-orange-500', 'border-purple-500', 'border-amber-500'];
const CHIP = ['bg-red-100 border-red-400 text-red-800 dark:bg-red-900/30 dark:text-red-300', 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', 'bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', 'bg-orange-100 border-orange-400 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300', 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'];
/** Assign display colours client-side (colours are not part of any API contract). */
export function withColors<T extends { color?: string }>(items: T[], kind: 'border' | 'chip' = 'border', key?: (t: T) => string): T[] {
  const pal = kind === 'border' ? PALETTE : CHIP; const idx = new Map<string, number>();
  return items.map((t, i) => {
    const k = key ? key(t) : String(i);
    if (!idx.has(k)) idx.set(k, idx.size);
    return { ...t, color: t.color ?? pal[idx.get(k)! % pal.length] };
  });
}

export const AIViews = {
  /** CONTRACT GET /ai/insights/me/skills */
  mySkills: () => apiFetch<VM.SkillScore[]>('/ai/insights/me/skills'),
  /** CONTRACT GET /ai/caseload/students */
  caseload: () => apiFetch<VM.CaseloadStudent[]>('/ai/caseload/students'),
  /** CONTRACT GET /ai/caseload/progress/students */
  caseloadProgressStudents: () => apiFetch<VM.CaseloadProgressStudent[]>('/ai/caseload/progress/students'),
  /** CONTRACT GET /ai/caseload/progress/trend */
  caseloadOutcomeTrend: () => apiFetch<VM.CaseloadOutcomeTrend[]>('/ai/caseload/progress/trend'),
  /** CONTRACT GET /ai/insights/institution */
  institutionRecommendations: () => apiFetch<VM.InstitutionRecommendation[]>('/ai/insights/institution'),
  /** CONTRACT GET /ai/forecast/gpa?by=department */
  departmentGpaForecast: () => apiFetch<VM.DepartmentGpaForecast[]>('/ai/forecast/gpa?by=department'),
};
