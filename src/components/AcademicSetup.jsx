import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Pencil, Trash2, GraduationCap, Layers, CalendarDays, UserCheck, Scale, ClipboardCheck, Users, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { ImportPanel } from './ClassTools';
import TeacherClasses from './TeacherClasses';
import { Badge, Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, useToast } from './ui';

const STEPS = [
  ['home', 'Start here', Layers],
  ['programmes', 'Programmes & courses', GraduationCap],
  ['semesters', 'Semesters', CalendarDays],
  ['classes', 'Classes & teachers', UserCheck],
  ['grading', 'Grading scale', Scale],
  ['results', 'Results from teachers', ClipboardCheck],
  ['students', 'Students', Users],
];
const DEFAULT_BANDS = [['A', 80, 100], ['B', 70, 79.99], ['C', 60, 69.99], ['D', 50, 59.99], ['E', 40, 49.99], ['F', 0, 39.99]];

export default function AcademicSetup({ initial = 'home' }) {
  const toast = useToast();
  const [step, setStep] = useState(initial);
  const [d, setD] = useState(null);

  const load = useCallback(async () => {
    try {
      const [p, per, t, a, r, s] = await Promise.all([api.academic.getPrograms(), api.academic.getPeriods(), api.academic.getTeachers(), api.academic.getAssignments(), api.academic.getGradingRules(), api.academic.getStudents()]);
      setD({ programs: p.programs || [], periods: per.periods || [], teachers: t.teachers || [], assignments: a.assignments || [], rules: r.rules || [], students: s.students || [] });
    } catch (e) { toast.error(e.message); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); await load(); return true; } catch (e) { toast.error(e.message); return false; } };

  const checks = useMemo(() => d && ({
    programmes: d.programs.length > 0 && d.programs.some((p) => p.courses.length > 0),
    semesters: d.periods.some((p) => p.status === 'active'),
    classes: d.assignments.length > 0,
    grading: d.rules.some((r) => r.status === 'active'),
  }), [d]);

  if (!d) return <Empty>Loading academic setup…</Empty>;
  const pending = d.assignments.filter((a) => a.gradebook_status === 'SUBMITTED').length;

  return (
    <div className="grid lg:grid-cols-[16rem_1fr] gap-6 items-start">
      <nav className="glass-card !p-3 lg:sticky lg:top-4 space-y-1">
        {STEPS.map(([k, label, Icon], i) => {
          const done = checks[k];
          return (
            <button key={k} onClick={() => setStep(k)} className={`w-full flex items-center gap-3 text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${step === k ? 'bg-primary-700 text-white' : 'text-slate-600 hover:bg-primary-50'}`}>
              <Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{label}</span>
              {k === 'results' && pending > 0 ? <span className="text-[10px] font-extrabold bg-amber-400 text-amber-950 rounded-full px-2 py-0.5">{pending}</span>
                : done === undefined ? null : done ? <CheckCircle2 className={`h-4 w-4 ${step === k ? 'text-white' : 'text-emerald-500'}`} /> : <Circle className={`h-4 w-4 ${step === k ? 'text-white/70' : 'text-slate-300'}`} />}
              {i === 0 && null}
            </button>
          );
        })}
      </nav>

      <div className="min-w-0">
        {step === 'home' && <Home d={d} checks={checks} go={setStep} pending={pending} />}
        {step === 'programmes' && <Programmes d={d} run={run} />}
        {step === 'semesters' && <Semesters d={d} run={run} />}
        {step === 'classes' && <Classes d={d} run={run} />}
        {step === 'grading' && <Grading d={d} run={run} />}
        {step === 'results' && <TeacherClasses mode="review" />}
        {step === 'students' && <Students d={d} reload={load} />}
      </div>
    </div>
  );
}

function Title({ title, help }) {
  return <div className="mb-5"><h2 className="font-display text-2xl font-extrabold text-primary-950">{title}</h2><p className="text-sm text-slate-500 mt-1 max-w-2xl">{help}</p></div>;
}

