import { useCallback, useEffect, useMemo, useState } from 'react';
import { Phone, MapPin, CalendarDays, ChevronDown, Mail } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Chips, Empty, Field, Section, btnDanger, btnGhost, btnPrimary, input, useToast } from '../ui';

// One job moves through these stages. Each stage has exactly one next step, shown as the main button.
function stageOf(r) {
  if (r.status === 'cancelled' || r.contract_status === 'cancelled') return 'cancelled';
  const c = r.contract_status;
  if (c === 'completed') return 'done';
  if (c === 'in_progress' || c === 'inspection_pending') return 'working';
  if (c === 'paid' || c === 'assigned') return 'booked';
  if (c === 'awaiting_payment') return 'agreed';
  if (r.quote_status === 'approved') return 'agreed';
  if (r.quote_status === 'sent') return 'quoted';
  return 'new';
}
const STAGES = [['new', 'New'], ['quoted', 'Quoted'], ['agreed', 'Agreed'], ['booked', 'Booked'], ['working', 'In progress'], ['done', 'Done'], ['cancelled', 'Cancelled']];
const TONE = { new: 'amber', quoted: 'blue', agreed: 'amber', booked: 'blue', working: 'blue', done: 'green', cancelled: 'slate' };
const NEEDS_ME = (r) => { const s = stageOf(r); return s === 'new' || r.contract_status === 'paid' || r.contract_status === 'inspection_pending' || (s === 'agreed' && !r.contract_id) || r.contract_status === 'awaiting_payment'; };
const cedis = (n) => `GH₵ ${Number(n).toLocaleString()}`;
const day = (s) => (s ? new Date(`${String(s).replace(' ', 'T')}${String(s).includes('Z') ? '' : 'Z'}`).toLocaleDateString([], { day: 'numeric', month: 'short' }) : '');

export function nextStepText(r) {
  const c = r.contract_status;
  if (stageOf(r) === 'cancelled') return 'Cancelled';
  if (c === 'completed') return 'Finished and inspected';
  if (c === 'inspection_pending') return 'Inspect the finished work';
  if (c === 'in_progress') return 'Work is under way';
  if (c === 'assigned') return 'Artisans are on their way. Mark when work starts';
  if (c === 'paid') return 'Choose the artisans for this job';
  if (c === 'awaiting_payment') return 'Waiting for the client to pay';
  if (r.quote_status === 'approved') return 'Create the job from the accepted quote';
  if (r.quote_status === 'sent') return 'Waiting for the client to accept the price';
  return 'Call the client and send a quote';
}

