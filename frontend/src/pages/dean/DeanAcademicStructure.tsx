/**
 * Admin — Academic Structure
 * Team 1 Person 1: Faculties → Departments → Programs → Years → Semesters
 * Uses ONLY Team1 AcademicAPI.structure endpoints (no Team 2/3 imports).
 */
import { useEffect, useState } from 'react';
import { Building2, Layers, GraduationCap, Calendar, Plus, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { AcademicAPI } from '../../modules/academic/api';
import type { Faculty, Department, Program, AcademicYear, Semester } from '../../modules/academic/types';
import { ApiError } from '../../lib/api';

type Tab = 'faculties' | 'departments' | 'programs' | 'years' | 'semesters';

export function DeanAcademicStructure() {
  const [tab, setTab] = useState<Tab>('departments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notImpl, setNotImpl] = useState(false);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);

  // simple create form
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentId, setParentId] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    setNotImpl(false);
    try {
      const [f, d, p, y, s] = await Promise.all([
        AcademicAPI.structure.listFaculties().catch((e) => { throw e; }),
        AcademicAPI.structure.listDepartments(),
        AcademicAPI.structure.listPrograms(),
        AcademicAPI.structure.listAcademicYears(),
        AcademicAPI.structure.listSemesters(),
      ]);
      setFaculties(f.items);
      setDepartments(d.items);
      setPrograms(p.items);
      setYears(y.items);
      setSemesters(s.items);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotImplemented) {
        setNotImpl(true);
        setError('Academic structure API is not connected yet. Mount Team1 edupules_academic router under /api/v1.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load structure');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (tab === 'faculties') {
        await AcademicAPI.structure.createFaculty({ name: name.trim(), code: code || undefined });
      } else if (tab === 'departments') {
        await AcademicAPI.structure.createDepartment({
          name: name.trim(),
          code: code || undefined,
          faculty_id: parentId || undefined,
        });
      } else if (tab === 'programs') {
        await AcademicAPI.structure.createProgram({
          name: name.trim(),
          code: code || undefined,
          department_id: parentId || undefined,
        });
      } else if (tab === 'years') {
        await AcademicAPI.structure.createAcademicYear({ label: name.trim() });
      } else {
        await AcademicAPI.structure.createSemester({
          name: name.trim(),
          academic_year_id: parentId || undefined,
        });
      }
      setName('');
      setCode('');
      setParentId('');
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'faculties', label: 'Faculties', icon: <Building2 className="w-4 h-4" /> },
    { id: 'departments', label: 'Departments', icon: <Layers className="w-4 h-4" /> },
    { id: 'programs', label: 'Programs', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'years', label: 'Academic Years', icon: <Calendar className="w-4 h-4" /> },
    { id: 'semesters', label: 'Semesters', icon: <Calendar className="w-4 h-4" /> },
  ];

  const rows =
    tab === 'faculties' ? faculties :
    tab === 'departments' ? departments :
    tab === 'programs' ? programs :
    tab === 'years' ? years :
    semesters;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Academic Structure</h1>
          <p className="text-sm text-slate-500 mt-1">
            Faculties → Departments → Programs → Years → Semesters (Team 1 Academic)
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border ${
              tab === t.id
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
          notImpl ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create form */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="text-sm font-semibold text-slate-800">Add {tab.slice(0, -1)}</div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Name / Label *"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {(tab === 'faculties' || tab === 'departments' || tab === 'programs') && (
            <input
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}
          {(tab === 'departments' || tab === 'programs' || tab === 'semesters') && (
            <select
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
            >
              <option value="">
                {tab === 'departments' ? 'Faculty (optional)' :
                 tab === 'programs' ? 'Department (optional)' :
                 'Academic year (optional)'}
              </option>
              {(tab === 'departments' ? faculties : tab === 'programs' ? departments : years).map((x: any) => (
                <option key={x.id} value={x.id}>{x.name || x.label || x.code || x.id}</option>
              ))}
            </select>
          )}
          <button
            onClick={onCreate}
            disabled={saving || !name.trim() || notImpl}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white text-sm disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading…
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-sm">No records yet. Create the first one above.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Name</th>
                <th className="text-left px-4 py-3 font-medium">Code / ID</th>
                <th className="text-left px-4 py-3 font-medium">Parent</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r: any) => (
                <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.name || r.label || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{r.code || r.id}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {r.faculty_id || r.department_id || r.academic_year_id || '—'}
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

export default DeanAcademicStructure;
