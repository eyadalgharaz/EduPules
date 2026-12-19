/**
 * Professor — Gradebook
 * Team 1 Person 2: sections → grade components → enter scores → publish
 * Uses AcademicAPI only (Team1 paths). Safe alongside existing professor pages.
 */
import { useEffect, useState } from 'react';
import { BookOpen, RefreshCw, Loader2, AlertCircle, Send, Save } from 'lucide-react';
import { AcademicAPI } from '../../modules/academic/api';
import type { Enrollment } from '../../modules/academic/types';

type SectionRow = { id: string | number; section_code?: string; course_id?: string | number; name?: string };
import { ApiError } from '../../lib/api';

export function ProfessorGradebook() {
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [sectionId, setSectionId] = useState('');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [notImpl, setNotImpl] = useState(false);

  const loadSections = async () => {
    setLoading(true);
    setError(null);
    setNotImpl(false);
    try {
      const res = await AcademicAPI.sections.list();
      setSections(res.items);
      if (res.items.length && !sectionId) setSectionId(String(res.items[0].id));
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotImplemented) {
        setNotImpl(true);
        setError('Sections API not connected. Mount Team1 academic router under /api/v1.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load sections');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadEnrollments = async (sid: string) => {
    if (!sid) return;
    setBusy(true);
    setError(null);
    try {
      const res = await AcademicAPI.enrollments.list({ section_id: sid });
      setEnrollments(res.items);
      const init: Record<string, string> = {};
      res.items.forEach((e: Enrollment) => {
        init[String(e.id)] = e.final_grade != null ? String(e.final_grade) : '';
      });
      setScores(init);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotImplemented) {
        setNotImpl(true);
        setError('Enrollments API not connected yet.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load enrollments');
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { loadSections(); }, []);
  useEffect(() => { if (sectionId) loadEnrollments(sectionId); }, [sectionId]);

  const saveScore = async (enrollmentId: string) => {
    const raw = scores[enrollmentId];
    const num = Number(raw);
    if (Number.isNaN(num)) {
      setError('Enter a numeric score');
      return;
    }
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await AcademicAPI.grades.enterScores(enrollmentId, { total: num });
      setMessage(`Saved score for enrollment ${enrollmentId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!sectionId) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await AcademicAPI.grades.publish(sectionId);
      setMessage('Grades published. Scores should now be read-only for this section.');
      await loadEnrollments(sectionId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-red-600" />
            Gradebook
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter scores and publish grades for a section (Team 1 Academic)
          </p>
        </div>
        <button
          onClick={loadSections}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
          notImpl ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="p-3 rounded-lg text-sm bg-emerald-50 text-emerald-800 border border-emerald-200">
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Section</label>
          <select
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm min-w-[220px]"
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            disabled={loading || notImpl}
          >
            {sections.length === 0 && <option value="">No sections</option>}
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.section_code || s.id} {s.course_id ? `(course ${s.course_id})` : ''}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={publish}
          disabled={!sectionId || busy || notImpl}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Publish grades
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading || busy ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading…
          </div>
        ) : enrollments.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-sm">
            No enrollments for this section.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Enrollment</th>
                <th className="text-left px-4 py-3 font-medium">Student</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Score</th>
                <th className="text-left px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((e) => (
                <tr key={e.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 text-slate-700">{e.id}</td>
                  <td className="px-4 py-3 text-slate-700">{e.student_id}</td>
                  <td className="px-4 py-3 text-slate-500">{e.status || '—'}</td>
                  <td className="px-4 py-3">
                    <input
                      className="border border-slate-200 rounded px-2 py-1 w-24"
                      value={scores[String(e.id)] ?? ''}
                      onChange={(ev) =>
                        setScores((prev) => ({ ...prev, [String(e.id)]: ev.target.value }))
                      }
                      disabled={notImpl}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => saveScore(String(e.id))}
                      disabled={notImpl || busy}
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Save className="w-3 h-3" /> Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ProfessorGradebook;