function Action({ r, reload }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [team, setTeam] = useState('');
  const [sup, setSup] = useState('');
  const [picked, setPicked] = useState([]);
  const [people, setPeople] = useState(null);
  const [filter, setFilter] = useState('');
  const c = r.contract_status;

  useEffect(() => { if (c === 'paid' && !people) api.services.artisans().then(setPeople).catch((e) => toast.error(e.message)); }, [c, people, toast]);

  const run = async (fn, ok) => { setBusy(true); try { await fn(); toast.success(ok); setNote(''); await reload(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  const stage = stageOf(r);
  if (stage === 'done' || stage === 'cancelled') return r.last_update ? <p className="text-sm text-slate-600">Last note: {r.last_update}</p> : null;

  if (stage === 'new') return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => api.services.createQuote(r.id, { amount: Number(amount), notes: note || undefined }), 'Quote saved'); }}>
      {r.quote_status === 'rejected' && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-2">The client turned down the last price ({cedis(r.quote_amount)}). Agree a new one with them.</p>}
      <p className="text-sm text-slate-600">1. Call the client and agree the job and price. 2. Record the price here.</p>
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <Field label="Price in cedis"><input required type="number" min="1" step="1" className={input} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="What the price includes" hint="Optional"><input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Materials, transport, 2 artisans for 2 days" /></Field>
      </div>
      <button disabled={busy} className={btnPrimary}>Save quote</button>
    </form>
  );

  if (stage === 'quoted') return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">Quote sent: <b>{cedis(r.quote_amount)}</b>{r.quote_notes ? ` · ${r.quote_notes}` : ''}</p>
      <p className="text-sm text-slate-600">When the client tells you their answer by phone or WhatsApp, record it here.</p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className={btnPrimary} onClick={() => run(() => api.services.decideQuote(r.quote_id, 'approve', true), 'Marked as accepted')}>Client said yes</button>
        <button disabled={busy} className={btnGhost} onClick={() => window.confirm('Record that the client turned down this price?') && run(() => api.services.decideQuote(r.quote_id, 'reject', true), 'Marked as declined')}>Client said no</button>
      </div>
    </div>
  );

  if (stage === 'agreed' && !r.contract_id) return (
    <div className="space-y-3"><p className="text-sm text-slate-700">The client accepted {cedis(r.quote_amount)}.</p>
      <button disabled={busy} className={btnPrimary} onClick={() => run(() => api.services.createContract(r.quote_id), 'Job created')}>Create the job</button></div>
  );

  if (c === 'awaiting_payment') return (
    <div className="space-y-3"><p className="text-sm text-slate-700">Agreed price: <b>{cedis(r.quote_amount)}</b>. Artisans are only sent once payment is received.</p>
      <button disabled={busy} className={btnPrimary} onClick={() => window.confirm(`Confirm that ${cedis(r.quote_amount)} has been received?`) && run(() => api.services.confirmPayment(r.contract_id), 'Payment recorded')}>Payment received</button></div>
  );

  if (c === 'paid') {
    const list = (people?.artisans || []).filter((a) => `${a.name} ${a.trade || ''}`.toLowerCase().includes(filter.toLowerCase()));
    return (
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => api.services.assign(r.contract_id, { team_name: team, instructor_account_id: sup ? Number(sup) : null, student_profile_ids: picked }), 'Artisans assigned'); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name this team"><input required className={input} value={team} onChange={(e) => setTeam(e.target.value)} placeholder="e.g. Welding team A" /></Field>
          <Field label="Supervisor" hint="Optional"><select className={input} value={sup} onChange={(e) => setSup(e.target.value)}><option value="">No supervisor yet</option>{(people?.supervisors || []).map((s) => <option key={s.account_id} value={s.account_id}>{s.name}</option>)}</select></Field>
        </div>
        <Field label={`Artisans (${picked.length} chosen)`}>
          <input className={`${input} mb-2`} placeholder="Search by name or trade" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="max-h-48 overflow-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
            {!people ? <p className="p-3 text-sm text-slate-500">Loading…</p> : list.length === 0 ? <p className="p-3 text-sm text-slate-500">No one found.</p> : list.map((a) => (
              <label key={a.student_profile_id} className="flex items-center gap-3 p-3 text-sm cursor-pointer hover:bg-slate-50">
                <input type="checkbox" className="h-5 w-5" checked={picked.includes(a.student_profile_id)} onChange={(e) => setPicked((p) => e.target.checked ? [...p, a.student_profile_id] : p.filter((x) => x !== a.student_profile_id))} />
                <span className="font-semibold">{a.name}</span><span className="text-slate-500">{a.trade || 'No trade listed'}</span>
              </label>))}
          </div>
        </Field>
        <button disabled={busy} className={btnPrimary}>Send these artisans</button>
      </form>
    );
  }

  if (c === 'assigned') return (
    <div className="space-y-3"><p className="text-sm text-slate-700">Team: <b>{r.assigned_team}</b></p>
      <button disabled={busy} className={btnPrimary} onClick={() => run(() => api.services.addUpdate(r.contract_id, { status: 'in_progress', note: 'Work has started', progress_percent: 5 }), 'Marked as started')}>Work has started</button></div>
  );

  if (c === 'in_progress') return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">Team: <b>{r.assigned_team}</b>{r.progress != null ? ` · ${r.progress}% done` : ''}{r.last_update ? ` · “${r.last_update}”` : ''}</p>
      {r.inspection_outcome === 'failed' && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-2">The last inspection found problems. Fix them and send it for inspection again.</p>}
      <Field label="Progress note"><input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Frame is cut and welded. Painting tomorrow." /></Field>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy || !note.trim()} className={btnGhost} onClick={() => run(() => api.services.addUpdate(r.contract_id, { status: 'in_progress', note, progress_percent: Math.min(95, (r.progress || 5) + 20) }), 'Note saved')}>Save note</button>
        <button disabled={busy} className={btnPrimary} onClick={() => run(() => api.services.addUpdate(r.contract_id, { status: 'inspection_pending', note: note.trim() || 'Work finished', progress_percent: 100 }), 'Sent for inspection')}>Finished. Ready to inspect</button>
      </div>
    </div>
  );

  if (c === 'inspection_pending') return (
    <div className="space-y-3">
      <Field label="Inspection notes" hint="Optional"><input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you checked, or what must be fixed" /></Field>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className={btnPrimary} onClick={() => run(() => api.services.inspect(r.contract_id, { outcome: 'passed', notes: note }), 'Job completed')}>Work is good. Close the job</button>
        <button disabled={busy} className={btnDanger} onClick={() => run(() => api.services.inspect(r.contract_id, { outcome: 'failed', notes: note }), 'Sent back for fixes')}>Needs more work</button>
      </div>
    </div>
  );
  return null;
}