function Home({ d, checks, go, pending }) {
  const items = [
    ['programmes', 'Add your programmes and their courses', 'The trades you teach (for example Welding) and the subjects inside each.', checks.programmes],
    ['semesters', 'Open the current semester', 'Students are enrolled and marked per semester.', checks.semesters],
    ['classes', 'Give each course a teacher', 'This creates a “class” the teacher can open to enter marks.', checks.classes],
    ['grading', 'Set the grading scale', 'Decide what mark earns an A, B, C…', checks.grading],
  ];
  const next = items.find((i) => !i[3]);
  return (
    <div>
      <Title title="Academic setup" help="Follow the steps from top to bottom. Each step takes a minute and ticks itself off when it is done." />
      {pending > 0 && <button onClick={() => go('results')} className="w-full mb-4 text-left rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex items-center justify-between"><span className="font-bold text-amber-900">{pending} class{pending > 1 ? 'es' : ''} waiting for your check</span><ArrowRight className="h-4 w-4 text-amber-900" /></button>}
      <div className="space-y-3">
        {items.map(([k, t, desc, done], i) => (
          <button key={k} onClick={() => go(k)} className={`w-full text-left glass-card !p-5 flex items-start gap-4 ${next && next[0] === k ? 'ring-2 ring-primary-400' : ''}`}>
            <span className={`h-9 w-9 rounded-full grid place-items-center font-extrabold shrink-0 ${done ? 'bg-emerald-500 text-white' : 'bg-primary-100 text-primary-700'}`}>{done ? '✓' : i + 1}</span>
            <span className="flex-1"><span className="block font-bold text-primary-950">{t}</span><span className="block text-sm text-slate-500 mt-0.5">{desc}</span></span>
            {next && next[0] === k && <span className="text-xs font-bold text-primary-700 self-center">Do this next →</span>}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-3 mt-6 text-center">
        {[[d.programs.length, 'Programmes'], [d.assignments.length, 'Classes'], [d.students.length, 'Students']].map(([n, l]) => <div key={l} className="glass-card !p-4"><p className="font-display text-3xl font-extrabold text-primary-800">{n}</p><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{l}</p></div>)}
      </div>
    </div>
  );
}

function Programmes({ d, run }) {
  const [form, setForm] = useState(null);
  const [courseForm, setCourseForm] = useState(null);
  const [open, setOpen] = useState(d.programs[0]?.id || null);

  const saveProgramme = async (e) => {
    e.preventDefault();
    const body = { code: form.code, name: form.name, category: form.category, duration_years: Number(form.years), credential: form.credential };
    if (await run(() => (form.id ? api.academic.updateProgram(form.id, body) : api.academic.createProgram(body)), 'Programme saved')) setForm(null);
  };
  const saveCourse = async (e) => {
    e.preventDefault();
    const body = { program_id: courseForm.program_id, code: courseForm.code, name: courseForm.name, credits: Number(courseForm.credits || 0), level: courseForm.level || '' };
    if (await run(() => (courseForm.id ? api.academic.updateCourse(courseForm.id, body) : api.academic.createCourse(body)), 'Course saved')) setCourseForm(null);
  };

  return (
    <div>
      <Title title="Programmes & courses" help="A programme is a trade you teach (like Welding). Courses are the subjects inside it (like Arc Welding Practice)." />
      <div className="flex justify-end mb-3"><button className={btnPrimary} onClick={() => setForm({ code: '', name: '', category: '', years: 2, credential: '' })}><Plus className="h-4 w-4" /> Add programme</button></div>
      {form && (
        <form onSubmit={saveProgramme} className={`${card} mb-4 grid sm:grid-cols-2 gap-3`}>
          <Field label="Programme name"><input required className={input} placeholder="e.g. Welding & Fabrication" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Short code" hint="2–5 letters, e.g. WLD"><input required className={input} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
          <Field label="Department / category"><input className={input} placeholder="e.g. Engineering" value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
          <Field label="Length (years)"><input required type="number" min="1" max="8" className={input} value={form.years} onChange={(e) => setForm({ ...form, years: e.target.value })} /></Field>
          <Field label="Certificate awarded"><input className={input} placeholder="e.g. National Certificate II" value={form.credential || ''} onChange={(e) => setForm({ ...form, credential: e.target.value })} /></Field>
          <div className="flex items-end gap-2"><button className={btnPrimary}>Save programme</button><button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      {d.programs.length === 0 ? <Empty>No programmes yet. Click “Add programme” to begin.</Empty> : (
        <div className="space-y-3">
          {d.programs.map((p) => (
            <div key={p.id} className="glass-card !p-0 overflow-hidden">
              <button className="w-full flex items-center justify-between gap-3 text-left px-5 py-4" onClick={() => setOpen(open === p.id ? null : p.id)}>
                <span><span className="block font-bold text-primary-950">{p.name} <span className="text-xs font-semibold text-slate-400">{p.code}</span></span><span className="block text-xs text-slate-500">{[p.category, p.credential, `${p.duration_years} year${p.duration_years > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</span></span>
                <Badge tone="blue">{p.courses.length} course{p.courses.length === 1 ? '' : 's'}</Badge>
              </button>
              {open === p.id && (
                <div className="px-5 pb-5 space-y-3 border-t border-slate-100 pt-4">
                  {p.courses.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                      <span><b>{c.name}</b> <span className="text-slate-400 text-xs">{c.code}{c.level ? ` · Year ${c.level}` : ''}</span></span>
                      <span className="flex gap-1.5"><button className={btnGhost} onClick={() => setCourseForm({ id: c.id, program_id: p.id, code: c.code, name: c.name, credits: c.credits, level: c.level || '' })}><Pencil className="h-3.5 w-3.5" /></button><button className={btnDanger} onClick={() => window.confirm(`Hide “${c.name}”? Existing marks are kept.`) && run(() => api.academic.updateCourse(c.id, { status: 'archived' }), 'Course hidden')}><Trash2 className="h-3.5 w-3.5" /></button></span>
                    </div>
                  ))}
                  {courseForm && courseForm.program_id === p.id ? (
                    <form onSubmit={saveCourse} className="grid sm:grid-cols-4 gap-3 rounded-2xl bg-primary-50/60 border border-primary-100 p-4">
                      <div className="sm:col-span-2"><Field label="Course name"><input required className={input} value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} /></Field></div>
                      <Field label="Code"><input required className={input} placeholder="WLD101" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} /></Field>
                      <Field label="Year"><input type="number" min="1" max="6" className={input} value={courseForm.level} onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })} /></Field>
                      <div className="sm:col-span-4 flex gap-2"><button className={btnPrimary}>Save course</button><button type="button" className={btnGhost} onClick={() => setCourseForm(null)}>Cancel</button></div>
                    </form>
                  ) : (
                    <div className="flex gap-2"><button className={btnGhost} onClick={() => setCourseForm({ program_id: p.id, code: '', name: '', credits: 3, level: '' })}><Plus className="h-4 w-4" /> Add course</button><button className={btnGhost} onClick={() => setForm({ id: p.id, code: p.code, name: p.name, category: p.category, years: p.duration_years, credential: p.credential })}><Pencil className="h-3.5 w-3.5" /> Edit programme</button><button className={btnDanger} onClick={() => window.confirm(`Hide the programme “${p.name}”? It disappears from the website but nothing is deleted.`) && run(() => api.academic.updateProgram(p.id, { status: 'archived' }), 'Programme hidden')}>Hide</button></div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Semesters({ d, run }) {
  const [form, setForm] = useState(null);
  const current = d.periods.find((p) => p.status === 'active');
  const makeCurrent = async (p) => {
    if (current && !window.confirm(`“${current.name}” will be closed and “${p.name}” becomes the current semester. Continue?`)) return;
    if (current) { const ok = await run(() => api.academic.updatePeriod(current.id, { status: 'closed' })); if (!ok) return; }
    run(() => api.academic.updatePeriod(p.id, { status: 'active' }), `${p.name} is now the current semester`);
  };
  return (
    <div>
      <Title title="Semesters" help="A semester is a teaching period. Only one is “current” at a time — that is the one teachers enter marks for." />
      <div className="flex justify-end mb-3"><button className={btnPrimary} onClick={() => setForm({ name: '', start_date: '', end_date: '' })}><Plus className="h-4 w-4" /> Add semester</button></div>
      {form && (
        <form onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.academic.createPeriod({ ...form, status: current ? 'planned' : 'active' }), 'Semester added')) setForm(null); }} className={`${card} mb-4 grid sm:grid-cols-3 gap-3`}>
          <Field label="Name"><input required className={input} placeholder="Semester 1 · 2026/27" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Starts"><input required type="date" className={input} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
          <Field label="Ends"><input required type="date" className={input} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></Field>
          <div className="sm:col-span-3 flex gap-2"><button className={btnPrimary}>Save</button><button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      {d.periods.length === 0 ? <Empty>No semesters yet.</Empty> : (
        <div className="space-y-2">{d.periods.map((p) => (
          <div key={p.id} className="glass-card !p-4 flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-bold text-primary-950">{p.name}</p><p className="text-xs text-slate-500">{p.start_date} → {p.end_date}</p></div>
            <div className="flex items-center gap-2">
              <Badge tone={p.status === 'active' ? 'green' : p.status === 'closed' ? 'slate' : 'amber'}>{p.status === 'active' ? 'Current' : p.status === 'closed' ? 'Finished' : 'Upcoming'}</Badge>
              {p.status !== 'active' && p.status !== 'closed' && <button className={btnGhost} onClick={() => makeCurrent(p)}>Make current</button>}
              {p.status === 'active' && <button className={btnGhost} onClick={() => window.confirm('Mark this semester as finished?') && run(() => api.academic.updatePeriod(p.id, { status: 'closed' }), 'Semester finished')}>Finish semester</button>}
            </div>
          </div>))}</div>
      )}
    </div>
  );
}

function Classes({ d, run }) {
  const [form, setForm] = useState({ course_id: '', academic_period_id: '', instructor_account_id: '' });
  const courses = d.programs.flatMap((p) => p.courses.map((c) => ({ ...c, program_name: p.name })));
  const periods = d.periods.filter((p) => p.status !== 'closed');
  const ready = courses.length && periods.length && d.teachers.length;
  return (
    <div>
      <Title title="Classes & teachers" help="A class is one course taught by one teacher in one semester. Once created, it appears on that teacher’s dashboard." />
      {!ready ? <Empty>{!courses.length ? 'Add a programme with courses first.' : !periods.length ? 'Add a semester first.' : 'There are no teacher accounts yet. Add a Teacher under Users & Access.'}</Empty> : (
        <form onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.academic.createAssignment({ course_id: Number(form.course_id), academic_period_id: Number(form.academic_period_id), instructor_account_id: Number(form.instructor_account_id) }), 'Class created — the teacher can see it now')) setForm({ course_id: '', academic_period_id: form.academic_period_id, instructor_account_id: '' }); }} className={`${card} mb-5 grid sm:grid-cols-4 gap-3 items-end`}>
          <Field label="Course"><select required className={input} value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}><option value="">Choose…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.program_name} — {c.name}</option>)}</select></Field>
          <Field label="Semester"><select required className={input} value={form.academic_period_id} onChange={(e) => setForm({ ...form, academic_period_id: e.target.value })}><option value="">Choose…</option>{periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Teacher"><select required className={input} value={form.instructor_account_id} onChange={(e) => setForm({ ...form, instructor_account_id: e.target.value })}><option value="">Choose…</option>{d.teachers.map((t) => <option key={t.account_id} value={t.account_id}>{t.display_name}</option>)}</select></Field>
          <button className={btnPrimary}>Create class</button>
        </form>
      )}
      {d.assignments.length === 0 ? null : (
        <div className="space-y-2">{d.assignments.map((a) => (
          <div key={a.id} className="glass-card !p-4 flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-bold text-primary-950">{a.course_name} <span className="text-xs text-slate-400">{a.course_code}</span></p><p className="text-xs text-slate-500">{a.program_name} · {a.period_name} · Teacher: <b>{a.instructor_name}</b></p></div>
            <button className={btnDanger} onClick={() => window.confirm('Remove this class? Only possible while no marks are entered.') && run(() => api.academic.removeAssignment(a.id), 'Class removed')}><Trash2 className="h-3.5 w-3.5" /></button>
          </div>))}</div>
      )}
    </div>
  );
}

function Grading({ d, run }) {
  const [programId, setProgramId] = useState(d.programs[0]?.id || '');
  const existing = d.rules.find((r) => String(r.program_id) === String(programId) && r.status === 'active');
  const [bands, setBands] = useState(null);
  useEffect(() => {
    if (existing) { try { setBands(JSON.parse(existing.rules_json).bands.map((b) => [b.grade, b.min, b.max])); return; } catch { /* fall through */ } }
    setBands(null);
  }, [existing?.id, programId]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = bands || [];
  const set = (i, j, v) => setBands(rows.map((r, k) => (k === i ? r.map((x, m) => (m === j ? v : x)) : r)));
  const save = async () => {
    const payload = { bands: rows.map(([grade, min, max]) => ({ grade, min: Number(min), max: Number(max) })) };
    if (existing) await run(() => api.academic.updateGradingRule(existing.id, { rules: payload }), 'Grading scale saved');
    else await run(() => api.academic.createGradingRule({ program_id: Number(programId), name: 'Grading scale', status: 'active', rules: payload }), 'Grading scale saved');
  };
  return (
    <div>
      <Title title="Grading scale" help="Decide which percentage earns which grade. It is used to show grades on mark sheets and report cards." />
      {d.programs.length === 0 ? <Empty>Add a programme first.</Empty> : (
        <div className={`${card} space-y-4`}>
          <Field label="Programme"><select className={input} value={programId} onChange={(e) => setProgramId(e.target.value)}>{d.programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          {!bands ? (
            <div className="text-center space-y-3 py-4"><p className="text-sm text-slate-500">This programme has no grading scale yet.</p><button className={btnPrimary} onClick={() => setBands(DEFAULT_BANDS.map((b) => [...b]))}>Start with A–F (you can change it)</button></div>
          ) : (
            <>
              <div className="grid grid-cols-[4rem_1fr_1fr_2rem] gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400"><span>Grade</span><span>From %</span><span>To %</span><span /></div>
              {rows.map((r, i) => (
                <div key={i} className="grid grid-cols-[4rem_1fr_1fr_2rem] gap-2 items-center">
                  <input className={`${input} text-center font-extrabold`} value={r[0]} onChange={(e) => set(i, 0, e.target.value)} />
                  <input type="number" step="any" className={input} value={r[1]} onChange={(e) => set(i, 1, e.target.value)} />
                  <input type="number" step="any" className={input} value={r[2]} onChange={(e) => set(i, 2, e.target.value)} />
                  <button className="text-slate-400 hover:text-red-500" onClick={() => setBands(rows.filter((_, k) => k !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <div className="flex gap-2"><button className={btnGhost} onClick={() => setBands([...rows, ['', 0, 0]])}><Plus className="h-4 w-4" /> Add grade</button><button className={btnPrimary} onClick={save}>Save grading scale</button></div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Students({ d, reload }) {
  const [q, setQ] = useState('');
  const list = d.students.filter((s) => !q || `${s.display_name} ${s.student_number || ''} ${s.program_name || ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <Title title="Students" help="Everyone admitted to TTI. New students appear here automatically when an application is approved." />
 <div className="mb-4"><ImportPanel kind="students" onDone={reload} /></div>
      <input className={`${input} mb-3 max-w-sm`} placeholder="Search name, number or programme" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? <Empty>No students yet.</Empty> : (
        <div className={`${card} !p-0 overflow-hidden`}><table className="w-full text-sm"><thead><tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b"><th className="py-3 px-5">Student</th><th>Number</th><th>Programme</th></tr></thead><tbody>
          {list.map((s) => <tr key={s.student_profile_id} className="border-b border-slate-100"><td className="py-3 px-5 font-semibold text-primary-950">{s.display_name}</td><td className="text-slate-500">{s.student_number || '—'}</td><td className="text-slate-500">{s.program_name || '—'}</td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
