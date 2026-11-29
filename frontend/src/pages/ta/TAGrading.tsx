// src/pages/ta/TAGrading.tsx
// Data: Team 1 TA workspace. Save: POST /analytics/ta-grades (course grade).
// Quiz component scores are null until Team 1 ships grade_components; they are
// shown as "—" (previously they were invented as labGrade × 0.95 / 0.90).
import { useEffect, useMemo, useState } from 'react';
import { Upload, Download, BarChart2, Star } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ResourceState, MutationError, fmt } from '../../components/ui/ResourceState';
import { useMutation } from '../../lib/useResource';
import { AcademicAPI } from '../../modules/academic/api';
import type { TAStudent } from '../../modules/academic/types';
import { useTAWorkspace, sectionsOf, sectionLabel, downloadCsv } from './useTAWorkspace';

type GradeKey = 'labGrade' | 'quiz1' | 'quiz2';

const TABS: { id: GradeKey; label: string }[] = [
  { id: 'labGrade', label: 'Course Grade' },
  { id: 'quiz1',    label: 'Quiz 1'       },
  { id: 'quiz2',    label: 'Quiz 2'       },
];

function avg(arr: TAStudent[], key: GradeKey): number | null {
  const v = arr.map(s => s[key]).filter((x): x is number => x !== null && x !== undefined);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
// Display-only letter band. The authoritative mapping comes from Team 1's
// academic regulation (academic-regulations-template.json → grading_scale).
function letterGrade(g: number) { return g >= 90 ? 'A' : g >= 80 ? 'B' : g >= 70 ? 'C' : g >= 60 ? 'D' : 'F'; }
function gradeColor(g: number) { return g >= 80 ? 'text-green-600' : g >= 60 ? 'text-amber-600' : 'text-red-600'; }
function barColor(g: number)   { return g >= 80 ? 'bg-green-500' : g >= 60 ? 'bg-amber-500' : 'bg-red-500'; }

export function TAGrading() {
  const ws = useTAWorkspace();
  const all = useMemo(() => ws.data?.students ?? [], [ws.data]);
  const sections = useMemo(() => sectionsOf(all), [all]);
  const [activeTab, setActiveTab] = useState<GradeKey>('labGrade');
  const [section, setSection] = useState<string>('All');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const save = useMutation(AcademicAPI.ta.saveGrades);
  useEffect(() => setEdits({}), [ws.data]);

  const filtered = section === 'All' ? all : all.filter(s => sectionLabel(s) === section);
  const dirty = Object.keys(edits).length > 0;

  const onSave = async () => {
    setSavedMsg(null);
    const records = Object.entries(edits)
      .map(([id, v]) => ({ student_id: Number(id), grade: Number(v) }))
      .filter(r => !Number.isNaN(r.grade) && r.grade >= 0 && r.grade <= 100);
    const res = await save.run(records);
    if (res) { setSavedMsg(`Saved ${res.saved ?? records.length} grade(s).`); ws.reload(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Grading — Lab & Practical</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Enter grades and compare sections</p>
        </div>
        <Button disabled title="Bulk import is provided by Team 3 import jobs (POST /api/v1/import-jobs) — not implemented yet">
          <Upload className="w-4 h-4" /> Upload Grades
        </Button>
      </div>

      <ResourceState resource={ws} emptyTitle="No students to grade yet">
        {() => (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {sections.slice(0, 2).map((sec, i) => (
                <StatCard key={`g-${sec}`} title={`${sec} Grade Avg`} value={fmt(avg(all.filter(s => s.section === sec), 'labGrade'), '%', 0)}
                  subtitle="Course grade" icon={BarChart2} color={i === 0 ? 'red' : 'blue'} />
              ))}
              {sections.slice(0, 2).map((sec, i) => (
                <StatCard key={`q-${sec}`} title={`${sec} Quiz 1 Avg`} value={fmt(avg(all.filter(s => s.section === sec), 'quiz1'), '%', 0)}
                  subtitle="Quiz 1" icon={Star} color={i === 0 ? 'green' : 'purple'} />
              ))}
              {sections.length === 0 && (
                <StatCard title="Grade Avg" value={fmt(avg(all, 'labGrade'), '%', 0)} subtitle="All students" icon={BarChart2} color="red" />
              )}
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex gap-2">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setActiveTab(t.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === t.id
                      ? 'bg-red-600 text-white'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'}`}>
                    {t.label}
                  </button>
                ))}
              </div>
              <select value={section} onChange={e => setSection(e.target.value)}
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30">
                <option>All</option>
                {sections.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>

            <Card title="Grade Sheet" subtitle={activeTab === 'labGrade' ? 'Edit a grade and press Save' : 'Quiz component grades are read-only until Team 1 grade components are available'}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800">
                      {['Student', 'Section', 'Grade', 'Letter'].map(h => (
                        <th key={h} className="text-left py-3 px-3 text-xs font-semibold text-neutral-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(s => {
                      const key = String(s.id);
                      const editing = activeTab === 'labGrade';
                      const raw = editing && edits[key] !== undefined ? Number(edits[key]) : s[activeTab];
                      const grade = raw === null || raw === undefined || Number.isNaN(raw) ? null : raw;
                      return (
                        <tr key={s.id} className="border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                <span className="text-xs font-bold text-red-700">{s.name.charAt(0)}</span>
                              </div>
                              <span className="font-medium text-neutral-900 dark:text-white">{s.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3"><Badge variant="info">{sectionLabel(s)}</Badge></td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              {grade !== null && <ProgressBar value={grade} size="sm" color={barColor(grade)} className="w-20" />}
                              {editing ? (
                                <input type="number" min={0} max={100} aria-label={`Grade for ${s.name}`}
                                  value={edits[key] ?? (s.labGrade ?? '')}
                                  onChange={e => setEdits(x => ({ ...x, [key]: e.target.value }))}
                                  className="w-16 text-sm px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800" />
                              ) : (
                                <span className={`text-sm font-bold ${grade !== null ? gradeColor(grade) : 'text-neutral-400'}`}>{grade ?? '—'}</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`font-bold text-sm ${grade !== null ? gradeColor(grade) : 'text-neutral-400'}`}>{grade !== null ? letterGrade(grade) : '—'}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 space-y-2">
                <MutationError error={save.error} />
                {savedMsg && <p role="status" className="text-xs text-green-700 dark:text-green-400">{savedMsg}</p>}
              </div>
              <div className="flex gap-3 mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <Button className="justify-center" disabled={!dirty || save.pending} onClick={onSave}>
                  {save.pending ? 'Saving…' : 'Save Grades'}
                </Button>
                <Button variant="secondary" className="justify-center"
                  onClick={() => downloadCsv('grades.csv', filtered.map(s => ({
                    student: s.name, student_id: s.studentId, section: s.section, course_grade: s.labGrade, quiz1: s.quiz1, quiz2: s.quiz2,
                  })))}>
                  <Download className="w-4 h-4" /> Export CSV
                </Button>
              </div>
            </Card>
          </>
        )}
      </ResourceState>
    </div>
  );
}
