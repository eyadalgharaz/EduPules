// DATA: Team 1 (students, transcripts) + Team 3 (export jobs → PDF). Previously 8 hardcoded students.
// src/pages/professor/ProfessorReports.tsx
// NEW: PDF report generation, transcripts, completion certificates
import { useState } from 'react';
import {
  FileText, Download, Award, BarChart3,  
   Printer, Calendar, TrendingUp, Star } from 'lucide-react';
import { cn } from '../../lib/utils';

import { apiFetch } from '../../lib/api';
import { AcademicAPI } from '../../modules/academic/api';
import { PlatformAPI } from '../../modules/platform/api';
import { useAuth } from '../../context/AuthContext';
import { ResourceState } from '../../components/ui/ResourceState';
import { persist, toastClass, toastText } from '../../lib/contractAction';
import { useResource, combineResources } from '../../lib/useResource';
import { PageResource } from '../../components/ui/ResourceState';

// `arabStudents` — now loaded from Team 1 · Academic — GET /api/v1/me/students?view=report


interface ReportStudent { id: string; name: string; id_num: string; gpa: number; course: string; grade: string; attendance: number; status: string }

// Report catalogue (UI configuration)
const reportTypes = [
  { id: 'performance', label: 'Student Performance Report', icon: BarChart3, description: 'Detailed breakdown of grades, attendance, and risk levels per student', color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' },
  { id: 'analytics', label: 'Course Analytics Report', icon: TrendingUp, description: 'Statistical summary of course outcomes, grade distributions, and trends', color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800' },
  { id: 'attendance', label: 'Attendance Summary Report', icon: Calendar, description: 'Monthly attendance rates, absence patterns, and flagged students', color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800' },
  { id: 'transcript', label: 'Official Grade Transcript', icon: FileText, description: 'University-formatted official transcript for individual students', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800' },
  { id: 'certificate', label: 'Completion Certificate', icon: Award, description: 'Generate course completion certificates for qualifying students', color: 'text-red-600 bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800' },
];

function GradeColor({ grade }: { grade: string }) {
  const color = grade.startsWith('A') ? 'text-emerald-600' : grade.startsWith('B') ? 'text-blue-600' : grade.startsWith('C') ? 'text-amber-600' : grade.startsWith('D') ? 'text-orange-600' : 'text-red-600';
  return <span className={cn('font-bold', color)}>{grade}</span>;
}

function TranscriptPreview({ student }: { student: ReportStudent }) {
  // Real transcript from Team 1 + institution identity from Team 3 settings.
  // Previously: a hardcoded real university name, invented courses and a
  // "Digital signature applied" claim on a document that was never signed.
  const transcript = useResource(() => AcademicAPI.students.transcript(student.id), [student.id]);
  const inst = useResource(() => PlatformAPI.settings.get('institution'), []);
  const institution = ((inst.data?.branding ?? {}) as { name?: string });
  return (
    <div className="bg-white border-2 border-neutral-800 rounded-xl overflow-hidden text-neutral-900">
      {/* Header */}
      <div className="bg-neutral-900 text-white px-6 py-4 text-center">
        <h2 className="text-lg font-bold tracking-wide">{institution.name ?? 'Institution name not configured'}</h2>
        <p className="text-xs text-neutral-400 mt-1">Transcript preview — not an official document</p>
      </div>
      {/* Student info */}
      <div className="px-6 py-4 grid grid-cols-2 gap-4 border-b border-neutral-200">
        <div>
          <p className="text-xs text-neutral-500">Student Name</p>
          <p className="text-sm font-semibold">{student.name}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Student ID</p>
          <p className="text-sm font-semibold">{student.id_num}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Academic Year</p>
          <p className="text-sm font-semibold">{(transcript.data?.semesters ?? [])[(transcript.data?.semesters.length ?? 0) - 1]?.semester ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Cumulative GPA</p>
          <p className="text-sm font-bold text-red-600">{student.gpa.toFixed(2)} / 4.00</p>
        </div>
      </div>
      {/* Grades table */}
      <div className="px-6 py-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200">
              <th className="text-left py-1.5 text-xs font-semibold text-neutral-500">Course</th>
              <th className="text-left py-1.5 text-xs font-semibold text-neutral-500">Credits</th>
              <th className="text-center py-1.5 text-xs font-semibold text-neutral-500">Grade</th>
              <th className="text-right py-1.5 text-xs font-semibold text-neutral-500">Points</th>
            </tr>
          </thead>
          <tbody>
            {(transcript.data?.semesters ?? []).flatMap(sem => sem.courses.map(c => (
              <tr key={`${sem.semester}-${c.code}`} className="border-b border-neutral-100">
                <td className="py-2">
                  <p className="font-medium">{c.code}</p>
                  <p className="text-xs text-neutral-500">{c.name} · {sem.semester}</p>
                </td>
                <td className="py-2 text-neutral-500">{c.credits}</td>
                <td className="py-2 text-center">{c.grade ? <GradeColor grade={c.grade} /> : '—'}</td>
                <td className="py-2 text-right text-neutral-500">{c.points ?? '—'}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
      <div className="px-6 pb-4 border-t border-neutral-200 pt-3 flex items-center justify-between">
        <div className="text-xs text-neutral-500">Issued: {new Date().toLocaleDateString('en-GB')}</div>
        <div className="text-xs text-neutral-400 italic">Official transcripts are issued by the registrar (Team 1 · GET /students/{'{id}'}/transcript)</div>
      </div>
      <div className="px-6 pb-4"><ResourceState resource={transcript} compact>{() => null}</ResourceState></div>
    </div>
  );
}

function CertificatePreview({ student }: { student: ReportStudent }) {
  const { user } = useAuth();
  const signer = user?.name;
  return (
    <div className="bg-gradient-to-br from-red-50 to-white border-4 border-red-600 rounded-2xl p-8 text-center relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-orange-400" />
      <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-orange-400" />
      <Star className="w-12 h-12 text-red-600 mx-auto mb-3" />
      <p className="text-xs font-semibold text-neutral-500 tracking-widest uppercase mb-2">Certificate of Completion</p>
      <p className="text-2xl font-black text-neutral-900 mb-1">{student.name}</p>
      <p className="text-sm text-neutral-500 mb-4">has successfully completed</p>
      <p className="text-xl font-bold text-red-600 mb-1">{student.course}</p>
      <p className="text-xs text-neutral-400 mb-6">Preview only — certificates are issued by the institution</p>
      <div className="flex items-center justify-center gap-8">
        <div className="text-center">
          <p className="text-2xl font-black text-neutral-900">{student.grade}</p>
          <p className="text-xs text-neutral-500">Final Grade</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-black text-neutral-900">{student.gpa}</p>
          <p className="text-xs text-neutral-500">GPA</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-black text-neutral-900">{student.attendance}%</p>
          <p className="text-xs text-neutral-500">Attendance</p>
        </div>
      </div>
      <div className="mt-6 pt-4 border-t border-red-200 flex items-center justify-between text-xs text-neutral-400">
        <span>Issued: {new Date().toLocaleDateString('en-GB')}</span>
        <span>{signer ?? ''}</span>
      </div>
    </div>
  );
}

function ProfessorReportsView({ arabStudents }: { arabStudents: ReportStudent[] }) {
  const [selectedReport, setSelectedReport] = useState('performance');
  const [selectedStudent, setSelectedStudent] = useState(arabStudents[0]);
  const [toast, setToast] = useState<string | null>(null);
  const [course, setCourse] = useState(arabStudents[0]?.course ?? '');

  const showMsg = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  return (
    <div className="space-y-5">
      {toast && (
        <div className={`fixed top-20 right-4 z-50 ${toastClass(toast)} text-white px-4 py-2.5 rounded-lg shadow-lg text-sm max-w-md`}>{toastText(toast)}</div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Reports & Certificates</h1>
        <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">Generate downloadable PDF reports, transcripts, and certificates</p>
      </div>

      {/* Report type selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {reportTypes.map(rt => {
          const Icon = rt.icon;
          return (
            <button
              key={rt.id}
              onClick={() => setSelectedReport(rt.id)}
              className={cn(
                'text-left p-4 rounded-xl border-2 transition-all',
                selectedReport === rt.id ? rt.color + ' border-current' : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
              )}
            >
              <Icon className={cn('w-5 h-5 mb-2', selectedReport === rt.id ? '' : 'text-neutral-400')} />
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">{rt.label}</p>
              <p className="text-xs text-neutral-500 mt-1">{rt.description}</p>
            </button>
          );
        })}
      </div>

      {/* Configuration + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Config */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Report Configuration</h3>
          <div>
            <label className="text-xs font-medium text-neutral-500 block mb-1">Course</label>
            <select value={course} onChange={e => setCourse(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20">
              {Array.from(new Set(arabStudents.map(st => st.course))).map(c => <option key={c}>{c}</option>)}
              <option>All Courses</option>
            </select>
          </div>

          {(selectedReport === 'transcript' || selectedReport === 'certificate') && (
            <div>
              <label className="text-xs font-medium text-neutral-500 block mb-1">Student</label>
              <select
                value={selectedStudent.id}
                onChange={e => setSelectedStudent(arabStudents.find(s => s.id === e.target.value) || arabStudents[0])}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
              >
                {arabStudents.filter(s => s.status !== 'Fail' || selectedReport !== 'certificate').map(s => (
                  <option key={s.id} value={s.id}>{s.name} — {s.grade}</option>
                ))}
              </select>
              {selectedReport === 'certificate' && (
                <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                  <Award className="w-3 h-3" /> Only passing students are eligible for completion certificates
                </p>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-neutral-500 block mb-1">Semester</label>
            <select className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none">
              <option>Current semester</option>
            </select>
          </div>

          <div className="pt-2 space-y-2">
            <button
              onClick={() => void persist(showMsg, `${reportTypes.find(r => r.id === selectedReport)?.label} requested — you will be notified when the PDF is ready`, 'POST', '/academic/reports', { template_id: selectedReport, params: { course, student_id: selectedStudent?.id }, format: 'pdf' })}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={() => window.print()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              <Printer className="w-4 h-4" /> Print Report
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-4">Preview</h3>

          {selectedReport === 'performance' && (
            <div className="space-y-2">
              <p className="text-xs text-neutral-500 mb-3">{course || "All courses"}</p>
              {arabStudents.map(s => (
                <div key={s.id} className="flex items-center justify-between p-2.5 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-red-700 dark:text-red-400">{s.name[0]}</span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-neutral-900 dark:text-white">{s.name}</p>
                      <p className="text-xs text-neutral-400">Att: {s.attendance}%</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <GradeColor grade={s.grade} />
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', s.status === 'Pass' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' : s.status === 'Warning' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400')}>{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedReport === 'transcript' && (
            <TranscriptPreview student={selectedStudent} />
          )}

          {selectedReport === 'certificate' && selectedStudent.status !== 'Fail' && (
            <CertificatePreview student={selectedStudent} />
          )}

          {selectedReport === 'certificate' && selectedStudent.status === 'Fail' && (
            <div className="text-center py-12 border-2 border-dashed border-red-200 dark:border-red-800 rounded-xl">
              <Award className="w-10 h-10 text-red-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-red-600">This student did not pass the course</p>
              <p className="text-xs text-neutral-400 mt-1">Select a passing student to generate a certificate</p>
            </div>
          )}

          {selectedReport === 'analytics' && (
            <div className="space-y-3">
              <p className="text-xs text-neutral-500">{course || "All courses"}</p>
              {(() => {
                const n = arabStudents.length;
                const pct = (k: number) => (n ? `${Math.round((k / n) * 1000) / 10}%` : '—');
                return [
                  { label: 'Average GPA', value: n ? (arabStudents.reduce((a, x) => a + x.gpa, 0) / n).toFixed(2) : '—', color: 'text-blue-600' },
                  { label: 'Pass Rate', value: pct(arabStudents.filter(x => x.status !== 'Fail').length), color: 'text-emerald-600' },
                  { label: 'Avg Attendance', value: n ? `${Math.round(arabStudents.reduce((a, x) => a + x.attendance, 0) / n)}%` : '—', color: 'text-amber-600' },
                  { label: 'At-Risk Students', value: pct(arabStudents.filter(x => x.status !== 'Pass').length), color: 'text-red-600' },
                ];
              })().map(({ label, value, color }) => (
                <div key={label} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{label}</span>
                  <span className={cn('text-sm font-bold', color)}>{value}</span>
                </div>
              ))}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                <p className="text-xs font-semibold text-neutral-500 mb-2">Grade Distribution</p>
                {['A', 'B', 'C', 'D', 'F'].map(g => ({ g, n: arabStudents.filter(x => x.grade.startsWith(g)).length })).map(({ g, n }) => (
                  <div key={g} className="flex items-center gap-2 mb-1">
                    <span className="text-xs w-4 font-bold text-neutral-700 dark:text-neutral-300">{g}</span>
                    <div className="flex-1 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${arabStudents.length ? (n / arabStudents.length) * 100 : 0}%` }} />
                    </div>
                    <span className="text-xs text-neutral-400">{n}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedReport === 'attendance' && (
            <div className="space-y-3">
              <p className="text-xs text-neutral-500">{course || "All courses"}</p>
              {arabStudents.slice(0, 6).map(s => (
                <div key={s.id} className="flex items-center gap-3">
                  <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300 w-28 truncate">{s.name}</p>
                  <div className="flex-1 h-2 bg-neutral-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', s.attendance >= 80 ? 'bg-emerald-500' : s.attendance >= 65 ? 'bg-amber-500' : 'bg-red-500')} style={{ width: `${s.attendance}%` }} />
                  </div>
                  <span className="text-xs text-neutral-500 w-8 text-right">{s.attendance}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export function ProfessorReports() {
  const arabStudents = useResource(() => apiFetch<ReportStudent[]>('/me/students?view=report'), []);
  const page = combineResources({ arabStudents });
  return (
    <PageResource resource={page} title="Reports & Certificates" subtitle="Generate reports, transcripts, and certificates"
      emptyTitle="No students to report on" renderEmpty>
      {d => <ProfessorReportsView {...(d as { arabStudents: ReportStudent[] })} />}
    </PageResource>
  );
}
