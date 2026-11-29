// src/pages/ta/TASchedule.tsx
// Data: Team 1 contract GET /me/teaching-schedule. No hardcoded timetable.
import { RefreshCw, Users2, BookOpen, Coffee, Zap, Plus } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { ResourceState } from '../../components/ui/ResourceState';
import { useResource } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';

// UI configuration (not data)
const TYPE_STYLES: Record<string, string> = {
  section: 'border-l-red-500    bg-red-50    dark:bg-red-950/20',
  lecture: 'border-l-blue-500   bg-blue-50   dark:bg-blue-950/20',
  office:  'border-l-green-500  bg-green-50  dark:bg-green-950/20',
  extra:   'border-l-amber-500  bg-amber-50  dark:bg-amber-950/20',
};
const LEGEND = [
  { type: 'section', label: 'Lab Section',    color: 'bg-red-500'   },
  { type: 'lecture', label: 'Doctor Lecture', color: 'bg-blue-500'  },
  { type: 'office',  label: 'Office Hours',   color: 'bg-green-500' },
  { type: 'extra',   label: 'Extra Session',  color: 'bg-amber-500' },
];
const ORDER = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function TASchedule() {
  const schedule = useResource(() => AcademicAPI.me.teachingSchedule(), []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">My Schedule</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Combined calendar — sections, lectures, office hours</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled title="Swap requests are part of the Team 1 scheduling contract — not implemented yet">
            <RefreshCw className="w-4 h-4" /> Request Swap
          </Button>
          <Button disabled title="Adding events is part of the Team 1 scheduling contract — not implemented yet">
            <Plus className="w-4 h-4" /> Add Event
          </Button>
        </div>
      </div>

      <ResourceState resource={schedule} emptyTitle="No teaching schedule yet" emptyMessage="Your sections, lectures and office hours appear here once scheduled.">
        {events => {
          const count = (t: string) => events.filter(e => e.type === t).length;
          const activeDays = ORDER.filter(d => events.some(e => e.day === d));
          return (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard title="Lab Sections"   value={count('section')} subtitle="Per week" icon={Users2} color="red" />
                <StatCard title="Lectures"       value={count('lecture')} subtitle="Assisting doctor" icon={BookOpen} color="blue" />
                <StatCard title="Office Hours"   value={count('office')}  subtitle="Student support" icon={Coffee} color="green" />
                <StatCard title="Extra Sessions" value={count('extra')}   subtitle="Scheduled" icon={Zap} color="orange" />
              </div>

              <div className="flex flex-wrap gap-4">
                {LEGEND.map(l => (
                  <div key={l.type} className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${l.color}`} />
                    <span className="text-xs text-neutral-500">{l.label}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                {activeDays.map(day => (
                  <Card key={day} title={day}>
                    <div className="space-y-2">
                      {events.filter(e => e.day === day).map((e, i) => (
                        <div key={i} className={`flex items-center justify-between p-3 rounded-lg border-l-4 ${TYPE_STYLES[e.type] ?? ''}`}>
                          <div>
                            <p className="text-sm font-semibold text-neutral-900 dark:text-white">{e.label}</p>
                            <p className="text-xs text-neutral-500">{e.time} · {e.room ?? '—'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          );
        }}
      </ResourceState>
    </div>
  );
}
