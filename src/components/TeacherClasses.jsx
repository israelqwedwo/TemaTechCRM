import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, Plus, Send, Trash2, Pencil, Lock, AlertCircle, Users, BookOpen } from 'lucide-react';
import { api } from '../services/api';
import { ClassAttendance, ClassNotices, ClassTimetable, ImportPanel } from './ClassTools';
import { Empty, btnDanger, btnGhost, btnPrimary, card, useToast } from './ui';

// Plain-language names for the technical gradebook states.
const STATE = {
  DRAFT: { label: 'You are still entering marks', tone: 'bg-amber-100 text-amber-800', hint: 'Nothing is visible to students yet.' },
  SUBMITTED: { label: 'Sent to the registry', tone: 'bg-sky-100 text-sky-800', hint: 'Waiting for the registry to check your marks.' },
  APPROVED: { label: 'Approved', tone: 'bg-emerald-100 text-emerald-800', hint: 'Checked. The registry will publish it to students.' },
  PUBLISHED: { label: 'Students can see these results', tone: 'bg-emerald-100 text-emerald-800', hint: 'Published to students and parents.' },
};
const QUICK = [['Quiz', 'quiz', 20, 10], ['Class test', 'test', 30, 20], ['Assignment', 'assignment', 20, 20], ['Practical work', 'practical', 100, 30], ['Exam', 'exam', 100, 40]];

const gradeFor = (pct, rule) => rule?.rules?.bands?.find((b) => pct >= Number(b.min) && pct <= Number(b.max))?.grade || null;

