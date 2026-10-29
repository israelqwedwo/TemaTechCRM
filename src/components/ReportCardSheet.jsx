import { X, Printer } from 'lucide-react';
import useSiteSettings from '../hooks/useSiteSettings';

/** The formal, printable report card. "Save as PDF" in the print window gives a PDF file. */
export default function ReportCardSheet({ card, studentName, onClose }) {
  const s = useSiteSettings();
  const school = s.site_name || 'Tema Technical Institute';
  const rows = card.courses || [];
  const scored = rows.filter((c) => c.percentage != null);
  const avg = scored.length ? Math.round((scored.reduce((t, c) => t + Number(c.percentage), 0) / scored.length) * 10) / 10 : null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 overflow-y-auto p-3 sm:p-8 print:static print:bg-white print:p-0 print:overflow-visible" role="dialog" aria-label="Report card">
      <div className="max-w-3xl mx-auto print:max-w-none">
        <div className="flex justify-between items-center mb-3 print:hidden">
          <button onClick={() => window.print()} className="btn btn-primary"><Printer className="h-4 w-4" /> Download / Print PDF</button>
          <button onClick={onClose} className="btn btn-ghost" aria-label="Close"><X className="h-4 w-4" /> Close</button>
        </div>
        <article className="print-sheet bg-white text-slate-900 rounded-xl shadow-2xl p-8 sm:p-12 space-y-6 print:shadow-none print:rounded-none">
          <header className="text-center space-y-2 border-b-2 border-primary-700 pb-5">
            <img src={s.logo_url || '/brand/logo.png'} alt="" className="h-20 w-20 mx-auto object-contain" />
            <h1 className="text-2xl font-extrabold tracking-tight">{school}</h1>
            {s.contact_address && <p className="text-xs text-slate-500">{s.contact_address}</p>}
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-primary-700 pt-2">Student Report Card</p>
          </header>
          <section className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <p><span className="text-slate-500">Student:</span> <b>{studentName || '—'}</b></p>
            <p><span className="text-slate-500">Student number:</span> <b>{card.student_number}</b></p>
            <p><span className="text-slate-500">Programme:</span> <b>{card.program_name}</b></p>
            <p><span className="text-slate-500">Semester:</span> <b>{card.period_name}</b></p>
          </section>
          <table className="w-full text-sm border-collapse">
            <thead><tr className="bg-slate-100 text-left text-xs uppercase tracking-wider"><th className="p-2 border border-slate-300">Course</th><th className="p-2 border border-slate-300">Assessments</th><th className="p-2 border border-slate-300 text-right">Mark</th><th className="p-2 border border-slate-300 text-center">Grade</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.course_id} className="align-top">
                <td className="p-2 border border-slate-300 font-semibold">{c.code}<br /><span className="font-normal">{c.name}</span></td>
                <td className="p-2 border border-slate-300 text-xs text-slate-600">{c.assessments.map((a) => `${a.name}: ${a.absent ? 'absent' : `${a.score}/${a.max_score}`}`).join(' · ')}</td>
                <td className="p-2 border border-slate-300 text-right font-bold">{c.percentage != null ? `${c.percentage}%` : '—'}</td>
                <td className="p-2 border border-slate-300 text-center font-bold">{c.overall_grade || '—'}</td>
              </tr>))}</tbody>
            {avg !== null && <tfoot><tr><td colSpan={2} className="p-2 border border-slate-300 text-right font-bold">Overall average</td><td className="p-2 border border-slate-300 text-right font-extrabold">{avg}%</td><td className="border border-slate-300" /></tr></tfoot>}
          </table>
          <footer className="grid grid-cols-2 gap-10 pt-14 text-xs text-slate-600">
            <div className="border-t border-slate-500 pt-1">Class teacher</div>
            <div className="border-t border-slate-500 pt-1">Principal / Registrar</div>
            <p className="col-span-2 text-center text-[11px] text-slate-400">Issued by the {school} portal on {new Date().toLocaleDateString()}. Only results published by the registry appear on this report.</p>
          </footer>
        </article>
      </div>
    </div>
  );
}
