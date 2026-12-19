import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Empty, Field, Section, btnDanger, btnGhost, btnPrimary, input, useToast } from '../ui';

const LEVELS = ['Advanced / Technician', 'Intermediate', 'Short course'];

export default function Programmes() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.academic.getPrograms().then((r) => setList(r.programs || [])).catch((e) => { toast.error(e.message); setList([]); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const body = { code: form.code, name: form.name, category: form.category, credential: form.credential, duration_years: Number(form.duration_years) };
      if (form.id) await api.academic.updateProgram(form.id, body); else await api.academic.createProgram(body);
      toast.success('Saved. The Programmes page is updated.'); setForm(null); load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  if (!list) return <Empty>Loading…</Empty>;
  if (form) return (
    <Section title={form.id ? 'Edit programme' : 'Add a programme'} hint="This is what visitors see on the public Programmes page and in the admissions form.">
      <form onSubmit={save} className="max-w-2xl space-y-4">
        <Field label="Programme name"><input required className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Level"><select className={input} value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Choose a level</option>{[...new Set([...LEVELS, form.category].filter(Boolean))].map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Short code" hint="Letters and numbers, e.g. TTI-WELD"><input required className={input} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
          <Field label="Qualification awarded" hint="Leave as it is until confirmed"><input className={input} value={form.credential || ''} onChange={(e) => setForm({ ...form, credential: e.target.value })} /></Field>
          <Field label="Length in years"><input required type="number" min="1" max="8" className={input} value={form.duration_years} onChange={(e) => setForm({ ...form, duration_years: e.target.value })} /></Field>
        </div>
        <div className="flex gap-3"><button disabled={busy} className={btnPrimary}>Save programme</button><button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button></div>
      </form>
    </Section>
  );

  return (
    <Section title="Programmes on the website" hint="Edit the list visitors see. Hiding a programme removes it from the website but keeps its records."
      action={<button className={btnPrimary} onClick={() => setForm({ code: '', name: '', category: LEVELS[1], credential: '', duration_years: 3 })}><Plus className="h-4 w-4" /> Add a programme</button>}>
      {list.length === 0 ? <Empty title="No programmes yet">Add your first programme.</Empty> : (
        <ul className="divide-y divide-slate-100">{list.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0"><p className="font-semibold text-slate-900">{p.name}</p><p className="text-sm text-slate-500">{p.category || 'No level'} · {p.code} {p.credential ? `· ${p.credential}` : ''}</p></div>
            <div className="flex gap-2">
              <Badge tone="green">Showing</Badge>
              <button className={`${btnGhost} !min-h-9`} onClick={() => setForm({ ...p })}>Edit</button>
              <button className={`${btnDanger} !min-h-9`} onClick={() => window.confirm(`Hide “${p.name}” from the website?`) && api.academic.updateProgram(p.id, { status: 'archived' }).then(() => { toast.success('Hidden from the website'); load(); }).catch((e) => toast.error(e.message))}>Hide</button>
            </div>
          </li>))}
        </ul>)}
    </Section>
  );
}
