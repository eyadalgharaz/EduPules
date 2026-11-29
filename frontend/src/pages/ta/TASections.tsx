// src/pages/ta/TASections.tsx
// Data: Team 1 — GET /analytics/ta-sections (sections) + TA workspace (students).
// "Create Section" calls the Team 1 contract POST /sections (shows a real error
// until the endpoint exists — it no longer closes the modal pretending success).
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ResourceState, MutationError } from '../../components/ui/ResourceState';
import { useResource, useMutation } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';
import { useTAWorkspace } from './useTAWorkspace';

export function TASections() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', course_id: '', schedule: '', room: '', capacity: '' });
  const sections = useResource(() => AcademicAPI.ta.sections(), []);
  const ws = useTAWorkspace();
  const create = useMutation(AcademicAPI.sections.create);

  const submit = async () => {
    const ok = await create.run({
      course_id: form.course_id, name: form.name, room: form.room || undefined,
      capacity: form.capacity ? Number(form.capacity) : undefined,
      schedule: form.schedule ? { label: form.schedule } : undefined,
    });
    if (ok) { setShowModal(false); sections.reload(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Section Management</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Manage lab sections and student assignments</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" /> Create Section
        </Button>
      </div>

      <ResourceState resource={sections} emptyTitle="No sections assigned"
        emptyMessage="Sections are created by your department (Team 1 academic module) and assigned to you.">
        {secs => (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {secs.map(sec => {
              const students = (ws.data?.students ?? []).filter(s => s.section === sec.name);
              const cap = sec.capacity ?? 0;
              const pct = cap > 0 ? (sec.enrolled / cap) * 100 : 0;
              return (
                <Card key={sec.id} title={sec.name} subtitle={sec.course}>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      ['Day & Time', [sec.day, sec.time].filter(Boolean).join(' ') || '—'],
                      ['Room', sec.room ?? '—'],
                      ['Enrolled / Cap', `${sec.enrolled} / ${sec.capacity ?? '—'}`],
                      ['Status', null],
                    ].map(([label, value], i) => (
                      <div key={i} className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                        <p className="text-xs text-neutral-500">{label}</p>
                        {value
                          ? <p className="text-sm font-semibold text-neutral-900 dark:text-white mt-1">{value}</p>
                          : <Badge variant="active" className="mt-1">Active</Badge>}
                      </div>
                    ))}
                  </div>

                  {cap > 0 && (
                    <>
                      <ProgressBar value={pct} />
                      <p className="text-xs text-neutral-500 mt-1">{Math.round(pct)}% capacity</p>
                    </>
                  )}

                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wide">Students</p>
                    {ws.status === 'loading' && <p className="text-xs text-neutral-500">Loading students…</p>}
                    {ws.status !== 'loading' && students.length === 0 && (
                      <p className="text-xs text-neutral-500">No students assigned to this section.</p>
                    )}
                    {students.map(s => (
                      <div key={s.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-red-100 flex items-center justify-center">
                            <span className="text-xs font-bold text-red-700">{s.name.charAt(0)}</span>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-neutral-900 dark:text-white">{s.name}</p>
                            <p className="text-xs text-neutral-500">{s.studentId ?? '—'}</p>
                          </div>
                        </div>
                        <Badge variant={s.status}>{s.absencePct}%</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ResourceState>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Create New Section</h3>
              <button onClick={() => setShowModal(false)} aria-label="Close">
                <X className="w-5 h-5 text-neutral-400 hover:text-neutral-600" />
              </button>
            </div>
            <div className="space-y-4">
              <Input label="Section Name" placeholder="e.g. Sec 3" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <Input label="Course ID" placeholder="Course identifier" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))} />
              <Input label="Day & Time" placeholder="e.g. Mon/Wed 13:00" value={form.schedule} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} />
              <Input label="Room" placeholder="e.g. Lab 7" value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} />
              <Input label="Capacity" type="number" placeholder="20" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} />
              <MutationError error={create.error} />
              <div className="flex gap-3 pt-2">
                <Button variant="secondary" className="flex-1 justify-center" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button className="flex-1 justify-center" disabled={create.pending || !form.name || !form.course_id} onClick={submit}>
                  {create.pending ? 'Creating…' : 'Create Section'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
