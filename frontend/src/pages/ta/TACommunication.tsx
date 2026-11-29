// src/pages/ta/TACommunication.tsx
// Announcements: Team 3 (implemented via /analytics/ta-announcements).
// Forum + direct messages: Team 3 messaging contract (not implemented yet).
import { useMemo, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ResourceState, MutationError } from '../../components/ui/ResourceState';
import { useResource, useMutation } from '../../lib/useResource';
import { PlatformAPI } from '../../modules/platform/api';
import { useTAWorkspace, sectionsOf, sectionLabel } from './useTAWorkspace';

type Tab = 'announcements' | 'forum' | 'dm';

export function TACommunication() {
  const [tab, setTab]           = useState<Tab>('announcements');
  const [newTitle, setNewTitle] = useState('');
  const [newMsg, setNewMsg]     = useState('');
  const [newSec, setNewSec]     = useState('Both');
  const [dmSearch, setDmSearch] = useState('');
  const [sentMsg, setSentMsg]   = useState<string | null>(null);

  const ws = useTAWorkspace();
  const sections = useMemo(() => sectionsOf(ws.data?.students ?? []), [ws.data]);
  const announcements = useResource(() => PlatformAPI.announcements.forTeachingStaff(), []);
  const forum = useResource(() => PlatformAPI.forum.posts(), [], { enabled: tab === 'forum' });
  const send = useMutation(PlatformAPI.announcements.createForSection);

  const priorityStyle: Record<string, string> = {
    high:   'border-red-500   bg-red-50   dark:bg-red-950/20',
    medium: 'border-amber-500 bg-amber-50 dark:bg-amber-950/20',
    low:    'border-blue-500  bg-blue-50  dark:bg-blue-950/20',
  };

  const onSend = async () => {
    setSentMsg(null);
    const r = await send.run({ title: newTitle, content: newMsg, section: newSec });
    if (r) { setNewTitle(''); setNewMsg(''); setSentMsg('Announcement published.'); announcements.reload(); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Communication</h1>
        <p className="text-sm text-neutral-500 mt-0.5">Announcements, Q&A forum, and direct messaging</p>
      </div>

      <div className="flex gap-2">
        {([['announcements', 'Announcements'], ['forum', 'Q&A Forum'], ['dm', 'Direct Messages']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id
              ? 'bg-red-600 text-white'
              : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'announcements' && (
        <div className="space-y-4">
          <Card title="Send Announcement">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Target Section</label>
                <select value={newSec} onChange={e => setNewSec(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30">
                  <option value="Both">All my sections</option>
                  {sections.map(s => <option key={s} value={s}>{s} only</option>)}
                </select>
              </div>
              <Input label="Title" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Announcement title…" />
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Message</label>
                <textarea value={newMsg} onChange={e => setNewMsg(e.target.value)} rows={4} placeholder="Write your message…"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 resize-none" />
              </div>
              <MutationError error={send.error} />
              {sentMsg && <p role="status" className="text-xs text-green-700 dark:text-green-400">{sentMsg}</p>}
              <Button disabled={send.pending || !newTitle.trim() || !newMsg.trim()} onClick={onSend}>
                <Send className="w-4 h-4" /> {send.pending ? 'Sending…' : 'Send Announcement'}
              </Button>
            </div>
          </Card>

          <Card title="Recent Announcements">
            <ResourceState resource={announcements} compact emptyTitle="No announcements yet">
              {list => (
                <div className="space-y-3">
                  {list.map(a => (
                    <div key={a.id} className={`p-4 rounded-lg border-l-4 ${priorityStyle[a.priority] ?? priorityStyle.low}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-neutral-900 dark:text-white">{a.title}</p>
                          <p className="text-xs text-neutral-500 mt-1">{a.date} · {a.section ?? 'All sections'}</p>
                        </div>
                        <Badge variant={a.priority === 'high' ? 'critical' : a.priority === 'medium' ? 'warning' : 'info'}>{a.priority}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ResourceState>
          </Card>
        </div>
      )}

      {tab === 'forum' && (
        <Card title="Section Q&A Forum" subtitle="Students ask questions without sharing contact info">
          <ResourceState resource={forum} emptyTitle="No forum questions yet">
            {posts => (
              <div className="space-y-3">
                {posts.map(q => (
                  <div key={q.id} className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-blue-700">{q.author_name.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-neutral-900 dark:text-white">{q.author_name}</p>
                          <p className="text-xs text-neutral-500">{q.course_code ?? ''} · {q.created_at.slice(0, 10)}</p>
                        </div>
                      </div>
                      <Badge variant="info">{q.replies} replies</Badge>
                    </div>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">{q.title}</p>
                  </div>
                ))}
              </div>
            )}
          </ResourceState>
        </Card>
      )}

      {tab === 'dm' && (
        <Card title="Direct Messages" subtitle="Message students without sharing phone numbers">
          <div className="mb-4">
            <Input placeholder="Search student…" value={dmSearch} onChange={e => setDmSearch(e.target.value)} />
          </div>
          <ResourceState resource={ws} compact emptyTitle="No students assigned yet">
            {d => (
              <div className="space-y-1">
                {d.students.filter(s => s.name.toLowerCase().includes(dmSearch.toLowerCase())).map(s => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                        <span className="text-sm font-bold text-red-700">{s.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-neutral-900 dark:text-white">{s.name}</p>
                        <p className="text-xs text-neutral-500">{sectionLabel(s)}</p>
                      </div>
                    </div>
                    <button disabled title="Direct messaging (Team 3 · POST /api/v1/messages/threads) is not implemented yet"
                      className="p-2 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-300 cursor-not-allowed" aria-label={`Message ${s.name}`}>
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </ResourceState>
        </Card>
      )}
    </div>
  );
}
