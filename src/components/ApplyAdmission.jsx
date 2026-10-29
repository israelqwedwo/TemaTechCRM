import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Badge, Empty, Field, btnPrimary, card, input, statusTone, useToast } from './ui';

// Real admission application: choose a published programme, add supporting document details, track the decision.
export default function ApplyAdmission() {
  const toast = useToast();
  const [programs, setPrograms] = useState([]);
  const [mine, setMine] = useState(undefined);
  const [form, setForm] = useState({ program_id: '', document: '' });
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([api.academic.getPrograms(), api.admissions.getMy()])
    .then(([p, m]) => { setPrograms((p.programs || []).filter((x) => !x.status || x.status === 'active')); setMine(m.application || null); })
    .catch((e) => { toast.error(e.message); setMine(null); });
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.admissions.create({ program_id: Number(form.program_id), document: form.document }); toast.success('Application submitted'); await load(); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  if (mine === undefined) return <Empty>Loading…</Empty>;
  return (
    <div className={`${card} space-y-4`}>
      <h3 className="text-base font-extrabold">Admission application</h3>
      {mine && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm space-y-1">
          <p><b>{mine.course}</b> <Badge tone={statusTone(mine.status)}>{mine.status}</Badge></p>
          <p className="text-xs text-slate-500">Submitted {mine.date}.</p>
          {mine.status === 'Interview Scheduled' && <p className="text-xs">TTI will contact you about your interview.</p>}
          {mine.status === 'Approved' && <p className="text-xs text-emerald-600">Congratulations — you have been admitted. Sign out and back in to see your student portal.</p>}
          {mine.status === 'Rejected' && mine.decision_note && <p className="text-xs text-red-600">Reason: {mine.decision_note}</p>}
        </div>
      )}
      {!mine && (programs.length === 0 ? <Empty>TTI has not published any programmes for application yet.</Empty> : (
        <form onSubmit={submit} className="space-y-3">
          <Field label="Programme"><select required className={input} value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}><option value="">Choose a programme…</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Supporting document" hint="Name or link of your certificate / transcript. The registrar will confirm it with you."><input required className={input} maxLength={500} value={form.document} onChange={(e) => setForm({ ...form, document: e.target.value })} /></Field>
          <button className={btnPrimary} disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
        </form>
      ))}
    </div>
  );
}
