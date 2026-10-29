import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ReportCardSheet from './ReportCardSheet';
import { Badge, Empty, card, input, th, useToast } from './ui';

// Published results only. A student sees their own; a parent picks one of the wards linked to them by the registry.
export default function ReportCards({ mode = 'self' }) {
  const toast = useToast();
  const { user } = useAuth();
  const [sheet, setSheet] = useState(null);
  const [wards, setWards] = useState([]);
  const [ward, setWard] = useState('');
  const [cards, setCards] = useState(null);

  useEffect(() => {
    if (mode !== 'parent') return;
    api.users.getMyWards().then(({ wards: w }) => { setWards(w || []); if (w?.length) setWard(String(w[0].account_id)); else setCards([]); }).catch((e) => { toast.error(e.message); setCards([]); });
  }, [mode, toast]);

  useEffect(() => {
    if (mode === 'self') api.academic.getMyReportCard().then((r) => setCards(r.cards || [])).catch((e) => { toast.error(e.message); setCards([]); });
    else if (ward) { setCards(null); api.academic.getWardReportCard(ward).then((r) => setCards(r.cards || [])).catch((e) => { toast.error(e.message); setCards([]); }); }
  }, [mode, ward, toast]);

  if (mode === 'parent' && wards.length === 0 && cards) return <Empty>No student is linked to your account yet. Ask the TTI registry to link your child's record to your account.</Empty>;

  return (
    <div className="space-y-6">
      {sheet && <ReportCardSheet card={sheet} studentName={mode === 'self' ? user?.name : (wards.find((w) => String(w.account_id) === String(ward))?.name || '')} onClose={() => setSheet(null)} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Report cards</h2><p className="text-xs text-slate-500">Only results that TTI has reviewed and published are shown, one report per semester.</p></div>
        {mode === 'parent' && wards.length > 1 && <select className={`${input} w-auto`} value={ward} onChange={(e) => setWard(e.target.value)}>{wards.map((w) => <option key={w.account_id} value={w.account_id}>{w.name}</option>)}</select>}
      </div>
      {!cards ? <Empty>Loading…</Empty> : cards.length === 0 ? <Empty>No published results yet.</Empty> : cards.map((c) => (
        <section key={c.student_enrollment_id} className={`${card} space-y-4 print:shadow-none`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h3 className="font-extrabold text-base">{c.period_name}</h3><p className="text-xs text-slate-500">{c.program_name} · {c.student_number}</p></div>
            <button onClick={() => setSheet(c)} className="text-xs font-bold text-primary-700 hover:underline print:hidden">Download PDF</button>
          </div>
          {c.courses.map((course) => (
            <div key={course.course_id} className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <div className="flex items-center justify-between"><p className="font-bold text-sm">{course.code} · {course.name}</p>
                <div className="text-xs text-right">{course.overall_grade && <Badge tone="green">Grade {course.overall_grade}</Badge>} {course.percentage != null && <span className="ml-2 font-bold">{course.percentage}%</span>}</div></div>
              <div className="overflow-x-auto mt-2"><table className="w-full text-xs text-left"><thead><tr><th className={th}>Assessment</th><th className={th}>Score</th><th className={th}>Weight</th></tr></thead>
                <tbody>{course.assessments.map((a) => <tr key={a.name} className="border-t border-slate-100 dark:border-slate-800/60"><td className="py-2">{a.name}</td><td className="py-2">{a.absent ? <Badge tone="amber">Absent</Badge> : `${a.score} / ${a.max_score}`}</td><td className="py-2 text-slate-500">{a.weight}%</td></tr>)}</tbody></table></div>
              {course.weight_total !== 100 && <p className="text-[11px] text-amber-600 mt-1">Assessment weights for this course total {course.weight_total}%, so the percentage is provisional.</p>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