/** mode "teacher": enter marks. mode "review": the registry checks, approves and publishes. */
export default function TeacherClasses({ mode = 'teacher' }) {
  const toast = useToast();
  const [classes, setClasses] = useState(null);
  const [openId, setOpenId] = useState(null);

  const loadClasses = useCallback(() => api.academic.getAssignments().then((r) => setClasses(r.assignments || [])).catch((e) => { toast.error(e.message); setClasses([]); }), [toast]);
  useEffect(() => { loadClasses(); }, [loadClasses]);

  if (openId) return <ClassSheet id={openId} mode={mode} onBack={() => { setOpenId(null); loadClasses(); }} />;
  if (!classes) return <Empty>Loading your classes…</Empty>;

  const list = mode === 'review' ? [...classes].sort((a, b) => (a.gradebook_status === 'SUBMITTED' ? -1 : 0) - (b.gradebook_status === 'SUBMITTED' ? -1 : 0)) : classes;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-primary-950">{mode === 'review' ? 'Results from teachers' : 'My classes'}</h2>
        <p className="text-sm text-slate-500 mt-1">{mode === 'review' ? 'Open a class to check the marks, then approve and publish them to students.' : 'Open a class to set up its assignments and tests, and type in your students’ marks.'}</p>
      </div>
      {list.length === 0 ? (
        <div className={`${card} text-center space-y-2`}><BookOpen className="h-8 w-8 mx-auto text-primary-600" /><p className="font-bold">{mode === 'review' ? 'No classes have been set up yet.' : 'You have no classes yet.'}</p><p className="text-sm text-slate-500">{mode === 'review' ? 'Use “Classes & Teachers” in Academic Setup to give a teacher a class.' : 'The registry will give you a class. It will appear here straight away.'}</p></div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((c) => {
            const st = STATE[c.gradebook_status] || STATE.DRAFT;
            const needs = mode === 'review' && c.gradebook_status === 'SUBMITTED';
            return (
              <button key={c.id} onClick={() => setOpenId(c.id)} className={`glass-card text-left !p-5 space-y-3 ${needs ? 'ring-2 ring-sky-400' : ''}`}>
                <div className="flex items-start justify-between gap-2"><span className="text-[11px] font-bold uppercase tracking-wider text-accent-600">{c.course_code}</span><span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${st.tone}`}>{needs ? 'Needs your check' : st.label}</span></div>
                <p className="font-display text-lg font-bold text-primary-950 leading-snug">{c.course_name}</p>
                <p className="text-xs text-slate-500">{c.program_name} · {c.period_name}{c.instructor_name ? ` · ${c.instructor_name}` : ''}</p>
                <p className="text-xs font-bold text-primary-700">{mode === 'review' ? 'Open results →' : 'Open class →'}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ClassSheet({ id, mode, onBack }) {
  const toast = useToast();
  const [tab, setTab] = useState('marks');
  const [data, setData] = useState(null);
  const [cells, setCells] = useState({}); // "ceid:aid" -> string typed by the teacher
  const [dirty, setDirty] = useState(new Set());
  const [adding, setAdding] = useState(null); // assessment draft being added/edited
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api.academic.getGradebook(id);
      setData(d);
      const c = {};
      for (const r of d.results) c[`${r.course_enrollment_id}:${r.assessment_id}`] = r.absent ? 'A' : String(r.score);
      setCells(c); setDirty(new Set());
    } catch (e) { toast.error(e.message); }
  }, [id, toast]);
  useEffect(() => { load(); }, [load]);

  const status = data?.gradebook?.status || 'DRAFT';
  const locked = status !== 'DRAFT';
  const teacherCanEdit = mode === 'teacher' && !locked;

  const weightTotal = useMemo(() => (data?.assessments || []).reduce((s, a) => s + Number(a.weight || 0), 0), [data]);
  const missing = useMemo(() => {
    if (!data) return 0;
    let n = 0;
    for (const r of data.roster) for (const a of data.assessments) if ((cells[`${r.course_enrollment_id}:${a.id}`] ?? '') === '') n += 1;
    return n;
  }, [data, cells]);

  if (!data) return <Empty>Opening class…</Empty>;
  const { assignment, assessments, roster, gradingRule } = data;

  const setCell = (ce, a, v) => { setCells((c) => ({ ...c, [`${ce}:${a}`]: v })); setDirty((d) => new Set(d).add(a)); };

  const saveAll = async (quiet) => {
    setBusy(true);
    try {
      for (const aid of dirty) {
        const marks = roster.map((r) => {
          const raw = String(cells[`${r.course_enrollment_id}:${aid}`] ?? '').trim();
          if (raw === '') return { course_enrollment_id: r.course_enrollment_id, score: null };
          if (/^a(bs(ent)?)?$/i.test(raw)) return { course_enrollment_id: r.course_enrollment_id, absent: true };
          return { course_enrollment_id: r.course_enrollment_id, score: raw };
        });
        await api.academic.saveMarks(id, aid, marks);
      }
      if (!quiet) toast.success('Marks saved');
      await load();
      return true;
    } catch (e) { toast.error(e.message); return false; } finally { setBusy(false); }
  };

  const saveAssessment = async (e) => {
    e.preventDefault();
    try {
      const body = { name: adding.name, assessment_type: adding.type, max_score: Number(adding.max), weight: Number(adding.weight) };
      if (adding.id) await api.academic.updateAssessment(id, adding.id, body); else await api.academic.createAssessment(id, body);
      setAdding(null); toast.success('Saved'); await load();
    } catch (err) { toast.error(err.message); }
  };

  const send = async () => {
    if (dirty.size && !(await saveAll(true))) return;
    try { await api.academic.submitGradebook(id); toast.success('Sent to the registry'); await load(); } catch (e) { toast.error(e.message); }
  };

  const reviewAction = async (fn, ok) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(e.message); } };

  const totalFor = (r) => {
    let sum = 0, weights = 0, any = false;
    for (const a of assessments) {
      const raw = String(cells[`${r.course_enrollment_id}:${a.id}`] ?? '').trim();
      if (raw === '') continue;
      const v = /^a/i.test(raw) ? 0 : Number(raw);
      if (!Number.isFinite(v)) continue;
      any = true;
      const w = weightTotal > 0 ? Number(a.weight) : 1;
      sum += (v / a.max_score) * w; weights += w;
    }
    if (!any) return null;
    return weightTotal > 0 ? sum : (sum / (weights || 1)) * 100;
  };

  const st = STATE[status];
  const weightOk = Math.abs(weightTotal - 100) < 0.001 || weightTotal === 0;

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm font-bold text-primary-700"><ChevronLeft className="h-4 w-4" /> All classes</button>
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent-600">{assignment.course_code} · {assignment.period_name}</p>
          <h2 className="font-display text-2xl font-extrabold text-primary-950">{assignment.course_name}</h2>
          <p className="text-sm text-slate-500">{assignment.program_name} · {roster.length} student{roster.length === 1 ? '' : 's'}{assignment.instructor_name ? ` · Teacher: ${assignment.instructor_name}` : ''}</p>
        </div>
        <div className="text-right"><span className={`text-xs font-bold px-3 py-1.5 rounded-full ${st.tone}`}>{st.label}</span><p className="text-xs text-slate-500 mt-1.5">{st.hint}</p></div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {[['marks', 'Marks'], ['attendance', 'Attendance'], ['notices', 'Notices'], ['timetable', 'Timetable']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 -mb-px ${tab === k ? 'border-primary-700 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{l}</button>
        ))}
      </div>
      {tab === 'attendance' && <ClassAttendance id={id} canEdit={mode === 'teacher'} />}
      {tab === 'notices' && <ClassNotices id={id} mine />}
      {tab === 'timetable' && <ClassTimetable id={id} />}

      {tab === 'marks' && (<>
      {/* STEP 1 */}
      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-display text-lg font-bold text-primary-950"><span className="step">1</span> What are students graded on?</h3><p className="text-sm text-slate-500 mt-1">Add the quizzes, tests, assignments and exams for this class. Each one counts for a percentage of the final mark.</p></div>
          {teacherCanEdit && <button className={btnPrimary} onClick={() => setAdding({ name: '', type: 'quiz', max: 20, weight: Math.max(0, 100 - weightTotal) })}><Plus className="h-4 w-4" /> Add</button>}
        </div>

        {adding && (
          <form onSubmit={saveAssessment} className="rounded-2xl bg-primary-50/60 border border-primary-100 p-4 space-y-3">
            {!adding.id && <div className="flex flex-wrap gap-2"><span className="text-xs font-semibold text-slate-500 self-center">Quick pick:</span>{QUICK.map(([n, t, m, w]) => <button type="button" key={n} onClick={() => setAdding({ ...adding, name: n, type: t, max: m, weight: Math.min(w, Math.max(0, 100 - weightTotal)) })} className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold hover:border-primary-400">{n}</button>)}</div>}
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="text-xs font-semibold text-slate-500 space-y-1">Name<input required className="field" placeholder="e.g. Quiz 1" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-500 space-y-1">Marked out of<input required type="number" min="1" step="any" className="field" value={adding.max} onChange={(e) => setAdding({ ...adding, max: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-500 space-y-1">Counts for (% of final mark)<input required type="number" min="0" max="100" step="any" className="field" value={adding.weight} onChange={(e) => setAdding({ ...adding, weight: e.target.value })} /></label>
            </div>
            <div className="flex gap-2"><button className={btnPrimary}>{adding.id ? 'Save changes' : 'Add to class'}</button><button type="button" className={btnGhost} onClick={() => setAdding(null)}>Cancel</button></div>
          </form>
        )}

        {assessments.length === 0 ? <Empty>Nothing added yet. Tap <b>Add</b> to create your first quiz, test or assignment.</Empty> : (
          <div className="space-y-2">
            {assessments.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <div><p className="font-bold text-primary-950">{a.name}</p><p className="text-xs text-slate-500">Marked out of {a.max_score} · counts for {a.weight}%</p></div>
                {teacherCanEdit && <div className="flex gap-2"><button className={btnGhost} onClick={() => setAdding({ id: a.id, name: a.name, type: a.assessment_type, max: a.max_score, weight: a.weight })}><Pencil className="h-3.5 w-3.5" /> Edit</button><button className={btnDanger} onClick={() => window.confirm(`Remove “${a.name}” and all its marks?`) && api.academic.deleteAssessment(id, a.id).then(load).catch((e) => toast.error(e.message))}><Trash2 className="h-3.5 w-3.5" /></button></div>}
              </div>
            ))}
            <p className={`text-sm font-bold flex items-center gap-2 ${weightOk ? 'text-emerald-700' : 'text-amber-700'}`}>{weightOk ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} Together these count for {weightTotal}% {weightOk ? '— perfect.' : `— they need to add up to 100% (${weightTotal < 100 ? `${100 - weightTotal}% to go` : `${weightTotal - 100}% too much`}).`}</p>
          </div>
        )}
      </section>

      {/* STEP 2 */}
      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-display text-lg font-bold text-primary-950"><span className="step">2</span> Type in the marks</h3><p className="text-sm text-slate-500 mt-1">{teacherCanEdit ? 'Click a box and type the mark. Type A if the student was absent. Leave empty if not marked yet.' : 'Marks are read-only at this stage.'}</p></div>
          {teacherCanEdit && <button className={btnPrimary} disabled={busy || !dirty.size} onClick={() => saveAll()}>{busy ? 'Saving…' : dirty.size ? 'Save marks' : 'All saved'}</button>}
        </div>
        {teacherCanEdit && assessments.length > 0 && roster.length > 0 && <ImportPanel kind="marks" classId={id} assessments={assessments} roster={roster} onDone={load} />}
        {roster.length === 0 ? <Empty><Users className="h-5 w-5 inline mr-1" /> No students are enrolled in this class yet. Students appear here once the registry approves their admission.</Empty>
          : assessments.length === 0 ? <Empty>Add at least one assignment or test in step 1, then the mark sheet appears here.</Empty> : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200">
                <th className="py-2 pr-4">Student</th>
                {assessments.map((a) => <th key={a.id} className="py-2 px-2 text-center whitespace-nowrap">{a.name}<span className="block normal-case font-medium">out of {a.max_score}</span></th>)}
                <th className="py-2 pl-3 text-center">Total</th>{gradingRule && <th className="py-2 text-center">Grade</th>}
              </tr></thead>
              <tbody>
                {roster.map((r) => {
                  const t = totalFor(r);
                  return (
                    <tr key={r.course_enrollment_id} className="border-b border-slate-100">
                      <td className="py-2 pr-4"><p className="font-semibold text-primary-950">{r.display_name}</p><p className="text-[11px] text-slate-400">{r.student_number}</p></td>
                      {assessments.map((a) => {
                        const key = `${r.course_enrollment_id}:${a.id}`; const v = cells[key] ?? '';
                        const bad = v !== '' && !/^a/i.test(v) && (Number(v) > a.max_score || Number(v) < 0 || !Number.isFinite(Number(v)));
                        return <td key={a.id} className="py-1.5 px-1.5 text-center"><input disabled={!teacherCanEdit} inputMode="decimal" value={v} onChange={(e) => setCell(r.course_enrollment_id, a.id, e.target.value)} aria-label={`${r.display_name} ${a.name}`} className={`w-16 text-center rounded-lg border px-2 py-1.5 font-semibold ${bad ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50 focus:bg-white'} disabled:bg-transparent disabled:border-transparent`} /></td>;
                      })}
                      <td className="py-2 pl-3 text-center font-bold text-primary-950">{t === null ? '—' : `${Math.round(t * 10) / 10}%`}</td>
                      {gradingRule && <td className="py-2 text-center font-extrabold text-accent-600">{t === null ? '' : gradeFor(t, gradingRule) || ''}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!gradingRule && roster.length > 0 && <p className="text-xs text-slate-500">Letter grades will appear once the registry sets up a grading scale for this programme.</p>}
      </section>

      {/* STEP 3 */}
      <section className={`${card} space-y-4`}>
        <h3 className="font-display text-lg font-bold text-primary-950"><span className="step">3</span> {mode === 'review' ? 'Check and publish' : 'Send to the registry'}</h3>
        {mode === 'teacher' && (
          status === 'DRAFT' ? (
            <>
              <ul className="text-sm space-y-1.5">
                <li className={assessments.length ? 'text-emerald-700' : 'text-slate-500'}>{assessments.length ? '✓' : '○'} At least one assignment or test is added</li>
                <li className={weightOk && assessments.length ? 'text-emerald-700' : 'text-slate-500'}>{weightOk && assessments.length ? '✓' : '○'} They count for exactly 100% together</li>
                <li className={missing === 0 && assessments.length && roster.length ? 'text-emerald-700' : 'text-slate-500'}>{missing === 0 && assessments.length && roster.length ? '✓' : '○'} Every student has a mark{missing ? ` (${missing} still empty)` : ''}</li>
              </ul>
              <button className={btnPrimary} onClick={send} disabled={busy || !assessments.length}><Send className="h-4 w-4" /> Send marks to the registry</button>
              <p className="text-xs text-slate-500">After you send, the marks are locked. Students only see them once the registry publishes them.</p>
            </>
          ) : <p className="text-sm flex items-center gap-2 text-slate-600"><Lock className="h-4 w-4" /> {st.hint} If you spot a mistake, ask the registry to reopen the marks.</p>
        )}
        {mode === 'review' && (
          <div className="flex flex-wrap gap-2 items-center">
            {status === 'SUBMITTED' && <>
              <button className={btnPrimary} onClick={() => reviewAction(() => api.academic.reviewGradebook(id, { decision: 'APPROVED' }), 'Approved')}><CheckCircle2 className="h-4 w-4" /> Approve marks</button>
              <button className={btnGhost} onClick={() => { const n = window.prompt('What should the teacher fix?'); if (n) reviewAction(() => api.academic.reviewGradebook(id, { decision: 'DRAFT', review_note: n }), 'Sent back to the teacher'); }}>Send back to teacher</button></>}
            {status === 'APPROVED' && <button className={btnPrimary} onClick={() => reviewAction(() => api.academic.publishGradebook(id), 'Published to students')}><Send className="h-4 w-4" /> Publish to students</button>}
            {['APPROVED', 'PUBLISHED'].includes(status) && <button className={btnGhost} onClick={() => { const n = window.prompt('Why are you reopening these marks? (the teacher will be able to edit again)'); if (n) reviewAction(() => api.academic.reopenGradebook(id, n), 'Reopened for the teacher'); }}>Reopen for corrections</button>}
            {status === 'DRAFT' && <p className="text-sm text-slate-500">The teacher is still entering marks. You will be able to check them once they are sent.</p>}
            {status === 'PUBLISHED' && <p className="text-sm text-emerald-700 font-semibold">Students and parents can see these results.</p>}
          </div>
        )}
      </section>
      </>)}
    </div>
  );
}
