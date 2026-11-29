// src/pages/ta/TAMaterials.tsx
// Data: Team 1 course-materials contract (GET/POST/DELETE /materials). Until
// Team 1 implements it the page shows a "not connected yet" state; uploads and
// deletes report their real outcome instead of alert('Uploaded!').
import { useMemo, useRef, useState } from 'react';
import { Upload, Trash2, FileText, Video, X, ExternalLink } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { StatCard } from '../../components/ui/StatCard';
import { ResourceState, MutationError } from '../../components/ui/ResourceState';
import { useResource, useMutation } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';

export function TAMaterials() {
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [week, setWeek] = useState('1');
  const [type, setType] = useState<'pdf' | 'video' | 'other'>('pdf');
  const fileRef = useRef<HTMLInputElement>(null);
  const materials = useResource(() => AcademicAPI.materials.mine(), []);
  const upload = useMutation(AcademicAPI.materials.upload);
  const remove = useMutation(AcademicAPI.materials.remove);

  const list = useMemo(() => materials.data ?? [], [materials.data]);
  const weeks = useMemo(() => [...new Set(list.map(m => m.week).filter((w): w is number => w !== null))].sort((a, b) => a - b), [list]);

  const submit = async () => {
    const f = fileRef.current?.files?.[0];
    if (!f) return;
    const form = new FormData();
    form.append('file', f); form.append('title', title); form.append('week', week); form.append('type', type);
    const r = await upload.run(form);
    if (r) { setShowUpload(false); setTitle(''); materials.reload(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Lab Materials</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Manuals, solutions, recordings — organized by week</p>
        </div>
        <Button onClick={() => setShowUpload(true)}>
          <Upload className="w-4 h-4" /> Upload Material
        </Button>
      </div>

      <MutationError error={remove.error} />

      <ResourceState resource={materials} emptyTitle="No materials uploaded yet" emptyMessage="Upload lab manuals, solutions or recordings for your sections.">
        {() => (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard title="PDFs" value={list.filter(m => m.type === 'pdf').length} subtitle="Lab documents" icon={FileText} color="red" />
              <StatCard title="Videos" value={list.filter(m => m.type === 'video').length} subtitle="Screen recordings" icon={Video} color="blue" />
              <StatCard title="Weeks Covered" value={weeks.length} subtitle="With at least one item" icon={FileText} color="green" />
            </div>

            {weeks.map(w => {
              const mats = list.filter(m => m.week === w);
              return (
                <Card key={w} title={`Week ${w}`} subtitle={`${mats.length} material${mats.length !== 1 ? 's' : ''}`}>
                  <div className="space-y-2">
                    {mats.map(m => (
                      <div key={m.id} className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${m.type === 'video' ? 'bg-blue-100' : 'bg-red-100'}`}>
                            {m.type === 'video' ? <Video className="w-4 h-4 text-blue-600" /> : <FileText className="w-4 h-4 text-red-600" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-neutral-900 dark:text-white">{m.title}</p>
                            <p className="text-xs text-neutral-500">Uploaded {m.uploaded_at.slice(0, 10)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="info">{m.type.toUpperCase()}</Badge>
                          {m.url && (
                            <a href={m.url} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors" aria-label={`Open ${m.title}`}>
                              <ExternalLink className="w-4 h-4 text-neutral-500" />
                            </a>
                          )}
                          <button onClick={async () => { await remove.run(m.id); materials.reload(); }}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors" aria-label={`Delete ${m.title}`}>
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </>
        )}
      </ResourceState>

      {showUpload && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Upload Material</h3>
              <button onClick={() => setShowUpload(false)} aria-label="Close"><X className="w-5 h-5 text-neutral-400 hover:text-neutral-600" /></button>
            </div>
            <div className="space-y-4">
              <Input label="Title" placeholder="e.g. Lab 4 – Graphs" value={title} onChange={e => setTitle(e.target.value)} />
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Week</label>
                <select value={week} onChange={e => setWeek(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none">
                  {Array.from({ length: 14 }, (_, i) => <option key={i + 1} value={i + 1}>Week {i + 1}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Type</label>
                <select value={type} onChange={e => setType(e.target.value as typeof type)} className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none">
                  <option value="pdf">PDF Document</option>
                  <option value="video">Screen Recording</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <label className="block border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-red-400 rounded-lg p-8 text-center cursor-pointer transition-colors">
                <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                <p className="text-sm text-neutral-500">Click to choose a file</p>
                <p className="text-xs text-neutral-400 mt-1">PDF, MP4 up to 50MB</p>
                <input ref={fileRef} type="file" accept=".pdf,.mp4,video/*,application/pdf" className="sr-only" />
              </label>
              <MutationError error={upload.error} />
              <div className="flex gap-3">
                <Button variant="secondary" className="flex-1 justify-center" onClick={() => setShowUpload(false)}>Cancel</Button>
                <Button className="flex-1 justify-center" disabled={upload.pending || !title} onClick={submit}>
                  {upload.pending ? 'Uploading…' : 'Upload'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
