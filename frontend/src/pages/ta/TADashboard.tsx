// src/pages/ta/TADashboard.tsx
// Data: Team 1 TA workspace (GET /analytics/ta-full-dashboard). No mock data.
import { useNavigate } from 'react-router-dom';
import { Users, AlertTriangle, BarChart3, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ResourceState, fmt } from '../../components/ui/ResourceState';
import { useTAWorkspace, sectionsOf, sectionLabel } from './useTAWorkspace';

// Navigation shortcuts (UI configuration, not data)
const quickActions = [
  { label: 'Take Attendance',    path: '/ta/attendance',   color: 'bg-red-600'    },
  { label: 'Enter Grades',       path: '/ta/grading',      color: 'bg-blue-600'   },
  { label: 'Send Announcement',  path: '/ta/communication',color: 'bg-green-600'  },
  { label: 'Weekly Report',      path: '/ta/reports',      color: 'bg-purple-600' },
];

export function TADashboard() {
  const navigate = useNavigate();
  const ws = useTAWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">TA Dashboard</h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          {ws.data?.ta_name ? `Welcome, ${ws.data.ta_name}` : 'Your sections at a glance'}
        </p>
      </div>

      <ResourceState resource={ws} emptyTitle="No students assigned yet"
        emptyMessage="Students appear here once you are assigned to course sections.">
        {d => {
          const sections = sectionsOf(d.students);
          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="My Students" value={d.total_students} subtitle={`Across ${sections.length} section${sections.length === 1 ? '' : 's'}`} icon={Users} color="red" />
                <StatCard title="At Risk" value={d.at_risk_count} subtitle={`${d.ban_risk_count} at ban threshold`} icon={AlertTriangle} color="orange" />
                <StatCard title="Avg Grade" value={fmt(d.avg_grade, '%', 0)} subtitle="Course grade average" icon={BarChart3} color="blue" />
                <StatCard title="Weeks Recorded" value={d.week_data.length} subtitle="With attendance data" icon={Calendar} color="green" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card title="Attendance Trend" subtitle="Weekly attendance rate (recorded sessions)" className="lg:col-span-2">
                  {d.week_data.length === 0 ? (
                    <p className="text-sm text-neutral-500 text-center py-16">No attendance has been recorded yet.</p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={d.week_data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                          <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="rate" name="Attendance %" stroke="#DC2626" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>

                <Card title="Absence Alerts" subtitle="Students needing attention">
                  <div className="space-y-3">
                    {d.alerts.length === 0 && (
                      <p className="text-sm text-neutral-500 text-center py-8">No absence alerts 🎉</p>
                    )}
                    {d.alerts.map(s => (
                      <div key={s.id} className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                        <div>
                          <p className="text-sm font-medium text-neutral-900 dark:text-white">{s.name}</p>
                          <p className="text-xs text-neutral-500">{sectionLabel(s)} · {s.absences} absences</p>
                        </div>
                        <Badge variant={s.status}>{s.absencePct}%</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          );
        }}
      </ResourceState>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {quickActions.map(a => (
          <button
            key={a.path}
            onClick={() => navigate(a.path)}
            className="flex flex-col items-center gap-2 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-red-300 hover:shadow-md transition-all"
          >
            <div className={`w-8 h-8 rounded-lg ${a.color} flex items-center justify-center`}>
              <span className="text-white text-xs font-bold">{a.label.charAt(0)}</span>
            </div>
            <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 text-center">{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
