import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Empty, card, th, useToast } from '../ui';

export default function AuditTab() {
  const toast = useToast();
  const [logs, setLogs] = useState(null);
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    Promise.all([api.audit.list('?limit=200'), api.audit.securityEvents(30).catch(() => ({}))])
      .then(([a, s]) => { setLogs(a.logs || []); setEvents(s.events || []); })
      .catch((e) => { toast.error(e.message); setLogs([]); });
  }, [toast]);

  if (!logs) return <Empty>Loading…</Empty>;
  const shown = logs.filter((l) => !filter || `${l.action} ${l.actor_name} ${l.entity_type}`.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className="space-y-6">
      <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Audit log</h2><p className="text-xs text-slate-500">Who did what, and when. Role changes, approvals, publishing, grades and deletions are all recorded.</p></div>
      <div className={card}>
        <input className="w-full sm:w-72 mb-3 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm" placeholder="Filter (e.g. published, account, grade)" value={filter} onChange={(e) => setFilter(e.target.value)} />
        {shown.length === 0 ? <Empty>No entries.</Empty> : (
          <div className="overflow-x-auto max-h-[28rem] overflow-y-auto"><table className="w-full text-xs text-left">
            <thead><tr className="border-b border-slate-200 dark:border-slate-800"><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>Item</th></tr></thead>
            <tbody>{shown.map((l) => (
              <tr key={l.id} className="border-b border-slate-100 dark:border-slate-800/60">
                <td className="py-2 text-slate-500 whitespace-nowrap">{l.created_at}</td>
                <td className="py-2 font-semibold">{l.actor_name || 'System'}</td>
                <td className="py-2 font-mono text-[11px]">{l.action}</td>
                <td className="py-2 text-slate-500">{l.entity_type}{l.entity_id ? ` #${l.entity_id}` : ''}</td>
              </tr>))}</tbody></table></div>)}
      </div>
      {events.length > 0 && (
        <div className={card}><h3 className="font-bold text-sm mb-2">Recent sign-in & security events</h3>
          <ul className="text-xs space-y-1 max-h-48 overflow-y-auto">{events.map((e) => <li key={e.id} className="flex gap-3"><span className="text-slate-500 whitespace-nowrap">{e.created_at}</span><span className="font-mono">{e.event_type}</span><span className="text-slate-500">{e.account_email || ''}</span></li>)}</ul></div>
      )}
    </div>
  );
}
