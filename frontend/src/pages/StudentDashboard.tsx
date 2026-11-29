// src/pages/StudentDashboard.tsx
// Composite page (shell owner: Team 1). Widgets:
//   • profile, enrollments, attendance → Team 1  GET /analytics/student-dashboard   (implemented)
//   • GPA trend                         → Team 1  GET /me/gpa-history               (contract)
//   • risk detail & predictions         → Team 2  GET /ai/assess/student/{id}/latest (implemented)
//   • intervention plans                → Team 2  GET /interventions?mine=true      (contract)
//   • achievements                      → Team 2  GET /ai/engagement/{id}           (contract)
// Previously: mockStudents[1], Math.random() time series, hardcoded 68%/52%, fake gamification.
import { Award, Flame, Target, TrendingDown, Clock, Calendar, Zap, Shield } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { ResourceState, fmt } from '../components/ui/ResourceState';
import { useResource } from '../lib/useResource';
import { ApiError } from '../lib/api';
import { AcademicAPI } from '../modules/academic/api';
import { AIAPI2 } from '../modules/ai/api';
import { cn } from '../lib/utils';

const riskColor: Record<string, string> = {
  Normal: 'text-emerald-600', Low: 'text-yellow-600', High: 'text-orange-600', Critical: 'text-red-600',
};
const riskBg: Record<string, string> = {
  Normal: 'bg-emerald-50 dark:bg-emerald-900/20', Low: 'bg-yellow-50 dark:bg-yellow-900/20',
  High: 'bg-orange-50 dark:bg-orange-900/20', Critical: 'bg-red-50 dark:bg-red-900/20',
};

