import { useEffect, useState } from 'react';
import { CalendarDays, Megaphone, CalendarCheck } from 'lucide-react';
import { api } from '../services/api';

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const box = 'bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm';
const wd = () => (new Date().getDay() || 7);

/** Timetable, notices and (for students/parents) attendance on a dashboard home. ward = account id of the child for parents. */
export default function CampusFeed({ ward = null, showAttendance = true, role = 'student' }) {
  const [tt, setTt] = useState(null);
  const [notices, setNotices] = useState(null);
  const [att, setAtt] = useState(null);
  useEffect(() => {
    api.campus.myTimetable(ward).then((r) => setTt(r.slots)).catch(() => setTt([]));
    api.campus.announcements().then((r) => setNotices(r.announcements.slice(0, 4))).catch(() => setNotices([]));
    if (showAttendance && role !== 'teacher') (ward ? api.campus.wardAttendance(ward) : api.campus.myAttendance()).then(setAtt).catch(() => setAtt(null));
  }, [ward, showAttendance, role]);

  const today = (tt || []).filter((s) => s.weekday === wd());
  const byDay = (tt || []).reduce((m, s) => { (m[s.weekday] ||= []).push(s); return m; }, {});
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <section className={box}>
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-primary-700" /> {role === 'teacher' ? 'My teaching week' : 'My timetable'}</h3>
        {tt === null ? <p className="text-sm text-slate-400 mt-3">Loading…</p> : tt.length === 0 ? <p className="text-sm text-slate-400 mt-3">No lessons have been scheduled yet.</p> : (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-3">Today · {DAYS[wd()]}</p>
            {today.length === 0 ? <p className="text-sm text-slate-500 mt-1">No lessons today. Enjoy the break!</p> : today.map((s) => (
              <div key={s.id} className="mt-2 rounded-xl bg-primary-50 px-3 py-2 flex justify-between gap-3 text-sm"><span className="font-bold text-primary-900">{s.course_name}</span><span className="text-primary-800 whitespace-nowrap">{s.start_time}–{s.end_time}{s.room ? ` · ${s.room}` : ''}</span></div>
            ))}
            <details className="mt-3"><summary className="text-xs font-bold text-primary-700 cursor-pointer">See the whole week</summary>
              <div className="mt-2 space-y-2">{Object.keys(byDay).map((d) => <div key={d}><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{DAYS[d]}</p>{byDay[d].map((s) => <p key={s.id} className="text-sm text-slate-600">{s.start_time}–{s.end_time} · {s.course_name}{s.room ? ` · ${s.room}` : ''}</p>)}</div>)}</div>
            </details>
          </>
        )}
      </section>
      <section className={box}>
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary-700" /> Notices</h3>
        {notices === null ? <p className="text-sm text-slate-400 mt-3">Loading…</p> : notices.length === 0 ? <p className="text-sm text-slate-400 mt-3">No notices right now.</p> : notices.map((n) => (
          <div key={n.id} className="mt-3 border-l-4 border-primary-300 pl-3"><p className="font-bold text-sm text-slate-900">{n.title}</p><p className="text-xs text-slate-500 whitespace-pre-line">{n.body}</p><p className="text-[10px] text-slate-400 mt-1">{n.course_name ? `${n.course_name} · ` : 'Whole school · '}{n.author}</p></div>
        ))}
      </section>
      {att && att.courses.length > 0 && (
        <section className={`${box} lg:col-span-2`}>
          <h3 className="font-extrabold text-slate-900 flex items-center gap-2"><CalendarCheck className="h-5 w-5 text-primary-700" /> Attendance{att.ward ? ` — ${att.ward.name}` : ''}</h3>
          <div className="mt-3 grid sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-4"><p className={`text-3xl font-extrabold ${att.overall_pct >= 85 ? 'text-emerald-600' : att.overall_pct >= 70 ? 'text-amber-600' : 'text-red-600'}`}>{att.overall_pct}%</p><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall</p></div>
            <div className="sm:col-span-2 space-y-2">{att.courses.map((c) => (
              <div key={c.course_code} className="text-sm"><div className="flex justify-between"><span className="font-semibold text-slate-700">{c.course_name}</span><span className="font-bold">{c.pct}%</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${c.pct >= 85 ? 'bg-emerald-500' : c.pct >= 70 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${c.pct}%` }} /></div></div>
            ))}</div>
          </div>
          {att.recent.length > 0 && <p className="text-xs text-slate-500 mt-3">Recent: {att.recent.slice(0, 4).map((r) => `${r.status} in ${r.course_name} (${r.date})`).join(' · ')}</p>}
        </section>
      )}
    </div>
  );
}

/** Parent home: pick a child (if more than one), then show that child's timetable, notices and attendance. */
export function ParentHome() {
  const [wards, setWards] = useState(null);
  const [ward, setWard] = useState('');
  useEffect(() => { api.users.getMyWards().then(({ wards: w }) => { setWards(w || []); if (w?.length) setWard(String(w[0].account_id)); }).catch(() => setWards([])); }, []);
  if (wards === null) return <p className="text-sm text-slate-400">Loading…</p>;
  if (!wards.length) return <div className={box}><p className="text-sm text-slate-500">No student is linked to your account yet. Ask the TTI registry to link your child’s record to your account.</p></div>;
  return (
    <div className="space-y-4">
      {wards.length > 1 && <select className="field max-w-xs" value={ward} onChange={(e) => setWard(e.target.value)}>{wards.map((w) => <option key={w.account_id} value={w.account_id}>{w.name}</option>)}</select>}
      <CampusFeed key={ward} ward={ward} role="parent" />
    </div>
  );
}
