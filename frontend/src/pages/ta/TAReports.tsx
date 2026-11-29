// src/pages/ta/TAReports.tsx
// Data: Team 1 — GET /analytics/ta-report?weeks_back=N (real aggregates).
// Previously: hardcoded WEEK_DATA / TREND objects and an invented "Sec 2" series.
import { useState } from 'react';
import { Download, Send, CalendarDays, BarChart3, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { ResourceState, MutationError, fmt } from '../../components/ui/ResourceState';
import { useResource, useMutation } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';
import { PlatformAPI } from '../../modules/platform/api';

const WEEKS_BACK_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7];

export function TAReports() {
  const [weeksBack, setWeeksBack] = useState(0);
  const report = useResource(() => AcademicAPI.ta.report(weeksBack), [weeksBack], { isEmpty: () => false });
  const notify = useMutation(PlatformAPI.notifications.send);
  const [sent, setSent] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Weekly Reports</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Attendance · grades · problem students</p>
        </div>
        <div className="flex gap-2">
          <select value={weeksBack} onChange={e => { setWeeksBack(Number(e.target.value)); setSent(false); }}
            className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none">
            {WEEKS_BACK_OPTIONS.map(w => <option key={w} value={w}>{w === 0 ? 'This week' : `${w} week${w > 1 ? 's' : ''} ago`}</option>)}
          </select>
          <Button variant="secondary" disabled title="PDF export uses Team 3 export jobs (POST /api/v1/export-jobs) — not implemented yet">
            <Download className="w-4 h-4" /> Export PDF
          </Button>
        </div>
      </div>

      <ResourceState resource={report}>
        {d => (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <StatCard title="Attendance" value={fmt(d.attendance_rate, '%')} subtitle={d.week_start ? `Week of ${d.week_start}` : 'Selected week'} icon={CalendarDays} color="green" />
              <StatCard title="Avg Grade" value={fmt(d.avg_grade, '%')} subtitle="Active enrollments" icon={BarChart3} color="red" />
              <StatCard title="Problem Students" value={d.problem_count} subtitle="Average below 70%" icon={AlertTriangle} color="orange" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Week-to-Week Grade Trend" subtitle="Average recorded grade per week">
                {d.trend.length === 0 ? (
                  <p className="text-sm text-neutral-500 text-center py-16">No grades recorded in the last 8 weeks.</p>
                ) : (
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={d.trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="avg_grade" name="Avg grade" fill="#DC2626" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>

              <Card title={`${d.week_label} Summary`} subtitle="Generated from recorded data">
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                    <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1">Notes</p>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">{d.notes}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                    <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-3">Problem Students</p>
                    {d.problem_students.length === 0 && <p className="text-sm text-neutral-500">None this week.</p>}
                    {d.problem_students.map(s => (
                      <div key={s.id} className="flex items-center justify-between py-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-red-700">{s.name.charAt(0)}</span>
                          </div>
                          <span className="text-sm text-neutral-700 dark:text-neutral-300">{s.name}</span>
                        </div>
                        <span className="text-sm font-bold text-red-600">{s.labGrade}%</span>
                      </div>
                    ))}
                  </div>
                  <MutationError error={notify.error} />
                  <Button className="w-full justify-center" disabled={notify.pending || sent}
                    onClick={async () => {
                      const r = await notify.run({
                        recipient: { role: 'professor' }, category: 'academic.ta_weekly_report', priority: 'low',
                        title: `TA weekly report — ${d.week_label}`, message: d.notes,
                      });
                      if (r) setSent(true);
                    }}>
                    <Send className="w-4 h-4" /> {sent ? 'Report sent' : 'Send Report to Doctor'}
                  </Button>
                </div>
              </Card>
            </div>
          </>
        )}
      </ResourceState>
    </div>
  );
}