export function StudentDashboard() {
  const dash = useResource(() => AcademicAPI.me.dashboard(), [], { isEmpty: () => false });
  const studentId = dash.data?.student.id;
  const risk = useResource(
    () => AIAPI2.risk.latestForStudent(studentId!).catch((e: unknown) => {
      // 404 "No assessment found" = genuinely not assessed yet → empty state
      if (e instanceof ApiError && e.status === 404 && !e.isNotImplemented) return null;
      throw e;
    }),
    [studentId], { enabled: studentId != null });
  const gpaHistory = useResource(() => AcademicAPI.me.gpaHistory(), []);
  const plans = useResource(() => AIAPI2.interventions.mine(), []);
  const engagement = useResource(() => AIAPI2.engagement.forStudent(studentId!), [studentId], { enabled: studentId != null });

  return (
    <ResourceState resource={dash}>
      {d => {
        const student = d.student;
        const r = risk.data;
        return (
          <div className="space-y-6">
            {/* Welcome Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
                  <span className="text-xl font-bold text-red-700 dark:text-red-400">{student.name.charAt(0)}</span>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Welcome back, {student.name.split(' ')[0]}</h1>
                  <p className="text-neutral-500 dark:text-neutral-400 text-sm">{student.major ?? '—'} • Year {student.year ?? '—'}</p>
                </div>
              </div>
              {engagement.status === 'ready' && engagement.data && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-900/30">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">{engagement.data.streak_days} day streak</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-900/30">
                    <Award className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-semibold text-red-700 dark:text-red-400">{engagement.data.points} pts</span>
                  </div>
                </div>
              )}
            </div>

            {/* Risk Score Card (Team 2) */}
            {risk.status === 'ready' && r ? (
              <div className={cn('rounded-xl border p-6', riskBg[r.risk_level] ?? 'bg-neutral-50', 'border-red-100 dark:border-red-900/20')}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="w-5 h-5 text-red-600" />
                      <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Your Risk Assessment</h2>
                    </div>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      Assessed {new Date(r.assessed_at).toLocaleDateString()} from your grades, attendance and activity
                    </p>
                    <div className="flex flex-wrap gap-4 mt-4">
                      {([['bg-red-500', 'Grades', r.grades_impact], ['bg-orange-500', 'Attendance', r.attendance_impact], ['bg-yellow-500', 'Activity', r.activity_impact]] as const).map(([c, l, v]) => (
                        <div key={l} className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${c}`} />
                          <span className="text-xs text-neutral-600 dark:text-neutral-400">{l}: {fmt(v, '%', 0)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className={cn('text-4xl font-bold', riskColor[r.risk_level] ?? 'text-neutral-600')}>{fmt(r.probability, '%', 0)}</div>
                      <p className="text-xs text-neutral-500 mt-1">Risk Probability</p>
                    </div>
                    <div className="w-px h-16 bg-red-200 dark:bg-red-900/30" />
                    <div className="text-center">
                      <Badge variant={r.risk_level.toLowerCase() as never} className="text-sm px-3 py-1">{r.risk_level}</Badge>
                      <p className="text-xs text-neutral-500 mt-1">Risk Level</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <ResourceState resource={risk} compact emptyTitle="No risk assessment yet" emptyMessage="Your advisor will see an assessment once the AI service has evaluated your record.">{() => null}</ResourceState>
            )}

            {/* Stats & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card title="GPA Trend" subtitle="GPA per semester (Team 1 academic record)" className="lg:col-span-2">
                <ResourceState resource={gpaHistory} compact emptyTitle="No completed semesters yet">
                  {series => (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={series}>
                          <defs>
                            <linearGradient id="studentGpa" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#DC2626" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                          <XAxis dataKey="semester" stroke="#737373" fontSize={11} />
                          <YAxis domain={[0, 4]} stroke="#737373" fontSize={12} />
                          <Tooltip formatter={(value: number) => [value?.toFixed?.(2) ?? '—', 'GPA']} />
                          <Area type="monotone" dataKey="gpa" stroke="#DC2626" fill="url(#studentGpa)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ResourceState>
              </Card>

              <Card title="Key Metrics" subtitle="Current semester">
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-neutral-600 dark:text-neutral-400">Current GPA</span>
                      <span className="text-sm font-bold text-neutral-900 dark:text-white">{fmt(student.gpa, '', 2)}</span>
                    </div>
                    <ProgressBar value={student.gpa ?? 0} max={4} size="md" color="bg-red-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-neutral-600 dark:text-neutral-400">Attendance</span>
                      <span className="text-sm font-bold text-neutral-900 dark:text-white">{fmt(d.attendance_rate, '%', 0)}</span>
                    </div>
                    <ProgressBar value={d.attendance_rate} size="md" color="bg-orange-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-neutral-600 dark:text-neutral-400">Active Courses</span>
                      <span className="text-sm font-bold text-neutral-900 dark:text-white">{d.enrollments.length}</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-neutral-600 dark:text-neutral-400">Dropout Risk</span>
                      <span className="text-sm font-bold text-red-600">{fmt(r?.dropout_probability, '%', 0)}</span>
                    </div>
                    <ProgressBar value={r?.dropout_probability ?? 0} size="md" />
                  </div>
                </div>
              </Card>
            </div>

            {/* Predictions & Interventions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="AI Predictions" subtitle="Multi-target forecasting (Team 2)">
                {r ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2"><TrendingDown className="w-4 h-4 text-red-600" /><span className="text-sm font-medium text-neutral-900 dark:text-white">Dropout Probability</span></div>
                        <span className="text-lg font-bold text-red-600">{fmt(r.dropout_probability, '%', 0)}</span>
                      </div>
                      <ProgressBar value={r.dropout_probability ?? 0} size="sm" className="mt-2" />
                    </div>
                    <div className="p-4 rounded-lg bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-orange-600" /><span className="text-sm font-medium text-neutral-900 dark:text-white">Graduation Delay</span></div>
                        <span className="text-lg font-bold text-orange-600">{fmt(r.graduation_delay_likelihood, '%', 0)}</span>
                      </div>
                      <ProgressBar value={r.graduation_delay_likelihood ?? 0} size="sm" className="mt-2" color="bg-orange-500" />
                    </div>
                    <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2"><Award className="w-4 h-4 text-emerald-600" /><span className="text-sm font-medium text-neutral-900 dark:text-white">Scholarship Eligibility</span></div>
                        <span className="text-lg font-bold text-emerald-600">{fmt(r.scholarship_eligibility, '%', 0)}</span>
                      </div>
                      <ProgressBar value={r.scholarship_eligibility ?? 0} size="sm" className="mt-2" color="bg-emerald-500" />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500 text-center py-8">Predictions appear once a risk assessment exists.</p>
                )}
              </Card>

              <Card title="My Intervention Plans" subtitle={`${d.active_interventions} active or pending`}>
                <ResourceState resource={plans} compact emptyTitle="No active interventions" emptyMessage="You're doing great!">
                  {list => (
                    <div className="space-y-3">
                      {list.map(plan => (
                        <div key={plan.id} className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-700">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{plan.title}</h4>
                              <p className="text-xs text-neutral-500 mt-0.5">{plan.description}</p>
                            </div>
                            <Badge variant={plan.priority === 'high' ? 'critical' : plan.priority === 'medium' ? 'warning' : 'normal'}>{plan.priority}</Badge>
                          </div>
                          <div className="mt-3 space-y-2">
                            {plan.actions.map(action => (
                              <div key={action.id} className="flex items-center gap-2">
                                <div className={cn('w-4 h-4 rounded border flex items-center justify-center', action.completed ? 'bg-red-600 border-red-600' : 'border-neutral-300 dark:border-neutral-600')}>
                                  {action.completed && <Zap className="w-2.5 h-2.5 text-white" />}
                                </div>
                                <span className={cn('text-xs', action.completed ? 'text-neutral-400 line-through' : 'text-neutral-700 dark:text-neutral-300')}>{action.description}</span>
                              </div>
                            ))}
                          </div>
                          {plan.deadline && (
                            <div className="flex items-center gap-1 mt-3 text-xs text-neutral-500">
                              <Calendar className="w-3 h-3" /><span>Due {new Date(plan.deadline).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </ResourceState>
              </Card>
            </div>

            {/* Achievements (Team 2 engagement analytics) */}
            <Card title="Achievements" subtitle="Your progress and badges">
              <ResourceState resource={engagement} compact emptyTitle="No achievements yet">
                {g => (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 text-center">
                        <Award className="w-8 h-8 text-red-600 mx-auto" />
                        <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-2">{g.level}</p>
                        <p className="text-xs text-neutral-500">Current Level</p>
                        {g.points_to_next !== null && g.next_level && (
                          <div className="mt-3">
                            <ProgressBar value={g.points} max={g.points + g.points_to_next} size="sm" color="bg-red-500" />
                            <p className="text-xs text-neutral-500 mt-1">{g.points_to_next} pts to {g.next_level}</p>
                          </div>
                        )}
                      </div>
                      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 text-center">
                        <Flame className="w-8 h-8 text-amber-600 mx-auto" />
                        <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-2">{g.streak_days}</p>
                        <p className="text-xs text-neutral-500">Day Streak</p>
                      </div>
                      <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 text-center">
                        <Target className="w-8 h-8 text-emerald-600 mx-auto" />
                        <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-2">{g.points}</p>
                        <p className="text-xs text-neutral-500">Total Points</p>
                        {g.percentile !== null && <p className="text-xs text-emerald-600 mt-2 font-medium">Top {100 - g.percentile}% of class</p>}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {g.badges.map((badge, i) => (
                        <div key={i} className={cn('flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium', badge.earned
                          ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/30'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 border border-neutral-200 dark:border-neutral-700')}>
                          <Award className="w-3 h-3" />{badge.name}{badge.earned && <Zap className="w-3 h-3" />}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </ResourceState>
            </Card>
          </div>
        );
      }}
    </ResourceState>
  );
}
