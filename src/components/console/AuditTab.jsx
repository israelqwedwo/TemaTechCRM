import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { Chips, Empty, Section, input, useToast } from '../ui';

// Plain-language names for the technical action codes, so non-technical admins can read the log.
const words = (a = '') => a.replace(/[._:]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase());
const when = (s) => { const d = new Date(String(s).includes('T') ? s : `${s}Z`); return Number.isNaN(+d) ? s : d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

export default function AuditTab() {
  const toast = useToast();
  const [logs, setLogs] = useState(null);
  const [events, setEvents] = useState([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState('actions');

  useEffect(() => {
    Promise.all([api.audit.list('?limit=200'), api.audit.securityEvents(30).catch(() => ({}))])
      .then(([a, s]) => { setLogs(a.logs || []); setEvents(s.events || []); })
      .catch((e) => { toast.error(e.message); setLogs([]); });
  }, [toast]);

  if (!logs) return <Empty>Loading…</Empty>;
  const match = (t) => !q || t.toLowerCase().includes(q.toLowerCase());
  const shown = logs.filter((l) => match(`${l.action} ${l.actor_name} ${l.entity_type}`));
  const shownEv = events.filter((e) => match(`${e.event_type} ${e.account_email || ''}`));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chips value={view} onChange={setView} label="Log type" options={[['actions', 'What people did', logs.length], ['security', 'Sign-ins and security', events.length]]} />
        <input className={`${input} sm:!w-72`} placeholder="Search by name or action" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the log" />
      </div>

      <Section title={view === 'actions' ? 'What people did' : 'Sign-ins and security'} hint={view === 'actions' ? 'Role changes, approvals, publishing, grades and deletions are recorded here and cannot be edited. Newest first.' : 'Failed and successful sign-ins, locks and other security events. Newest first.'} action={<span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 font-semibold"><ShieldCheck className="h-4 w-4" /> Read-only</span>}>
        {view === 'actions' ? (shown.length === 0 ? <Empty title="Nothing found">Try a different word, or clear the search box.</Empty> : (
          <>
            <div className="hidden md:block max-h-[32rem] overflow-auto">
              <table className="w-full text-sm"><thead className="sticky top-0 bg-white"><tr className="border-b border-slate-200"><th className="py-3 px-3 text-left text-sm font-semibold text-slate-500">When</th><th className="py-3 px-3 text-left text-sm font-semibold text-slate-500">Who</th><th className="py-3 px-3 text-left text-sm font-semibold text-slate-500">What they did</th><th className="py-3 px-3 text-left text-sm font-semibold text-slate-500">On</th></tr></thead>
                <tbody>{shown.map((l) => <tr key={l.id} className="border-b border-slate-100"><td className="py-3 px-3 text-slate-500 whitespace-nowrap">{when(l.created_at)}</td><td className="py-3 px-3 font-semibold text-slate-900">{l.actor_name || 'System'}</td><td className="py-3 px-3">{words(l.action)}</td><td className="py-3 px-3 text-slate-500">{words(l.entity_type)}{l.entity_id ? ` #${l.entity_id}` : ''}</td></tr>)}</tbody></table>
            </div>
            <ul className="md:hidden divide-y divide-slate-100">{shown.map((l) => <li key={l.id} className="py-3"><p className="font-semibold text-slate-900">{l.actor_name || 'System'} <span className="font-normal text-slate-500">· {words(l.action)}</span></p><p className="text-sm text-slate-500">{words(l.entity_type)}{l.entity_id ? ` #${l.entity_id}` : ''} · {when(l.created_at)}</p></li>)}</ul>
          </>
        )) : (shownEv.length === 0 ? <Empty title="Nothing found">No security events match.</Empty> : (
          <ul className="divide-y divide-slate-100 max-h-[32rem] overflow-auto">{shownEv.map((e) => <li key={e.id} className="py-3 flex flex-wrap gap-x-4 gap-y-1 text-sm"><span className="text-slate-500 w-36">{when(e.created_at)}</span><span className="font-semibold text-slate-900">{words(e.event_type)}</span><span className="text-slate-500 break-all">{e.account_email || ''}</span></li>)}</ul>
        ))}
      </Section>
    </div>
  );
}
