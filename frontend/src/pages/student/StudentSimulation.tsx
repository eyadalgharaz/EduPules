// src/pages/student/StudentSimulation.tsx
// Academic Scenario Simulator — what-if grades, graduation planning, GPA target.
//
// OWNERSHIP
//   • Current courses / credits  → Team 1 (GET /me/courses, GET /me/degree-progress)
//   • Simulation                 → Team 2 (POST /ai/simulate/{student_id})
//     Team 2 computes GPA ONLY through Team 1's academic calculation contract.
//
// The previous version embedded its own grade→GPA table, cumulative-GPA maths,
// a hardcoded 3.15 CGPA / 78 credits, and invented risk/dropout numbers. All of
// that has been removed: the client only collects the scenario (slider values)
// and renders the server's result.
import { useEffect, useMemo, useState } from 'react';
import { Brain, TrendingUp, TrendingDown, Lightbulb, AlertTriangle, CheckCircle2, Target, Play } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { PageResource, MutationError, fmt } from '../../components/ui/ResourceState';
import { useResource, combineResources, useMutation } from '../../lib/useResource';
import { useAuth } from '../../context/AuthContext';
import { AcademicViews } from '../../modules/academic/views';
import type * as VM from '../../modules/academic/viewModels';
import { AIAPI2, type SimulationResult } from '../../modules/ai/api';
import { cn } from '../../lib/utils';

type Scenario = 'current' | 'best' | 'worst' | 'custom';

// Scenario presets are user-input templates (UI configuration, not data).
const scenarioPresets: Record<Scenario, { label: string; desc: string; color: string; score?: number }> = {
  current: { label: 'Current Trajectory', desc: 'Based on your current grades', color: 'text-blue-600' },
  best:    { label: 'Best Case', desc: 'All courses at 95%', color: 'text-emerald-600', score: 95 },
  worst:   { label: 'Worst Case', desc: 'All courses barely passing', color: 'text-red-600', score: 62 },
  custom:  { label: 'Custom Scenario', desc: 'Adjust each course manually', color: 'text-purple-600' },
};