function Job({ r, reload, open, toggle }) {
  const toast = useToast();
  const stage = stageOf(r);
  const [note, setNote] = useState(r.staff_note || '');
  return (
    <li className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-start gap-3 p-4 sm:p-5 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">{r.service_name}</span>
            <Badge tone={TONE[stage]}>{STAGES.find((s) => s[0] === stage)[1]}</Badge>
            {NEEDS_ME(r) && stage !== 'agreed' && stage !== 'cancelled' && <span className="text-xs font-semibold text-accent-600">Needs you</span>}
          </div>
          <p className="mt-1 text-[15px] text-slate-700">{r.contact_name || 'Client'} <span className="text-slate-400">·</span> {r.location || 'Location not given'}</p>
          <p className="mt-0.5 text-sm text-slate-500">{nextStepText(r)} · TTI-{r.id} · {day(r.created_at)}</p>
        </div>
        <ChevronDown className={`mt-1 h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-slate-100 p-4 sm:p-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 text-sm">
              <p className="text-slate-800 whitespace-pre-wrap">{r.description}</p>
              <p className="flex items-center gap-2 text-slate-600"><MapPin className="h-4 w-4" /> {r.location || 'No location'}</p>
              {r.requested_date && <p className="flex items-center gap-2 text-slate-600"><CalendarDays className="h-4 w-4" /> Wanted by {r.requested_date}</p>}
            </div>
            <div className="space-y-2 text-sm">
              {r.contact_phone ? <a className="flex items-center gap-2 font-semibold text-primary-700" href={`tel:${r.contact_phone}`}><Phone className="h-4 w-4" /> {r.contact_phone}</a> : <p className="text-slate-500">No phone number on file{r.customer_account_id ? ' (client has an account)' : ''}</p>}
              {r.contact_email && <a className="flex items-center gap-2 text-slate-600 break-all" href={`mailto:${r.contact_email}`}><Mail className="h-4 w-4" /> {r.contact_email}</a>}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4"><Action r={r} reload={reload} /></div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1"><Field label="Private note for staff"><input className={input} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="Only staff see this" /></Field></div>
            <button className={btnGhost} onClick={() => api.services.setNote(r.id, note).then(() => toast.success('Note saved')).catch((e) => toast.error(e.message))}>Save note</button>
            {['new', 'quoted', 'agreed'].includes(stage) && <button className={btnDanger} onClick={() => window.confirm('Cancel this request? The client will not be charged.') && api.services.cancel(r.id).then(() => { toast.success('Request cancelled'); reload(); }).catch((e) => toast.error(e.message))}>Cancel request</button>}
          </div>
        </div>
      )}
    </li>
  );
}

export default function ArtisanRequests() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [stage, setStage] = useState('active');
  const [openId, setOpenId] = useState(null);
  const load = useCallback(() => api.services.getRequests().then((r) => setRows(r.requests || [])).catch((e) => { toast.error(e.message); setRows([]); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => Object.fromEntries(STAGES.map(([k]) => [k, (rows || []).filter((r) => stageOf(r) === k).length])), [rows]);
  if (!rows) return <Empty>Loading…</Empty>;
  const active = rows.filter((r) => !['done', 'cancelled'].includes(stageOf(r)));
  const shown = stage === 'active' ? active : rows.filter((r) => stageOf(r) === stage);

  return (
    <div className="space-y-5">
      <Chips value={stage} onChange={setStage} label="Job stage" options={[['active', 'All open jobs', active.length], ...STAGES.map(([k, l]) => [k, l, counts[k]])]} />
      <Section>
        {shown.length === 0 ? <Empty title="Nothing here">{rows.length ? 'No jobs at this stage.' : 'New requests from the Hire an artisan page will appear here. You will also get a notification.'}</Empty> : (
          <ul className="space-y-3">{shown.map((r) => <Job key={r.id} r={r} reload={load} open={openId === r.id} toggle={() => setOpenId(openId === r.id ? null : r.id)} />)}</ul>
        )}
      </Section>
    </div>
  );
}
