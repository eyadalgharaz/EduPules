// src/pages/ta/useTAWorkspace.ts
// Shared data source for the TA pages. Real data from Team 1's TA workspace
// endpoint (GET /api/v1/analytics/ta-full-dashboard). No mock fallback.
import { AcademicAPI } from '../../modules/academic/api';
import type { TADashboard, TAStudent } from '../../modules/academic/types';
import { useResource } from '../../lib/useResource';

export function useTAWorkspace() {
  return useResource<TADashboard>(() => AcademicAPI.ta.dashboard(), [], {
    isEmpty: d => !d || d.students.length === 0,
  });
}

/** Distinct, real section names present in the data (no invented "Sec 1/Sec 2"). */
export function sectionsOf(students: TAStudent[]): string[] {
  return Array.from(new Set(students.map(s => s.section).filter((s): s is string => !!s))).sort();
}

export const UNASSIGNED_SECTION = 'Unassigned';
export const sectionLabel = (s: TAStudent) => s.section ?? UNASSIGNED_SECTION;

export function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => esc(r[h])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
