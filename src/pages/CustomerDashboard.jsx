import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Hammer, ClipboardList, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import PortalShell from '../components/portal/PortalShell';
import ApplyAdmission from '../components/ApplyAdmission';
import { Badge, Empty, Section, btnDanger, btnPrimary, useToast } from '../components/ui';

// Plain-language steps a client sees for their job.
const STEPS = ['Request sent', 'Price agreed', 'Paid', 'Work under way', 'Checked and finished'];
function progressOf(r) {
  const c = r.contract_status;
  if (r.status === 'cancelled' || c === 'cancelled') return { step: -1, label: 'Cancelled', tone: 'slate' };
  if (c === 'completed') return { step: 4, label: 'Finished', tone: 'green' };
  if (c === 'in_progress' || c === 'inspection_pending') return { step: 3, label: c === 'inspection_pending' ? 'Being checked' : 'Work under way', tone: 'blue' };
  if (c === 'paid' || c === 'assigned') return { step: 2, label: c === 'assigned' ? 'Artisans assigned' : 'Paid', tone: 'blue' };
  if (c === 'awaiting_payment') return { step: 1, label: 'Waiting for payment', tone: 'amber' };
  if (r.quote_status === 'sent') return { step: 0, label: 'Price ready for you', tone: 'amber' };
  return { step: 0, label: 'We will call you soon', tone: 'amber' };
}

function Requests() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const load = useCallback(() => api.services.getMyRequests().then((r) => setRows(r.requests || [])).catch((e) => { toast.error(e.message); setRows([]); }), [toast]);
  useEffect(() => { load(); }, [load]);
  const act = (fn, ok) => fn().then(() => { toast.success(ok); load(); }).catch((e) => toast.error(e.message));
  if (!rows) return <Empty>Loading…</Empty>;
  return (
    <Section title="My artisan requests" hint="Follow each job here. We also call you at each step."
      action={<Link to="/hire" className={btnPrimary}><Plus className="h-4 w-4" /> New request</Link>}>
      {rows.length === 0 ? <Empty title="No requests yet">Need a welder, electrician, carpenter or tailor? Send a request and we will call you.</Empty> : (
        <ul className="space-y-4">{rows.map((r) => {
          const p = progressOf(r);
          return (
            <li key={r.id} className="rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold text-lg">{r.service_name}</p><p className="text-sm text-slate-500">TTI-{r.id} · {r.location || 'No location'}</p></div><Badge tone={p.tone}>{p.label}</Badge></div>
              {p.step >= 0 && (
                <ol className="grid grid-cols-5 gap-1" aria-label="Progress">
                  {STEPS.map((s, i) => <li key={s} className="space-y-1"><div className={`h-1.5 rounded-full ${i <= p.step ? 'bg-primary-600' : 'bg-slate-200'}`} /><span className={`block text-xs leading-tight ${i <= p.step ? 'text-slate-800 font-semibold' : 'text-slate-400'}`}>{s}</span></li>)}
                </ol>
              )}
              {r.quote_status === 'sent' && !r.contract_status && (
                <div className="rounded-xl bg-amber-50 p-4 space-y-3">
                  <p className="font-semibold">The school quoted GH₵ {Number(r.quote_amount).toLocaleString()} for this job.</p>
                  <div className="flex flex-wrap gap-2"><button className={btnPrimary} onClick={() => act(() => api.services.decideQuote(r.quote_id, 'approve'), 'Thank you. We will arrange payment.')}>Accept this price</button><button className={btnDanger} onClick={() => act(() => api.services.decideQuote(r.quote_id, 'reject'), 'We will call you to talk about the price.')}>Not for me</button></div>
                </div>
              )}
              {r.contract_status === 'awaiting_payment' && <p className="rounded-xl bg-amber-50 p-4 text-[15px]">Price agreed: <b>GH₵ {Number(r.quote_amount).toLocaleString()}</b>. The school office will tell you how to pay. Artisans are sent once payment is received.</p>}
              {!r.contract_status && r.status !== 'cancelled' && <button className="text-sm font-semibold text-red-600 underline" onClick={() => window.confirm('Cancel this request?') && act(() => api.services.cancel(r.id), 'Request cancelled')}>Cancel this request</button>}
            </li>);
        })}</ul>
      )}
    </Section>
  );
}

export default function CustomerDashboard() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('requests');
  useEffect(() => { if (!isAuthenticated) navigate('/login'); }, [isAuthenticated, navigate]);
  if (!user) return null;
  const groups = [{ items: [
    { id: 'requests', label: 'My requests', icon: Hammer, hint: 'Artisans you have asked the school for, and where each job is.' },
    { id: 'apply', label: 'Apply to the school', icon: ClipboardList, hint: 'Want to learn a trade? Apply for a programme here.' },
  ] }];
  return (
    <PortalShell groups={groups} active={tab} onSelect={setTab}>
      {tab === 'requests' ? <Requests /> : <ApplyAdmission />}
    </PortalShell>
  );
}
