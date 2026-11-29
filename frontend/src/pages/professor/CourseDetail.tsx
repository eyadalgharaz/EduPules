// DATA: Team 1 · Academic (course workspace) + Team 3 (announcements, messages, notifications, export jobs)
// Every action calls its contract endpoint; toasts report the real outcome.
// src/pages/professor/CourseDetail.tsx
import { useState } from 'react';
import {
  ArrowLeft, BookOpen, Users, BarChart3, Settings, FileText,
  Plus, Upload, File, Video, Presentation, Trash2, ChevronDown,
  ChevronRight, Bell, Send, AlertTriangle, Download, Edit2,
  CheckCircle, XCircle, Clock, Search, Mail, Megaphone, TrendingUp,
    Award } from 'lucide-react';
import { cn } from '../../lib/utils';
import { QuizBuilderModal, type QuizDraft } from '../../components/professor/QuizBuilderModal';
import type { ProfCourse, Assessment, Announcement, CourseModule, GradebookEntry, Assignment } from '../../modules/academic/professorTypes';
import { CourseViews, type CourseRosterEntry } from '../../modules/academic/courseViews';
import { useResource } from '../../lib/useResource';
import { ResourceState } from '../../components/ui/ResourceState';
import { persist, toastClass, toastText, failureText } from '../../lib/contractAction';
import { apiFetch } from '../../lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

type Tab = 'content' | 'students' | 'assessments' | 'gradebook' | 'assignments' | 'announcements' | 'settings';

interface Props {
  course: ProfCourse;
  onBack: () => void;
}

// Roster now loaded from Team 1 · GET /api/v1/courses/{id}/students


const riskColor: Record<string, string> = {
  Normal: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400',
  Low: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-400',
  High: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20 dark:text-orange-400',
  Critical: 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400',
};

// ─── Sub-tabs ─────────────────────────────────────────────────────────────────

function ContentTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.modules(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <ContentTabView courseId={courseId} courseModules={d} />}
    </ResourceState>
  );
}

