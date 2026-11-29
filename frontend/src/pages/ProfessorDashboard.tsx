// src/pages/ProfessorDashboard.tsx
// Composite page (shell owner: Team 1). Widgets:
//   • KPIs                   → Team 1  GET /analytics/professor-dashboard  (implemented)
//   • my students + risk     → Team 1  GET /me/students (risk fields joined from Team 2)  (contract)
//   • risk factor detail     → Team 2  GET /ai/assess/student/{id}/latest   (implemented)
//   • course performance     → Team 1  GET /me/course-performance          (contract)
//   • performance dimensions → Team 2  GET /ai/insights/me/cohort-dimensions (contract)
// Previously: mockStudents/mockRiskAssessments/mockCourses, hardcoded "74.2%", static charts.
import { useState } from 'react';
import { Users, BookOpen, AlertTriangle, BarChart3 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { StatCard } from '../components/ui/StatCard';
import { ResourceState, fmt } from '../components/ui/ResourceState';
import { useResource } from '../lib/useResource';
import { AcademicAPI } from '../modules/academic/api';
import { AIAPI2 } from '../modules/ai/api';
import { cn } from '../lib/utils';

const riskColors: Record<string, string> = {
  Normal: 'bg-emerald-500', Low: 'bg-yellow-500', High: 'bg-orange-500', Critical: 'bg-red-500',
};

function RiskDetail({ studentId }: { studentId: number | string }) {
  const r = useResource(() => AIAPI2.risk.latestForStudent(studentId), [studentId]);
  return (
    <div className="mt-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg space-y-2">
      <ResourceState resource={r} compact>
        {risk => (
          <>
            {([['Grades Impact', risk.grades_impact], ['Attendance Impact', risk.attendance_impact], ['Activity Impact', risk.activity_impact], ['Dropout Probability', risk.dropout_probability]] as const).map(([l, v]) => (
              <div key={l} className="flex justify-between text-xs">
                <span className="text-neutral-500">{l}</span>
                <span className={cn('font-medium', l === 'Dropout Probability' && 'text-red-600')}>{fmt(v, '%', 0)}</span>
              </div>
            ))}
          </>
        )}
      </ResourceState>
    </div>
  );
}

export function ProfessorDashboard() {
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const dash = useResource(() => AcademicAPI.professor.dashboard(), [], { isEmpty: () => false });
  const students = useResource(() => AcademicAPI.professor.students(), []);
  const performance = useResource(() => AcademicAPI.professor.coursePerformance(), []);
  const dimensions = useResource(() => AIAPI2.insights.cohortDimensions(), []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Professor Dashboard</h1>
        <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">Monitor your courses and student performance</p>
      </div>

      <ResourceState resource={dash}>
        {d => (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="My Students" value={d.total_students} icon={Users} color="red" />
            <StatCard title="At Risk" value={d.at_risk} subtitle="High or critical" icon={AlertTriangle} color="orange" />
            <StatCard title="Avg GPA" value={fmt(d.avg_gpa, '', 2)} subtitle={`Attendance ${fmt(d.attendance_rate, '%')}`} icon={BarChart3} color="blue" />
            <StatCard title="Courses" value={d.courses.length} subtitle="Assigned to you" icon={BookOpen} color="purple" />
          </div>
        )}
      </ResourceState>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Risk Heatmap" subtitle="Students by risk level">
          <ResourceState resource={students} compact emptyTitle="No students enrolled in your courses">
            {list => (
              <div className="space-y-3">
                {list.map(student => {
                  const key = String(student.id);
                  return (
                    <div key={key} className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer transition-colors"
                      onClick={() => setSelectedStudent(selectedStudent === key ? null : key)}>
                      <div className={cn('w-3 h-12 rounded-full', (student.risk_level && riskColors[student.risk_level]) || 'bg-neutral-300')} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-neutral-900 dark:text-white">{student.name}</p>
                          <Badge variant={(student.risk_level?.toLowerCase() ?? 'normal') as never}>{student.risk_level ?? 'Not assessed'}</Badge>
                        </div>
                        {selectedStudent === key && <RiskDetail studentId={student.id} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ResourceState>
        </Card>

        <Card title="Course Performance" subtitle="Score distribution by course">
          <ResourceState resource={performance} compact emptyTitle="No graded work yet">
            {rows => (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                    <XAxis dataKey="code" stroke="#737373" fontSize={11} />
                    <YAxis stroke="#737373" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e5e5', borderRadius: '8px' }} />
                    <Bar dataKey="average" fill="#DC2626" radius={[4, 4, 0, 0]} name="Average" />
                    <Bar dataKey="highest" fill="#F87171" radius={[4, 4, 0, 0]} name="Highest" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ResourceState>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Student Profile" subtitle="Performance dimensions (AI)" className="lg:col-span-1">
          <ResourceState resource={dimensions} compact emptyTitle="Not enough data yet">
            {dims => (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={dims}>
                    <PolarGrid stroke="#e5e5e5" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#737373' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#a3a3a3' }} />
                    <Radar name="Performance" dataKey="score" stroke="#DC2626" fill="#DC2626" fillOpacity={0.15} strokeWidth={2} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ResourceState>
        </Card>

        <Card title="Student Rankings" subtitle="By course grade" className="lg:col-span-2">
          <ResourceState resource={students} compact emptyTitle="No students yet">
            {list => (
              <div className="space-y-2">
                {[...list].sort((a, b) => (b.grade ?? -1) - (a.grade ?? -1)).slice(0, 10).map((student, index) => (
                  <div key={student.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">
                    <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                      index === 0 ? 'bg-yellow-100 text-yellow-700' : index === 1 ? 'bg-neutral-200 text-neutral-700' : index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-neutral-100 text-neutral-500')}>
                      {index + 1}
                    </div>
                    <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
                      <span className="text-sm font-semibold text-red-700 dark:text-red-400">{student.name.charAt(0)}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">{student.name}</p>
                      <p className="text-xs text-neutral-500">{student.course_code ?? ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">{fmt(student.grade, '%', 0)}</p>
                      <p className="text-xs text-neutral-500">Grade</p>
                    </div>
                    <div className="text-right w-20">
                      <ProgressBar value={student.attendance_rate ?? 0} size="sm" />
                      <p className="text-xs text-neutral-400 mt-0.5">{fmt(student.attendance_rate, '%', 0)} attend.</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ResourceState>
        </Card>
      </div>
    </div>
  );
}
