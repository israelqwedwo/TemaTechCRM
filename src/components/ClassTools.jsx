import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Megaphone, Clock, Trash2, Plus, Send, Upload, Download } from 'lucide-react';
import { api } from '../services/api';
import { Empty, btnGhost, btnPrimary, card, useToast } from './ui';

const STATUS = [['present', 'Present', 'bg-emerald-600 text-white', 'border-emerald-300 text-emerald-700'], ['late', 'Late', 'bg-amber-500 text-white', 'border-amber-300 text-amber-700'], ['absent', 'Absent', 'bg-red-600 text-white', 'border-red-300 text-red-700'], ['excused', 'Excused', 'bg-sky-600 text-white', 'border-sky-300 text-sky-700']];
const todayStr = () => new Date().toISOString().slice(0, 10);
export const DAY_NAMES = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Take the register for one class on one day. */
export function ClassAttendance({ id, canEdit = true }) {
  const toast = useToast();
  const [date, setDate] = useState(todayStr());
  const [data, setData] = useState(null);
  const [marks, setMarks] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.campus.attendanceClass(id, date).then((d) => { setData(d); setMarks(Object.fromEntries(d.students.map((s) => [s.course_enrollment_id, s.status]))); }).catch((e) => toast.error(e.message)), [id, date, toast]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <Empty>Loading the register…</Empty>;

  const everyone = (status) => setMarks(Object.fromEntries(data.students.map((s) => [s.course_enrollment_id, status])));
  const unmarked = data.students.filter((s) => !marks[s.course_enrollment_id]).length;
  const save = async () => {
    setBusy(true);
    try {
      const list = data.students.filter((s) => marks[s.course_enrollment_id]).map((s) => ({ course_enrollment_id: s.course_enrollment_id, status: marks[s.course_enrollment_id] }));
      await api.campus.saveAttendance(id, date, list); toast.success(`Attendance saved for ${list.length} students`); await load();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <section className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h3 className="text-lg font-bold text-slate-900 flex items-center gap-2"><CalendarCheck className="h-5 w-5 text-primary-700" /> Take attendance</h3>
          <p className="text-sm text-slate-500">Tap a button for each student. Parents are told automatically when a child is marked absent.</p></div>
        <label className="text-xs font-semibold text-slate-500">Date<input type="date" max={todayStr()} className="field mt-1" value={date} onChange={(e) => setDate(e.target.value || todayStr())} /></label>
      </div>
      {data.students.length === 0 ? <Empty>No students are enrolled in this class yet.</Empty> : (
        <>
          {canEdit && <div className="flex flex-wrap gap-2 items-center"><span className="text-xs font-semibold text-slate-500">Quick:</span><button className={btnGhost} onClick={() => everyone('present')}>Everyone present</button><button className={btnGhost} onClick={() => everyone(null)}>Clear</button></div>}
          <div className="divide-y divide-slate-100">
            {data.students.map((s) => (
              <div key={s.course_enrollment_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0"><p className="font-bold text-slate-900 truncate">{s.name}</p><p className="text-[11px] text-slate-400">{s.student_number}{s.attendance_pct !== null ? ` · ${s.attendance_pct}% attendance so far` : ''}{s.absences ? ` · ${s.absences} absence${s.absences > 1 ? 's' : ''}` : ''}</p></div>
                <div className="flex gap-1.5" role="group" aria-label={`Attendance for ${s.name}`}>
                  {STATUS.map(([key, label, on, off]) => (
                    <button key={key} disabled={!canEdit} onClick={() => setMarks({ ...marks, [s.course_enrollment_id]: marks[s.course_enrollment_id] === key ? null : key })}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border ${marks[s.course_enrollment_id] === key ? `${on} border-transparent` : `bg-white ${off}`}`}>{label}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {canEdit && <div className="flex flex-wrap items-center gap-3"><button className={btnPrimary} onClick={save} disabled={busy}><CalendarCheck className="h-4 w-4" /> {busy ? 'Saving…' : 'Save attendance'}</button>
            {unmarked > 0 && <span className="text-xs text-amber-700 font-semibold">{unmarked} student{unmarked > 1 ? 's' : ''} not marked yet</span>}
            {data.marked && !unmarked && <span className="text-xs text-emerald-700 font-semibold">✓ Register complete for this day</span>}</div>}
        </>
      )}
    </section>
  );
}

/** Notices from a teacher to one class (students and their parents). */
export function ClassNotices({ id, mine = true }) {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: '', body: '' });
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.campus.announcements().then((r) => setList(r.announcements.filter((a) => a.teaching_assignment_id === Number(id)))).catch(() => {}), [id]);
  useEffect(() => { load(); }, [load]);
  const post = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api.campus.postAnnouncement({ ...form, teaching_assignment_id: id }); toast.success(`Sent to ${r.notified} students and parents`); setForm({ title: '', body: '' }); load(); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <section className={`${card} space-y-4`}>
      <div><h3 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary-700" /> Send a notice to this class</h3>
        <p className="text-sm text-slate-500">Students and their parents see it on their dashboard and get a notification.</p></div>
      {mine && <form onSubmit={post} className="space-y-3">
        <input required className="field" placeholder="Title, e.g. Bring your safety boots" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea required rows={3} className="field" placeholder="Your message…" maxLength={1200} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        <button className={btnPrimary} disabled={busy}><Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Send notice'}</button>
      </form>}
      {list.length === 0 ? <p className="text-sm text-slate-400">No notices sent to this class yet.</p> : list.map((n) => (
        <div key={n.id} className="rounded-xl border border-slate-200 p-4 flex justify-between gap-3">
          <div><p className="font-bold text-slate-900">{n.title}</p><p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{n.body}</p><p className="text-[11px] text-slate-400 mt-2">{new Date(n.created_at + 'Z').toLocaleDateString()}</p></div>
          <button className={btnGhost} title="Remove" onClick={async () => { try { await api.campus.deleteAnnouncement(n.id); load(); } catch (e) { toast.error(e.message); } }}><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
    </section>
  );
}

/** Weekly lessons for one class. */
export function ClassTimetable({ id }) {
  const toast = useToast();
  const [slots, setSlots] = useState(null);
  useEffect(() => { api.campus.timetableClass(id).then((r) => setSlots(r.slots)).catch((e) => toast.error(e.message)); }, [id, toast]);
  if (!slots) return <Empty>Loading…</Empty>;
  const upd = (i, k, v) => setSlots(slots.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const save = async () => { try { await api.campus.saveTimetable(id, slots); toast.success('Timetable saved'); } catch (e) { toast.error(e.message); } };
  return (
    <section className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Clock className="h-5 w-5 text-primary-700" /> Weekly timetable</h3><p className="text-sm text-slate-500">When and where this class meets. Students and parents see it on their dashboard.</p></div>
        <button className={btnPrimary} onClick={() => setSlots([...slots, { weekday: 1, start_time: '08:00', end_time: '09:30', room: '' }])}><Plus className="h-4 w-4" /> Add a lesson</button>
      </div>
      {slots.length === 0 && <p className="text-sm text-slate-400">No lessons yet. Press “Add a lesson”.</p>}
      {slots.map((s, i) => (
        <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
          <label className="text-xs font-semibold text-slate-500 col-span-2 sm:col-span-1">Day<select className="field mt-1" value={s.weekday} onChange={(e) => upd(i, 'weekday', Number(e.target.value))}>{DAY_NAMES.slice(1).map((d, k) => <option key={d} value={k + 1}>{d}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-500">Starts<input type="time" className="field mt-1" value={s.start_time} onChange={(e) => upd(i, 'start_time', e.target.value)} /></label>
          <label className="text-xs font-semibold text-slate-500">Ends<input type="time" className="field mt-1" value={s.end_time} onChange={(e) => upd(i, 'end_time', e.target.value)} /></label>
          <label className="text-xs font-semibold text-slate-500">Room<input className="field mt-1" placeholder="e.g. Workshop A" maxLength={40} value={s.room || ''} onChange={(e) => upd(i, 'room', e.target.value)} /></label>
          <button className={btnGhost} onClick={() => setSlots(slots.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /> Remove</button>
        </div>
      ))}
      <button className={btnPrimary} onClick={save}>Save timetable</button>
    </section>
  );
}

function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
const readFile = (file) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsText(file); });

/** Upload a spreadsheet (CSV): check first, then save. kind = 'marks' | 'students'. */
export function ImportPanel({ kind, classId, assessments = [], roster = [], onDone }) {
  const toast = useToast();
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const template = kind === 'students'
    ? 'name,email,programme\nKofi Mensah,kofi@example.com,WLD\nAma Owusu,ama@example.com,ELT\n'
    : `student_number,${assessments.map((a) => a.name).join(',') || 'Quiz 1'}\n${(roster.length ? roster.slice(0, 3) : [{ student_number: 'TTI-2026-00001' }]).map((r) => `${r.student_number},${assessments.map(() => '').join(',')}`).join('\n')}\n`;
  const call = (commit) => (kind === 'students' ? api.campus.importStudents(csv, commit) : api.campus.importMarks(classId, csv, commit));
  const pick = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    setFileName(f.name); setResult(null); setPreview(null);
    const text = await readFile(f); setCsv(text);
    try { setPreview(await (kind === 'students' ? api.campus.importStudents(text, false) : api.campus.importMarks(classId, text, false))); } catch (err) { toast.error(err.message); }
  };
  const commit = async () => {
    setBusy(true);
    try { const r = await call(true); setResult(r); setPreview(null); setCsv(''); toast.success(kind === 'students' ? `${r.created} students added` : `${r.saved} marks saved`); onDone?.(); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  const linksCsv = result?.accounts ? 'name,email,programme,set_password_link\n' + result.accounts.map((a) => [a.name, a.email, a.programme, a.link].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n') : '';

  return (
    <div className="rounded-2xl border border-dashed border-primary-300 bg-primary-50/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-slate-900 text-sm flex items-center gap-2"><Upload className="h-4 w-4 text-primary-700" /> {kind === 'students' ? 'Add many students from a spreadsheet' : 'Fill marks from a spreadsheet'}</p>
        <button className={btnGhost} onClick={() => downloadText(`${kind}-template.csv`, template)}><Download className="h-4 w-4" /> Get the template</button>
      </div>
      <p className="text-xs text-slate-500">{kind === 'students' ? 'Columns: name, email, programme (the programme code, like WLD). Each student gets a link to choose their own password.' : 'One row per student. Use the student number, then a column for each test. Type A for absent. Leave a cell empty to skip it.'} Save your Excel sheet as <b>CSV</b> first.</p>
      <label className={`${btnGhost} cursor-pointer w-fit`}><Upload className="h-4 w-4" /> {fileName || 'Choose CSV file'}<input type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={pick} /></label>
      {preview && (
        <div className="space-y-2 text-sm">
          {kind === 'students' ? (
            <>
              <p className="font-semibold">{preview.valid} of {preview.total} rows are ready{preview.valid < preview.total ? ' — fix the red rows in your file to include them' : ''}.</p>
              {!preview.has_active_period && <p className="text-amber-700 text-xs font-semibold">There is no open semester, so students will be added but not placed in classes until you open one.</p>}
              <div className="max-h-48 overflow-auto rounded-xl border border-slate-200 bg-white">{preview.rows.map((r) => <div key={r.row} className={`px-3 py-1.5 text-xs flex justify-between gap-3 ${r.error ? 'bg-red-50 text-red-700' : ''}`}><span>Row {r.row}: {r.name} · {r.email} · {r.programme}</span><span className="font-bold">{r.error || '✓'}</span></div>)}</div>
            </>
          ) : (
            <>
              <p className="font-semibold">{preview.marks} marks for {preview.students} students in: {preview.columns.join(', ')}.</p>
              {preview.problem_count > 0 && <div className="rounded-xl bg-red-50 text-red-700 text-xs p-3 space-y-1"><p className="font-bold">{preview.problem_count} problem(s) — nothing will be saved until they are fixed:</p>{preview.problems.map((p) => <p key={p}>{p}</p>)}</div>}
            </>
          )}
          <button className={btnPrimary} onClick={commit} disabled={busy || (kind === 'students' ? !preview.valid : preview.problem_count > 0 || !preview.marks)}>{busy ? 'Saving…' : kind === 'students' ? `Add ${preview.valid} students` : `Save ${preview.marks} marks`}</button>
        </div>
      )}
      {result?.accounts && (
        <div className="rounded-xl bg-emerald-50 text-emerald-800 text-sm p-3 space-y-2">
          <p className="font-bold">{result.created} students added{result.skipped ? `, ${result.skipped} skipped` : ''}.</p>
          <p className="text-xs">Download the list of set-password links and share each one with its student (they also appear in the Messages list). Links work for 14 days.</p>
          <button className={btnGhost} onClick={() => downloadText('student-links.csv', linksCsv)}><Download className="h-4 w-4" /> Download links</button>
        </div>
      )}
    </div>
  );
}