function ContentTabView({ courseModules, courseId }: { courseId: string ; courseModules: CourseModule[] }) {
  const modules = courseModules.filter(m => m.courseId === courseId);
  const [expanded, setExpanded] = useState<string[]>([modules[0]?.id || '']);
  const [toast, setToast] = useState<string | null>(null);

  const toggle = (id: string) => setExpanded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const fileIcon = (type: string) => {
    if (type === 'pdf') return <File className="w-4 h-4 text-red-500" />;
    if (type === 'ppt') return <Presentation className="w-4 h-4 text-orange-500" />;
    if (type === 'video') return <Video className="w-4 h-4 text-blue-500" />;
    return <FileText className="w-4 h-4 text-neutral-400" />;
  };

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Course Modules</h3>
        <div className="flex gap-2">
          <button onClick={() => persist(showToast, 'File uploaded', 'POST', `/courses/${courseId}/files`)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
            <Upload className="w-3.5 h-3.5" /> Upload File
          </button>
          <button onClick={() => persist(showToast, 'New module created', 'POST', `/courses/${courseId}/modules`, { title: 'New module' })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Module
          </button>
        </div>
      </div>

      {modules.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-neutral-200 dark:border-neutral-700 rounded-xl">
          <Upload className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
          <p className="text-sm text-neutral-500">No modules yet. Add your first module to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {modules.map(mod => (
            <div key={mod.id} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
              <button
                onClick={() => toggle(mod.id)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
                    <BookOpen className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">{mod.title}</p>
                    <p className="text-xs text-neutral-500">{mod.files.length} file{mod.files.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                {expanded.includes(mod.id) ? <ChevronDown className="w-4 h-4 text-neutral-400" /> : <ChevronRight className="w-4 h-4 text-neutral-400" />}
              </button>
              {expanded.includes(mod.id) && (
                <div className="px-4 pb-4 space-y-2 border-t border-neutral-100 dark:border-neutral-800 pt-3">
                  {mod.files.map(file => (
                    <div key={file.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors group">
                      {fileIcon(file.type)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">{file.name}</p>
                        <p className="text-xs text-neutral-400">{file.size} · {file.uploadedAt}</p>
                      </div>
                      <button onClick={() => persist(showToast, `Deleted ${file.name}`, 'DELETE', `/courses/${courseId}/files/${file.id}`)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-red-500 text-neutral-400 transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => persist(showToast, 'File uploaded to module', 'POST', `/courses/${courseId}/modules/${mod.id}/files`)} className="w-full flex items-center justify-center gap-2 py-2 text-xs text-neutral-400 hover:text-red-600 border border-dashed border-neutral-200 dark:border-neutral-700 rounded-lg hover:border-red-400 dark:hover:border-red-600 transition-all">
                    <Plus className="w-3 h-3" /> Add file to this module
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StudentsTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.roster(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <StudentsTabView courseId={courseId} enrolledStudents={d} />}
    </ResourceState>
  );
}

function StudentsTabView({ enrolledStudents, courseId }: { courseId: string ; enrolledStudents: CourseRosterEntry[] }) {
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const filtered = enrolledStudents.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students..." className="w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500" />
        </div>
        <button onClick={() => persist(showToast, 'Warning sent to all at-risk students', 'POST', '/notifications', { recipient: { role: 'student', context: { course_id: courseId, risk: ['High', 'Critical'] } }, title: 'Academic warning', message: 'Your instructor has flagged your course progress.', category: 'academic.warning', priority: 'high' })} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-400 text-sm font-medium hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors">
          <AlertTriangle className="w-4 h-4" /> Send Warning to At-Risk
        </button>
      </div>

      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                {['Student', 'GPA', 'Attendance', 'Risk', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.map(s => (
                <tr key={s.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-red-700 dark:text-red-400">{s.name[0]}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-neutral-900 dark:text-white">{s.name}</p>
                        <p className="text-xs text-neutral-400">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('text-sm font-bold', s.gpa === null ? 'text-neutral-400' : s.gpa < 2 ? 'text-red-600' : s.gpa < 2.5 ? 'text-orange-600' : s.gpa < 3 ? 'text-amber-600' : 'text-emerald-600')}>{s.gpa === null ? '—' : s.gpa.toFixed(1)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-neutral-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                        <div className={cn('h-full rounded-full', (s.attendance ?? 0) < 60 ? 'bg-red-500' : (s.attendance ?? 0) < 75 ? 'bg-amber-500' : 'bg-emerald-500')} style={{ width: `${s.attendance ?? 0}%` }} />
                      </div>
                      <span className="text-xs text-neutral-500">{s.attendance === null ? '—' : `${s.attendance}%`}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('px-2 py-0.5 rounded-full text-xs font-semibold', s.risk ? riskColor[s.risk] : 'text-neutral-500 bg-neutral-100 dark:bg-neutral-800')}>{s.risk ?? 'Not assessed'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => persist(showToast, `Message sent to ${s.name}`, 'POST', '/messages/threads', { recipient_user_id: s.id, context: { course_id: courseId } })} title="Send Email" className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-neutral-400 hover:text-blue-600 transition-colors"><Mail className="w-3.5 h-3.5" /></button>
                      <button onClick={() => persist(showToast, `Warning sent to ${s.name}`, 'POST', '/notifications', { recipient: { user_id: s.id }, title: 'Academic warning', message: 'Your instructor has flagged your course progress.', category: 'academic.warning', priority: 'high' })} title="Send Warning" className="p-1.5 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/20 text-neutral-400 hover:text-orange-600 transition-colors"><AlertTriangle className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AssessmentsTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.assessments(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <AssessmentsTabView courseId={courseId} assessments={d} />}
    </ResourceState>
  );
}

function AssessmentsTabView({ assessments, courseId }: { courseId: string ; assessments: Assessment[] }) {
  const [showBuilder, setShowBuilder] = useState(false);
  const [quizzes, setQuizzes] = useState<Assessment[]>(assessments.filter(a => a.courseId === courseId && a.type !== 'assignment'));
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const handleSaveQuiz = (draft: QuizDraft) => {
    const newA: Assessment = {
      id: `a-${Date.now()}`, courseId, title: draft.title, type: 'quiz',
      status: draft.status, deadline: draft.deadline, duration: draft.duration,
      attempts: draft.attempts, totalPoints: draft.questions.reduce((s, q) => s + q.points, 0),
      submissions: 0, questions: draft.questions,
    };
    void persist(showToast, `Quiz "${draft.title}" ${draft.status === 'published' ? 'published' : 'saved as draft'}`,
      'POST', `/courses/${courseId}/assessments`, newA).then(ok => { if (ok) setQuizzes(prev => [newA, ...prev]); });
  };

  const statusStyle = (s: string) => {
    if (s === 'published') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400';
    if (s === 'draft') return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
    return 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800';
  };

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}
      {showBuilder && <QuizBuilderModal courseId={courseId} onClose={() => setShowBuilder(false)} onSave={d => { handleSaveQuiz(d); setShowBuilder(false); }} />}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Quizzes & Exams</h3>
        <button onClick={() => setShowBuilder(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Create Quiz
        </button>
      </div>
      <div className="space-y-3">
        {quizzes.map(a => (
          <div key={a.id} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{a.title}</h4>
                  <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium capitalize', statusStyle(a.status))}>{a.status}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 capitalize">{a.type}</span>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-neutral-500">
                  {a.duration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.duration} min</span>}
                  {a.attempts && <span>{a.attempts} attempt{a.attempts !== 1 ? 's' : ''}</span>}
                  <span>Deadline: {a.deadline}</span>
                  <span>{a.totalPoints} pts</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-lg font-bold text-neutral-900 dark:text-white">{a.submissions}</p>
                <p className="text-xs text-neutral-400">submissions</p>
                {a.avgScore !== undefined && a.avgScore > 0 && <p className="text-xs font-medium text-emerald-600 mt-0.5">Avg: {a.avgScore}%</p>}
              </div>
            </div>

            {a.questions && a.questions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <p className="text-xs text-neutral-500 mb-2">{a.questions.length} questions</p>
                <div className="flex gap-2 flex-wrap">
                  {['multiple_choice', 'true_false', 'short_answer', 'code', 'matching'].map(type => {
                    const count = a.questions!.filter(q => q.type === type).length;
                    return count > 0 ? <span key={type} className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500">{count} {type.replace('_', ' ')}</span> : null;
                  })}
                </div>
              </div>
            )}

            {/* Item Analysis (for published with submissions) */}
            {a.status !== 'draft' && a.submissions > 0 && a.questions && a.questions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">Question Analysis</p>
                <div className="space-y-1">
                  {a.questions.slice(0, 3).map((q, i) => {
                    const correctRate = (q as { correctRate?: number | null }).correctRate ?? null; // from Team 1 assessment analytics; previously Math.random()
                    return (
                      <div key={q.id} className="flex items-center gap-3">
                        <span className="text-xs text-neutral-400 w-4">Q{i+1}</span>
                        <div className="flex-1 h-1.5 bg-neutral-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full', correctRate === null ? 'bg-neutral-300' : correctRate >= 70 ? 'bg-emerald-500' : correctRate >= 50 ? 'bg-amber-500' : 'bg-red-500')} style={{ width: `${correctRate ?? 0}%` }} />
                        </div>
                        <span className="text-xs text-neutral-500 w-10 text-right">{correctRate === null ? '—' : `${correctRate}%`}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function GradebookTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.gradebook(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <GradebookTabView courseId={courseId} gradebookEntries={d} />}
    </ResourceState>
  );
}

function GradebookTabView({ gradebookEntries, courseId }: { courseId: string ; gradebookEntries: GradebookEntry[] }) {
  const [search, setSearch] = useState('');
  const [editingCell, setEditingCell] = useState<{ studentId: string; col: string } | null>(null);
  const [entries, setEntries] = useState(gradebookEntries);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const columns = ['Quiz #1', 'Midterm', 'Assignment', 'Final'];
  const filtered = entries.filter(e => e.studentName.toLowerCase().includes(search.toLowerCase()));

  const gradeColor = (g: string) => {
    if (g === 'A') return 'text-emerald-600';
    if (g === 'B') return 'text-blue-600';
    if (g === 'C') return 'text-amber-600';
    if (g === 'D') return 'text-orange-600';
    return 'text-red-600';
  };

  const avg = (col: string) => Math.round(entries.map(e => e.scores[col] ?? 0).reduce((a, b) => a + b, 0) / entries.length);
  const high = (col: string) => Math.max(...entries.map(e => e.scores[col] ?? 0));
  const low = (col: string) => Math.min(...entries.map(e => e.scores[col] ?? 0));

  const distribution = ['A', 'B', 'C', 'D', 'F'].map(g => ({ grade: g, count: entries.filter(e => e.letterGrade === g).length }));

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3">
        {columns.map(col => (
          <div key={col} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3">
            <p className="text-xs text-neutral-500 truncate">{col}</p>
            <p className="text-lg font-bold text-neutral-900 dark:text-white">{avg(col)}%</p>
            <p className="text-xs text-neutral-400">↑{high(col)} ↓{low(col)}</p>
          </div>
        ))}
      </div>

      {/* Distribution */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
        <p className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">Grade Distribution</p>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {distribution.map((d, i) => (
                  <Cell key={i} fill={d.grade === 'A' ? '#10b981' : d.grade === 'B' ? '#3b82f6' : d.grade === 'C' ? '#f59e0b' : d.grade === 'D' ? '#f97316' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students..." className="w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500" />
        </div>
        <div className="flex gap-2">
          <button onClick={() => persist(showToast, 'Export started (Excel)', 'POST', '/export-jobs', { type: 'gradebook', format: 'xlsx', params: { course_id: courseId } })} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button onClick={() => persist(showToast, 'Export started (PDF)', 'POST', '/export-jobs', { type: 'gradebook', format: 'pdf', params: { course_id: courseId } })} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider sticky left-0 bg-neutral-50 dark:bg-neutral-800/50">Student</th>
                {columns.map(col => (
                  <th key={col} className="text-center px-3 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider whitespace-nowrap">{col}</th>
                ))}
                <th className="text-center px-3 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total</th>
                <th className="text-center px-3 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.map(entry => (
                <tr key={entry.studentId} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                  <td className="px-4 py-3 sticky left-0 bg-white dark:bg-neutral-900">
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">{entry.studentName}</p>
                      <p className="text-xs text-neutral-400">{entry.email}</p>
                    </div>
                  </td>
                  {columns.map(col => {
                    const isEditing = editingCell?.studentId === entry.studentId && editingCell?.col === col;
                    return (
                      <td key={col} className="px-3 py-3 text-center">
                        {isEditing ? (
                          <input
                            autoFocus
                            type="number" min={0} max={100}
                            defaultValue={entry.scores[col] ?? ''}
                            onBlur={async e => {
                              // Total and letter grade are computed by Team 1 (regulation-driven)
                              // and returned by the API — no client-side grading engine.
                              const val = parseInt(e.target.value);
                              setEditingCell(null);
                              try {
                                const updated = await apiFetch<GradebookEntry>(`/courses/${courseId}/gradebook/${entry.studentId}`, {
                                  method: 'PUT', body: JSON.stringify({ component: col, score: isNaN(val) ? null : val }),
                                });
                                setEntries(prev => prev.map(en => en.studentId === entry.studentId ? updated : en));
                                showToast('Grade saved');
                              } catch (err) {
                                showToast('✗ ' + failureText(err));
                              }
                            }}
                            className="w-16 text-center text-sm border border-red-400 rounded-lg py-1 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                          />
                        ) : (
                          <button
                            onClick={() => setEditingCell({ studentId: entry.studentId, col })}
                            className="text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-red-600 transition-colors px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 group"
                          >
                            {entry.scores[col] ?? <span className="text-neutral-300">—</span>}
                            <Edit2 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 inline" />
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-center font-bold text-sm text-neutral-900 dark:text-white">{entry.total}%</td>
                  <td className="px-3 py-3 text-center">
                    <span className={cn('text-lg font-black', gradeColor(entry.letterGrade))}>{entry.letterGrade}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AssignmentsTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.assignments(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <AssignmentsTabView courseId={courseId} assignments={d} />}
    </ResourceState>
  );
}

function AssignmentsTabView({ assignments, courseId }: { courseId: string ; assignments: Assignment[] }) {
  const courseAssignments = assignments.filter(a => a.courseId === courseId);
  const [selectedAsgn, setSelectedAsgn] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const statusIcon = (s: string) => {
    if (s === 'submitted') return <CheckCircle className="w-4 h-4 text-emerald-500" />;
    if (s === 'late') return <Clock className="w-4 h-4 text-amber-500" />;
    return <XCircle className="w-4 h-4 text-red-400" />;
  };

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Assignments</h3>
        <button onClick={() => persist(showToast, 'Assignment created', 'POST', `/courses/${courseId}/assignments`, { title: 'New assignment' })} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Create Assignment
        </button>
      </div>

      {courseAssignments.map(asgn => {
        const submitted = asgn.submissions.filter(s => s.status === 'submitted').length;
        const late = asgn.submissions.filter(s => s.status === 'late').length;
        const missing = asgn.submissions.filter(s => s.status === 'missing').length;
        const isOpen = selectedAsgn === asgn.id;

        return (
          <div key={asgn.id} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{asgn.title}</h4>
                  <p className="text-xs text-neutral-500 mt-0.5">{asgn.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-neutral-400">
                    <span>Due: {asgn.deadline}</span>
                    <span className="capitalize">{asgn.submissionType}</span>
                    <span>{asgn.totalPoints} pts</span>
                    <span>Max {asgn.maxFileSizeMB}MB</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => persist(showToast, 'Submissions export started', 'POST', '/export-jobs', { type: 'assignment_submissions', format: 'zip', params: { course_id: courseId, assignment_id: asgn.id } })} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">
                    <Download className="w-3 h-3" /> ZIP
                  </button>
                  <button onClick={() => setSelectedAsgn(isOpen ? null : asgn.id)} className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
                    {isOpen ? 'Collapse' : 'View Submissions'}
                  </button>
                </div>
              </div>

              {/* Summary counters */}
              <div className="flex gap-3 mt-3">
                {[
                  { label: 'Submitted', count: submitted, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
                  { label: 'Late', count: late, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' },
                  { label: 'Missing', count: missing, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
                ].map(({ label, count, color }) => (
                  <div key={label} className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold', color)}>
                    {count} {label}
                  </div>
                ))}
              </div>
            </div>

            {isOpen && (
              <div className="border-t border-neutral-100 dark:border-neutral-800">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/50">
                        {['Student', 'Status', 'Submitted At', 'File', 'Score', 'Feedback', ''].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-neutral-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {asgn.submissions.map(sub => (
                        <tr key={sub.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="px-4 py-2.5 text-sm font-medium text-neutral-900 dark:text-white">{sub.studentName}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium capitalize">
                              {statusIcon(sub.status)} {sub.status}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-neutral-400">{sub.submittedAt || '—'}</td>
                          <td className="px-4 py-2.5 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer truncate max-w-[120px]">{sub.fileName || '—'}</td>
                          <td className="px-4 py-2.5">
                            {sub.status !== 'missing' ? (
                              <input type="number" min={0} max={asgn.totalPoints} defaultValue={sub.score ?? ''} placeholder="—" className="w-14 text-center text-xs border border-neutral-200 dark:border-neutral-700 rounded-lg py-1 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500" />
                            ) : <span className="text-xs text-neutral-300">—</span>}
                          </td>
                          <td className="px-4 py-2.5">
                            {sub.status !== 'missing' ? (
                              <input defaultValue={sub.feedback ?? ''} placeholder="Add feedback..." className="w-40 text-xs border border-neutral-200 dark:border-neutral-700 rounded-lg px-2 py-1 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500" />
                            ) : <span className="text-xs text-neutral-300">—</span>}
                          </td>
                          <td className="px-4 py-2.5">
                            {sub.status !== 'missing' && (
                              <button onClick={() => persist(showToast, `Grade saved for ${sub.studentName}`, 'PUT', `/courses/${courseId}/assignments/${asgn.id}/submissions/${sub.id}/grade`, { score: sub.score ?? null, feedback: sub.feedback ?? null })} className="text-xs text-red-600 hover:text-red-700 font-medium">Save</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function AnnouncementsTab({ courseId }: { courseId: string }) {
  const r = useResource(() => CourseViews.announcements(courseId), [courseId]);
  return (
    <ResourceState resource={r} renderEmpty>
      {d => <AnnouncementsTabView courseId={courseId} announcements={d} />}
    </ResourceState>
  );
}

function AnnouncementsTabView({ announcements, courseId }: { courseId: string ; announcements: Announcement[] }) {
  const [anns, setAnns] = useState<Announcement[]>(announcements.filter(a => a.courseId === courseId));
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const handleSend = () => {
    if (!newTitle || !newBody) return;
    void persist(showToast, 'Announcement sent to all enrolled students', 'POST', '/announcements',
      { title: newTitle, body: newBody, audience: { course_id: courseId }, status: 'published' }).then(ok => {
      if (!ok) return;
      setAnns(prev => [{ id: `an-${Date.now()}`, courseId, title: newTitle, body: newBody, createdAt: new Date().toISOString().split('T')[0], hasAttachment: false }, ...prev]);
      setNewTitle(''); setNewBody(''); setShowForm(false);
    });
  };

  return (
    <div className="space-y-4">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Announcements</h3>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">
          <Megaphone className="w-3.5 h-3.5" /> New Announcement
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-neutral-900 border-2 border-red-200 dark:border-red-800 rounded-xl p-4 space-y-3">
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Announcement title..." className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm font-semibold text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500" />
          <textarea rows={3} value={newBody} onChange={e => setNewBody(e.target.value)} placeholder="Write your announcement..." className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-none" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-3 py-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors">Cancel</button>
            <button onClick={() => persist(showToast, 'Saved as draft', 'POST', '/announcements', { title: newTitle, body: newBody, audience: { course_id: courseId }, status: 'draft' })} className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">Save Draft</button>
            <button onClick={handleSend} className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"><Send className="w-3.5 h-3.5" /> Send Now</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {anns.map(ann => (
          <div key={ann.id} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/20 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{ann.title}</h4>
                  <p className="text-xs text-neutral-400">{ann.createdAt}{ann.hasAttachment ? ' · 📎 Attachment' : ''}</p>
                </div>
              </div>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-3 leading-relaxed">{ann.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsTab({ course, onSave }: { course: ProfCourse; onSave: (body: unknown) => void }) {
  const [form, setForm] = useState({ name: course.name, description: course.description, credits: course.credits, semester: course.semester });
  const [breakdown, setBreakdown] = useState({ ...course.gradeBreakdown });
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Course Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="text-xs font-medium text-neutral-500 block mb-1">Course Name</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500" /></div>
          <div><label className="text-xs font-medium text-neutral-500 block mb-1">Credits</label><input type="number" value={form.credits} onChange={e => setForm(p => ({ ...p, credits: parseInt(e.target.value) }))} className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500" /></div>
          <div className="sm:col-span-2"><label className="text-xs font-medium text-neutral-500 block mb-1">Description</label><textarea rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-none" /></div>
        </div>
      </div>
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Grade Weights</h3>
        {(Object.entries(breakdown) as [keyof typeof breakdown, number][]).map(([key, val]) => (
          <div key={key} className="flex items-center gap-3">
            <span className="text-sm capitalize text-neutral-700 dark:text-neutral-300 w-28">{key}</span>
            <input type="number" min={0} max={100} value={val} onChange={e => setBreakdown(p => ({ ...p, [key]: parseInt(e.target.value) || 0 }))} className="w-20 px-3 py-1.5 text-sm text-center rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500" />
            <span className="text-sm text-neutral-400">%</span>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <button onClick={() => onSave({ ...form, grade_breakdown: breakdown })} className="px-5 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">Save Changes</button>
      </div>
    </div>
  );
}

// ─── Main Course Detail ────────────────────────────────────────────────────────

export function CourseDetail({ course, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('content');
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'content', label: 'Content', icon: BookOpen },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'assessments', label: 'Assessments', icon: Award },
    { id: 'gradebook', label: 'Gradebook', icon: BarChart3 },
    { id: 'assignments', label: 'Assignments', icon: FileText },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="space-y-5">
      {toast && <div role="status" className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2 rounded-lg text-sm shadow-lg max-w-md`}>{toastText(toast)}</div>}

      {/* Header */}
      <div>
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-red-600 transition-colors mb-3">
          <ArrowLeft className="w-4 h-4" /> My Courses
        </button>
        <div className="flex items-center gap-4 flex-wrap">
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-2xl text-white shrink-0', course.color)}>
            {course.coverIcon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-neutral-900 dark:text-white">{course.name}</h1>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500">{course.code}</span>
            </div>
            <p className="text-sm text-neutral-500 mt-0.5">{course.semester} {course.year} · {course.credits} credits · {course.enrolled} students</p>
          </div>
          <div className="flex gap-3">
            {[
              { icon: TrendingUp, label: 'Analytics', color: 'text-blue-600' },
              { icon: Send, label: 'Message All', color: 'text-neutral-600' },
            ].map(({ icon: Icon, label, color }) => (
              <button key={label} onClick={() => showToast(`✗ ${label} is not available yet`)} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors', color, 'dark:text-neutral-300')}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grade breakdown quick view */}
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(course.gradeBreakdown).map(([key, val]) => (
          <div key={key} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-2.5 text-center">
            <p className="text-lg font-bold text-red-600">{val}%</p>
            <p className="text-xs text-neutral-500 capitalize">{key}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all',
                activeTab === tab.id
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="min-h-[400px]">
        {activeTab === 'content' && <ContentTab courseId={course.id} />}
        {activeTab === 'students' && <StudentsTab courseId={course.id} />}
        {activeTab === 'assessments' && <AssessmentsTab courseId={course.id} />}
        {activeTab === 'gradebook' && <GradebookTab courseId={course.id} />}
        {activeTab === 'assignments' && <AssignmentsTab courseId={course.id} />}
        {activeTab === 'announcements' && <AnnouncementsTab courseId={course.id} />}
        {activeTab === 'settings' && <SettingsTab course={course} onSave={body => void persist(showToast, 'Course settings saved', 'PUT', `/courses/${course.id}`, body)} />}
      </div>
    </div>
  );
}