function SimulationView({ courses, studentId }: { courses: VM.StudentCurrentCourse[]; studentId: number | string }) {
  const [scenario, setScenario] = useState<Scenario>('current');
  const [customGrades, setCustomGrades] = useState<Record<string, number>>(
    () => Object.fromEntries(courses.map(c => [c.code, c.grade ?? 0])),
  );
  const [futureCreditsPerSem, setFutureCreditsPerSem] = useState(15);
  const [targetGPA, setTargetGPA] = useState(3.5);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const sim = useMutation(AIAPI2.simulation.run);

  const activeGrades = useMemo<Record<string, number>>(() => {
    if (scenario === 'custom') return customGrades;
    const p = scenarioPresets[scenario].score;
    return Object.fromEntries(courses.map(c => [c.code, p ?? c.grade ?? 0]));
  }, [scenario, customGrades, courses]);

  const run = async () => {
    const r = await sim.run(studentId, {
      course_grades: courses.map(c => ({ course_code: c.code, expected_score: activeGrades[c.code] ?? 0 })),
      future_credits_per_semester: futureCreditsPerSem,
      target_cgpa: targetGPA,
    });
    if (r) setResult(r);
  };
  // Re-run automatically when a preset scenario is selected.
  useEffect(() => { if (scenario !== 'custom') void run(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [scenario]);

  const byCode = Object.fromEntries((result?.courses ?? []).map(c => [c.course_code, c]));
  const delta = result && result.projected_cgpa !== null && result.current_cgpa !== null ? result.projected_cgpa - result.current_cgpa : null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/10 rounded-full border border-red-100 dark:border-red-900/20 mb-4">
          <Brain className="w-4 h-4 text-red-600" />
          <span className="text-sm font-medium text-red-700 dark:text-red-400">Academic Scenario Simulator</span>
        </div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">What-If Engine</h1>
        <p className="text-neutral-500 dark:text-neutral-400 mt-2 max-w-lg mx-auto text-sm">
          Simulate different grade outcomes, plan your course load, and see how your decisions affect graduation timeline.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(Object.entries(scenarioPresets) as [Scenario, typeof scenarioPresets[Scenario]][]).map(([key, preset]) => (
          <button key={key} onClick={() => setScenario(key)}
            className={cn('p-4 rounded-xl border-2 text-left transition-all', scenario === key
              ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
              : 'border-neutral-200 dark:border-neutral-700 hover:border-red-200 dark:hover:border-red-900')}>
            <p className={cn('text-sm font-bold', scenario === key ? preset.color : 'text-neutral-700 dark:text-neutral-300')}>{preset.label}</p>
            <p className="text-xs text-neutral-500 mt-0.5">{preset.desc}</p>
          </button>
        ))}
      </div>

      <Card title="Course Grade Simulation" subtitle={scenario === 'custom' ? 'Drag sliders, then run the simulation' : 'Grades for the selected scenario'}
        action={<Button size="sm" onClick={run} disabled={sim.pending}><Play className="w-3.5 h-3.5" /> {sim.pending ? 'Simulating…' : 'Run simulation'}</Button>}>
        <div className="space-y-4">
          {courses.map(course => {
            const g = activeGrades[course.code] ?? 0;
            const r = byCode[course.code];
            return (
              <div key={course.code} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                <div>
                  <p className="text-xs font-bold text-red-600">{course.code}</p>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300">{course.name}</p>
                  <p className="text-xs text-neutral-400">{course.credits} credits</p>
                </div>
                <div className="sm:col-span-2">
                  <input type="range" min="0" max="100" value={g} disabled={scenario !== 'custom'} aria-label={`Expected score for ${course.code}`}
                    onChange={e => setCustomGrades(prev => ({ ...prev, [course.code]: Number(e.target.value) }))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-red-600 disabled:opacity-60" />
                  <div className="flex justify-between text-xs text-neutral-400 mt-1"><span>0</span><span>50</span><span>100</span></div>
                </div>
                <div className="flex items-center gap-3 justify-end">
                  <span className="text-2xl font-bold text-neutral-800 dark:text-neutral-200">{g}%</span>
                  <div className="text-right">
                    <p className="text-sm font-bold text-neutral-700 dark:text-neutral-300">{r?.letter ?? '—'}</p>
                    <p className="text-xs text-neutral-400">GPA {fmt(r?.grade_points, '', 1)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4"><MutationError error={sim.error} /></div>
      </Card>

      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Semester GPA', value: fmt(result.semester_gpa, '', 2), sub: 'This semester only', icon: Target, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/10' },
              { label: 'Cumulative GPA', value: fmt(result.projected_cgpa, '', 2), sub: 'After this semester', icon: TrendingUp, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/10' },
              { label: 'GPA Change', value: delta === null ? '—' : `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}`, sub: `vs current ${fmt(result.current_cgpa, '', 2)}`, icon: (delta ?? 0) >= 0 ? TrendingUp : TrendingDown, color: (delta ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600', bg: 'bg-neutral-50 dark:bg-neutral-800' },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className={cn('rounded-xl border border-neutral-200 dark:border-neutral-800 p-5', stat.bg)}>
                  <div className="flex items-center gap-2 mb-3"><Icon className={cn('w-4 h-4', stat.color)} /><span className="text-sm text-neutral-600 dark:text-neutral-400">{stat.label}</span></div>
                  <p className={cn('text-3xl font-bold', stat.color)}>{stat.value}</p>
                  <p className="text-xs text-neutral-500 mt-1">{stat.sub}</p>
                </div>
              );
            })}
          </div>

          <Card title="Projected GPA Timeline" subtitle="Projection returned by the AI simulation service">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.timeline}>
                  <defs>
                    <linearGradient id="gpaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis dataKey="label" fontSize={11} stroke="#737373" />
                  <YAxis domain={[0, 4]} fontSize={11} stroke="#737373" tickFormatter={v => Number(v).toFixed(1)} />
                  <Tooltip formatter={(v: number) => [v?.toFixed?.(2) ?? '—', 'CGPA']} />
                  <ReferenceLine y={2.0} stroke="#dc2626" strokeDasharray="5 5" />
                  <Area type="monotone" dataKey="cgpa" stroke="#DC2626" fill="url(#gpaGrad)" strokeWidth={2.5} dot={{ fill: '#DC2626', r: 4 }} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Graduation Planning" subtitle="Adjust future course load">
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Credits per Semester</label>
                <span className="text-sm font-bold text-red-600">{futureCreditsPerSem} cr</span>
              </div>
              <input type="range" min={6} max={21} step={3} value={futureCreditsPerSem} onChange={e => setFutureCreditsPerSem(Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-red-600" />
              <div className="flex justify-between text-xs text-neutral-400 mt-1"><span>6 (Light)</span><span>15 (Normal)</span><span>21 (Heavy)</span></div>
            </div>
            {result ? (
              <>
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  {[
                    { label: 'Credits After This Semester', value: `${result.credits.completed_after_semester} / ${result.credits.required_for_degree ?? '—'}` },
                    { label: 'Remaining Credits', value: result.credits.remaining ?? '—' },
                    { label: 'Semesters Remaining', value: result.graduation.semesters_remaining ?? '—' },
                    { label: 'Expected Graduation', value: result.graduation.expected_term ?? '—', highlight: true },
                    { label: 'Graduation Status', value: result.graduation.on_track === null ? '—' : result.graduation.on_track ? '✅ On Track' : '⚠️ Delayed' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-sm text-neutral-600 dark:text-neutral-400">{item.label}</span>
                      <span className={cn('text-sm font-bold', item.highlight ? 'text-red-600' : 'text-neutral-800 dark:text-neutral-200')}>{item.value}</span>
                    </div>
                  ))}
                </div>
                {result.credits.required_for_degree ? (
                  <div className="mt-2">
                    <p className="text-xs text-neutral-500 mb-2">Degree Completion</p>
                    <ProgressBar value={result.credits.completed_after_semester} max={result.credits.required_for_degree} size="md" color="bg-red-500" />
                  </div>
                ) : null}
              </>
            ) : <p className="text-xs text-neutral-500">Run the simulation to see the graduation projection.</p>}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="GPA Target Calculator" subtitle="What average do you need to reach your goal?">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Target Graduation GPA</label>
                  <span className="text-sm font-bold text-red-600">{targetGPA.toFixed(1)}</span>
                </div>
                <input type="range" min={2.0} max={4.0} step={0.1} value={targetGPA} onChange={e => setTargetGPA(Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-red-600" />
                <div className="flex justify-between text-xs text-neutral-400 mt-1"><span>2.0</span><span>3.0</span><span>4.0</span></div>
              </div>
              {result?.target && (
                <div className={cn('p-4 rounded-xl border', result.target.achievable ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-900/30' : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30')}>
                  <div className="flex items-center gap-2 mb-1">
                    {result.target.achievable ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-red-600" />}
                    <span className="text-sm font-semibold">{result.target.achievable ? 'Achievable!' : 'Not achievable'}</span>
                  </div>
                  <p className="text-sm">Required average GPA in remaining credits: <strong>{fmt(result.target.required_average_gpa, '', 2)}</strong> to reach {result.target.target_cgpa.toFixed(1)}.</p>
                </div>
              )}
            </div>
          </Card>

          {result && (
            <Card title="Outcome Impact">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">Academic Risk Level</span>
                  <Badge variant={result.projected_risk.risk_level.toLowerCase() as 'normal' | 'low' | 'high' | 'critical'}>{result.projected_risk.risk_level}</Badge>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">Dropout Risk</span>
                    <span className="text-sm font-bold">{fmt(result.projected_risk.dropout_probability, '%', 0)}</span>
                  </div>
                  <ProgressBar value={result.projected_risk.dropout_probability ?? 0} size="sm" />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">Scholarship Eligible</span>
                  <span className="text-sm font-bold">{result.scholarship.eligible === null ? '—' : result.scholarship.eligible ? '✅ Yes' : '❌ No'}{result.scholarship.rule ? ` (${result.scholarship.rule})` : ''}</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {result && result.recommendations.length > 0 && (
        <div className="p-5 bg-gradient-to-r from-neutral-900 to-neutral-800 rounded-xl text-white">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center shrink-0"><Lightbulb className="w-5 h-5 text-white" /></div>
            <div>
              <p className="font-bold text-sm mb-1">AI Academic Advisor Insight</p>
              {result.recommendations.map((r, i) => <p key={i} className="text-neutral-300 text-sm">{r}</p>)}
              <p className="text-neutral-500 text-xs mt-2">Model {result.model_version}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentSimulation() {
  const { user } = useAuth();
  const courses = useResource(() => AcademicViews.myCourses(), []);
  const page = combineResources({ courses });
  if (!user?.student_id) {
    return (
      <PageResource resource={{ status: 'forbidden', data: null, error: null, reload: () => {} }} title="What-If Engine">
        {() => null}
      </PageResource>
    );
  }
  return (
    <PageResource resource={page} title="What-If Engine" subtitle="Academic scenario simulator" emptyTitle="You have no current courses to simulate">
      {d => <SimulationView courses={d.courses as VM.StudentCurrentCourse[]} studentId={user.student_id!} />}
    </PageResource>
  );
}
