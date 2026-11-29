// DATA: Team 2 · AI — see team-handoffs/team-2-ai/OUTPUT/ai-api-contract.yaml
// Hardcoded arrays moved to tests/fixtures/frontend (dev/test only).
// src/pages/dean/DeanAnalytics.tsx
// UPGRADE: Replaced deanDepartments mock import with live data from
//          GET /api/v1/analytics/departments for the radar chart.
//          Forecasts/predictions now come from Team 2 contracts
//          (GET /ai/forecast/gpa?by=department, GET /ai/forecast/at-risk?by=department,
//          GET /ai/insights/institution). The former "+15%" estimate was invented.

import { useState, useEffect } from 'react';
import { Brain, TrendingDown, TrendingUp, AlertTriangle, Lightbulb, Loader2 } from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend,
} from 'recharts';
import { AnalyticsExtAPI, apiFetch } from '../../lib/api';

interface AtRiskForecast { dept: string; current: number; predicted: number; change: number }

import { AIViews } from '../../modules/ai/views';
import type * as VM_ai from '../../modules/ai/viewModels';
import { useResource, combineResources } from '../../lib/useResource';
import { PageResource } from '../../components/ui/ResourceState';

// ── Shape from GET /api/v1/analytics/departments ──────────────────────────────
interface ApiDepartment {
  name: string;
  short_name: string;
  student_count: number;
  faculty_count: number;
  avg_gpa: number;
  pass_rate: number;
  at_risk: number;
  course_count: number;
}

// `aiRecommendations` — now loaded from Team 2 · AI — GET /api/v1/ai/insights/institution


// `forecastGpa` — now loaded from Team 2 · AI — GET /api/v1/ai/forecast/gpa?by=department


function DeanAnalyticsView({ aiRecommendations, forecastGpa, atRiskForecast }: { atRiskForecast: AtRiskForecast[]; aiRecommendations: VM_ai.InstitutionRecommendation[]; forecastGpa: VM_ai.DepartmentGpaForecast[] }) {
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [loading, setLoading]         = useState(true);
  const [deptError, setDeptError]     = useState<string | null>(null);

  useEffect(() => {
    AnalyticsExtAPI.departments()
      .then(data => setDepartments(data.departments ?? []))
      .catch((e: unknown) => setDeptError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, []);

  // Build radar data from real departments
  const radarData = departments.map(d => ({
    dept:        d.short_name || d.name.slice(0, 4).toUpperCase(),
    GPA:         Math.round((d.avg_gpa / 4) * 100),
    'Pass Rate': d.pass_rate,
    Faculty:     d.faculty_count > 0 ? Math.round((d.faculty_count / Math.max(...departments.map(x => x.faculty_count), 1)) * 100) : 0,
    'Risk Mgmt': d.student_count > 0 ? Math.round((1 - d.at_risk / d.student_count) * 100) : 100,
  }));

  // At-risk forecast per department from Team 2 (no client-side multiplier).
  const nextSemesterPredictions = atRiskForecast;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">EduGuard AI Analytics</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Predictive intelligence powered by machine learning</p>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="bg-gradient-to-br from-red-600 to-red-800 rounded-xl p-5 text-white">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5" />
          <h3 className="font-semibold">AI Action Recommendations</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {aiRecommendations.map((r, i) => (
            <div key={i} className={`rounded-xl p-4 ${r.type === 'critical' ? 'bg-red-900/60' : r.type === 'warning' ? 'bg-orange-500/30' : 'bg-green-600/30'}`}>
              <div className="flex items-start gap-2 mb-2">
                <span className="text-xl">{r.icon}</span>
                <div>
                  <p className="text-sm font-semibold">{r.title}</p>
                  <p className="text-xs opacity-80 mt-0.5">{r.desc}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full" style={{ width: `${r.confidence}%` }} />
                </div>
                <span className="text-xs font-bold">{r.confidence}% confidence</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* At-Risk Prediction — current values are LIVE; predicted column is +15% illustrative */}
        <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" /> At-Risk Prediction — Next Semester
          </h3>
          <p className="text-xs text-neutral-400 mb-4">
            Current vs. model-predicted at-risk students by department
          </p>
          {loading ? (
            <div className="h-56 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-red-500 animate-spin" />
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nextSemesterPredictions}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="dept" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="current"   name="Current (Live)"  fill="#F97316" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="predicted" name="Predicted"        fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* GPA Forecast (illustrative) */}
        <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-red-500" /> GPA Forecast by Department
          </h3>
          <p className="text-xs text-neutral-400 mb-4">Historical + predicted (from the AI forecast service)</p>
          {deptError && <p role="alert" className="text-xs text-red-600 mb-2">Departments failed to load: {deptError}</p>}
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastGpa}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="semester" tick={{ fontSize: 10 }} />
                <YAxis domain={[2.5, 3.6]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '11px' }} />
                <Area type="monotone" dataKey="cs"   stroke="#DC2626" fill="none" strokeWidth={2} name="CS"   dot={{ r: 3 }} />
                <Area type="monotone" dataKey="math" stroke="#F59E0B" fill="none" strokeWidth={2} name="Math" dot={{ r: 3 }} />
                <Area type="monotone" dataKey="bio"  stroke="#10B981" fill="none" strokeWidth={2} name="Bio"  dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Radar — fully live data */}
      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-green-500" /> Department Performance Radar
          <span className="ml-auto text-xs text-green-600 dark:text-green-400 font-normal">● Live data</span>
        </h3>
        {loading ? (
          <div className="h-72 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-red-500 animate-spin" />
          </div>
        ) : (
          <div className="h-72 flex justify-center">
            <ResponsiveContainer width="70%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="dept" tick={{ fontSize: 12 }} />
                <Radar name="GPA Score"  dataKey="GPA"       stroke="#DC2626" fill="#DC2626" fillOpacity={0.1} />
                <Radar name="Pass Rate"  dataKey="Pass Rate" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.1} />
                <Radar name="Risk Mgmt" dataKey="Risk Mgmt" stroke="#10B981" fill="#10B981" fillOpacity={0.1} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '11px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}


export function DeanAnalytics() {
  const aiRecommendations = useResource(() => AIViews.institutionRecommendations(), []);
  const forecastGpa = useResource(() => AIViews.departmentGpaForecast(), []);
  const atRiskForecast = useResource(() => apiFetch<AtRiskForecast[]>('/ai/forecast/at-risk?by=department'), []);
  const page = combineResources({ aiRecommendations, forecastGpa, atRiskForecast });
  return (
    <PageResource resource={page} title="Analytics" subtitle="AI insights and forecasts"
      emptyTitle="No AI insights yet" renderEmpty>
      {d => <DeanAnalyticsView {...(d as { atRiskForecast: AtRiskForecast[]; aiRecommendations: VM_ai.InstitutionRecommendation[]; forecastGpa: VM_ai.DepartmentGpaForecast[] })} />}
    </PageResource>
  );
}
