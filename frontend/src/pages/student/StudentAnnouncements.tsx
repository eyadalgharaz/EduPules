// DATA: Team 3 · Platform — see team-handoffs/team-3-platform/OUTPUT/auth-api-contract.yaml
// Hardcoded arrays moved to tests/fixtures/frontend (dev/test only).
// src/pages/student/StudentAnnouncements.tsx
// University-wide and course-specific announcements and calendar

import { useState } from 'react';
import { Megaphone,  BookOpen, AlertTriangle, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { cn } from '../../lib/utils';

import { PlatformViews } from '../../modules/platform/views';
import type * as VM_platform from '../../modules/platform/viewModels';
import { useResource, combineResources, useMutation } from '../../lib/useResource';
import { PlatformAPI } from '../../modules/platform/api';
import { PageResource } from '../../components/ui/ResourceState';

// `announcements` — now loaded from Team 3 · Platform — GET /api/v1/announcements?audience=me


// `calendarEvents` — now loaded from Team 3 · Platform — GET /api/v1/calendar/events


const typeConfig = {
  urgent: { label: 'Urgent', icon: AlertTriangle, iconColor: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-900/40' },
  warning: { label: 'Warning', icon: AlertTriangle, iconColor: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-900/40' },
  info: { label: 'Info', icon: Info, iconColor: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-900/40' },
};

function StudentAnnouncementsView({ announcements, calendarEvents }: { announcements: VM_platform.AnnouncementView[]; calendarEvents: VM_platform.CalendarEventView[] }) {
  const [filter, setFilter] = useState<'all' | 'university' | 'courses'>('all');
  const [expanded, setExpanded] = useState<number | null>(1);
  const [readAll, setReadAll] = useState(false);
  const markAll = useMutation(PlatformAPI.announcements.markAllRead);

  const filtered = announcements.filter(a =>
    filter === 'all' || (filter === 'university' ? a.source === 'university' : a.source !== 'university')
  );

  const unread = announcements.filter(a => !a.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Announcements</h1>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-1">University-wide and course notifications</p>
        </div>
        {unread > 0 && !readAll && (
          <button onClick={async () => { if (await markAll.run()) setReadAll(true); }} title={markAll.error ? markAll.error.message : undefined} className="text-sm text-red-600 hover:underline font-medium">
            Mark all as read ({unread})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Announcements List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex gap-2">
            {(['all', 'university', 'courses'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={cn('px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize',
                  filter === f ? 'bg-red-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                )}>{f === 'all' ? 'All' : f === 'university' ? 'University' : 'My Courses'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.map(ann => {
              const cfg = typeConfig[ann.type as keyof typeof typeConfig];
              const Icon = cfg.icon;
              const isExpanded = expanded === ann.id;
              const isUnread = !ann.read && !readAll;

              return (
                <div key={ann.id} className={cn('rounded-xl border overflow-hidden', cfg.border, isUnread && 'shadow-sm')}>
                  <button
                    onClick={() => setExpanded(isExpanded ? null : ann.id)}
                    className={cn('w-full flex items-start gap-3 p-4 text-left', cfg.bg)}
                  >
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5', isUnread ? 'bg-white dark:bg-neutral-900' : 'bg-white/60 dark:bg-neutral-900/60')}>
                      <Icon className={cn('w-4 h-4', cfg.iconColor)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            {ann.source !== 'university' ? (
                              <div className="flex items-center gap-1">
                                <BookOpen className="w-3 h-3 text-neutral-500" />
                                <span className="text-xs font-semibold text-neutral-500">{ann.source}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <Megaphone className="w-3 h-3 text-neutral-500" />
                                <span className="text-xs text-neutral-500">University</span>
                              </div>
                            )}
                            {isUnread && <span className="w-2 h-2 rounded-full bg-red-600" />}
                          </div>
                          <p className={cn('text-sm font-semibold text-neutral-900 dark:text-white', isUnread && 'font-bold')}>{ann.title}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-xs text-neutral-400">{ann.date}</span>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-neutral-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                        </div>
                      </div>
                      {!isExpanded && <p className="text-xs text-neutral-500 mt-1 truncate">{ann.body}</p>}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-2 bg-white dark:bg-neutral-900">
                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{ann.body}</p>
                      <p className="text-xs text-neutral-400 mt-2">{ann.date} at {ann.time}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Academic Calendar */}
        <div>
          <Card title="Academic Calendar" subtitle="Important dates ahead">
            <div className="space-y-2">
              {calendarEvents.map((ev, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-neutral-50 dark:border-neutral-800 last:border-0">
                  <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', ev.color)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">{ev.event}</p>
                    <p className="text-xs text-neutral-400">{ev.date}</p>
                  </div>
                  <Badge variant={ev.type === 'exam' ? 'critical' : ev.type === 'deadline' ? 'warning' : 'normal'} className="text-xs shrink-0">
                    {ev.type}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}


export function StudentAnnouncements() {
  const announcements = useResource(() => PlatformViews.myAnnouncements(), []);
  const calendarEvents = useResource(() => PlatformViews.calendar(), []);
  const page = combineResources({ announcements, calendarEvents });
  return (
    <PageResource resource={page} title="Announcements" subtitle="University, faculty and course announcements"
      emptyTitle="No announcements" renderEmpty>
      {d => <StudentAnnouncementsView {...(d as { announcements: VM_platform.AnnouncementView[]; calendarEvents: VM_platform.CalendarEventView[] })} />}
    </PageResource>
  );
}
