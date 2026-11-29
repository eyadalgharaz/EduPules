// src/pages/ta/TATracking.tsx
// Data: Team 1 TA workspace (students) + Team 1 teaching schedule (sessions).
// "Notify Doctor" → Team 3 notifications contract (POST /notifications).
// Follow-up notes are not persisted yet (no contract) — the field says so.
import { useState } from 'react';
import { Calendar, Send, TrendingDown, AlertTriangle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { ResourceState, MutationError } from '../../components/ui/ResourceState';
import { useResource, useMutation } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';
import { PlatformAPI } from '../../modules/platform/api';
import { useTAWorkspace, sectionLabel } from './useTAWorkspace';

const BELOW_AVERAGE_THRESHOLD = 70; // display threshold; regulation-driven value comes from Team 1

export function TATracking() {
  const ws = useTAWorkspace();
  const schedule = useResource(() => AcademicAPI.me.teachingSchedule(), []);
  const notify = useMutation(PlatformAPI.notifications.send);
  const [notified, setNotified] = useState<Record<string, boolean>>({});

  const gradeColor = (g: number | null) => g === null ? 'text-neutral-400' : g >= 80 ? 'text-green-600' : g >= 60 ? 'text-amber-600' : 'text-red-600';
  const pctColor   = (p: number) => p >= 25 ? 'text-red-600' : p >= 15 ? 'text-amber-600' : 'text-neutral-900 dark:text-white';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Student Tracking</h1>
        <p className="text-sm text-neutral-500 mt-0.5">Monitor below-average students and log follow-ups</p>
      </div>

      <ResourceState resource={ws} emptyTitle="No students assigned yet">
        {d => {
          const belowAvg = d.students.filter(s => s.labGrade !== null && s.labGrade < BELOW_AVERAGE_THRESHOLD);
          const extra = schedule.data?.filter(e => e.type === 'extra').length;
          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="Below Average" value={belowAvg.length} subtitle={`Grade < ${BELOW_AVERAGE_THRESHOLD}%`} icon={TrendingDown} color="red" />
                <StatCard title="Extra Sessions" value={extra ?? '—'} subtitle="In your teaching schedule" icon={Calendar} color="orange" />
                <StatCard title="Absence Alerts" value={d.alerts.length} subtitle="Absence ≥ 15%" icon={AlertTriangle} color="blue" />
              </div>

              <Card title="Below-Average Students" subtitle={`Grade below ${BELOW_AVERAGE_THRESHOLD}% in my sections`}>
                <MutationError error={notify.error} />
                <div className="space-y-4 mt-2">
                  {belowAvg.length === 0 && <p className="text-sm text-neutral-500 text-center py-6">No students below the threshold.</p>}
                  {belowAvg.map(s => (
                    <div key={s.id} className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-red-700">{s.name.charAt(0)}</span>
                          </div>
                          <div>
                            <p className="font-semibold text-neutral-900 dark:text-white">{s.name}</p>
                            <p className="text-xs text-neutral-500">{sectionLabel(s)} · {s.studentId ?? '—'}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-bold text-red-600">{s.labGrade}%</span>
                          <p className="text-xs text-neutral-500">Course grade</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        {([
                          ['Quiz 1', s.quiz1 === null ? '—' : `${s.quiz1}%`, gradeColor(s.quiz1)],
                          ['Quiz 2', s.quiz2 === null ? '—' : `${s.quiz2}%`, gradeColor(s.quiz2)],
                          ['Absences', `${s.absencePct}%`, pctColor(s.absencePct)],
                        ] as const).map(([label, val, cls]) => (
                          <div key={label} className="p-2 rounded-lg bg-white dark:bg-neutral-700 text-center">
                            <p className="text-xs text-neutral-500">{label}</p>
                            <p className={`text-sm font-bold ${cls}`}>{val}</p>
                          </div>
                        ))}
                      </div>
                      <textarea disabled placeholder="Follow-up notes — will be saved once the intervention-notes API (Team 2) is available"
                        rows={2}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-700 text-neutral-500 resize-none" />
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="danger" disabled={notify.pending || notified[String(s.id)]}
                          onClick={async () => {
                            const r = await notify.run({
                              recipient: { role: 'professor', context: { student_id: s.id } },
                              title: 'Student below average', category: 'academic.low_grade', priority: 'medium',
                              message: `${s.name} (${s.studentId ?? s.id}) has a course grade of ${s.labGrade}%.`,
                            });
                            if (r) setNotified(n => ({ ...n, [String(s.id)]: true }));
                          }}>
                          <Send className="w-3.5 h-3.5" /> {notified[String(s.id)] ? 'Doctor notified' : 'Notify Doctor'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          );
        }}
      </ResourceState>

      <Card title="Office Hours & Extra Sessions">
        <ResourceState resource={schedule} compact emptyTitle="No office hours or extra sessions scheduled">
          {events => (
            <div className="space-y-3">
              {events.filter(e => e.type === 'office' || e.type === 'extra').map((e, i) => (
                <div key={i} className={`flex items-center justify-between p-3 rounded-lg border-l-4 ${e.type === 'office' ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : 'border-red-500 bg-red-50 dark:bg-red-950/20'}`}>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">{e.label}</p>
                    <p className="text-xs text-neutral-500">{e.day} · {e.time} · {e.room ?? '—'}</p>
                  </div>
                  <span className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Scheduled</span>
                </div>
              ))}
            </div>
          )}
        </ResourceState>
      </Card>
    </div>
  );
}
