import { useEffect, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { api } from '../../services/api';
import { Chips, Empty, Section, input, useToast } from '../ui';

const STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const LABEL = { New: 'New', Contacted: 'Called or emailed', Qualified: 'Interested', Converted: 'Done', Lost: 'No response' };

export function Enquiries() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState('all');
  useEffect(() => { api.crm.getLeads().then((r) => setRows(r.leads || [])).catch((e) => { toast.error(e.message); setRows([]); }); }, [toast]);
  if (!rows) return <Empty>Loading…</Empty>;
  const shown = rows.filter((r) => f === 'all' || r.status === f);
  return (
    <div className="space-y-5">
      <Chips value={f} onChange={setF} label="Filter" options={[['all', 'All', rows.length], ...STATUSES.map((s) => [s, LABEL[s], rows.filter((r) => r.status === s).length])]} />
      <Section title="Messages from the website" hint="People who used the contact form. Call or email them, then change the status so everyone knows.">
        {shown.length === 0 ? <Empty title="Nothing here">No messages in this list.</Empty> : (
          <ul className="divide-y divide-slate-100">{shown.map((l) => (
            <li key={l.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 space-y-1"><p className="font-semibold">{l.name}</p><p className="text-sm text-slate-600">{l.source}</p>
                <p className="flex flex-wrap gap-4 text-sm font-semibold text-primary-700">{l.email && <a className="inline-flex items-center gap-1.5" href={`mailto:${l.email}`}><Mail className="h-4 w-4" />{l.email}</a>}{l.phone && l.phone !== 'n/a' && <a className="inline-flex items-center gap-1.5" href={`tel:${l.phone}`}><Phone className="h-4 w-4" />{l.phone}</a>}</p></div>
              <select aria-label={`Status for ${l.name}`} className={`${input} md:!w-52`} value={l.status} onChange={async (e) => { try { await api.crm.updateLeadStatus(l.id, e.target.value); setRows((p) => p.map((x) => x.id === l.id ? { ...x, status: e.target.value } : x)); } catch (er) { toast.error(er.message); } }}>
                {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
              </select>
            </li>))}
          </ul>)}
      </Section>
    </div>
  );
}

export function HelpRequests() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState('Open');
  useEffect(() => { api.tickets.getAll().then((r) => setRows(r.tickets || [])).catch((e) => { toast.error(e.message); setRows([]); }); }, [toast]);
  if (!rows) return <Empty>Loading…</Empty>;
  const shown = rows.filter((r) => f === 'all' || r.status === f);
  return (
    <div className="space-y-5">
      <Chips value={f} onChange={setF} label="Filter" options={[['Open', 'Open', rows.filter((r) => r.status === 'Open').length], ['Resolved', 'Solved', rows.filter((r) => r.status === 'Resolved').length], ['all', 'All', rows.length]]} />
      <Section title="Help requests" hint="Questions and problems from people using the website. Reply, then mark it solved.">
        {shown.length === 0 ? <Empty title="All clear">No help requests in this list.</Empty> : (
          <ul className="divide-y divide-slate-100">{shown.map((t) => (
            <li key={t.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0"><p className="font-semibold">{t.name} <span className="font-normal text-slate-500">· {t.date}</span></p><p className="text-[15px] text-slate-700">{t.issue}</p></div>
              <button className={`inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold ${t.status === 'Open' ? 'bg-primary-700 text-white' : 'border border-slate-300 text-slate-700'}`}
                onClick={async () => { const next = t.status === 'Open' ? 'Resolved' : 'Open'; try { await api.tickets.updateStatus(t.id, next); setRows((p) => p.map((x) => x.id === t.id ? { ...x, status: next } : x)); } catch (e) { toast.error(e.message); } }}>
                {t.status === 'Open' ? 'Mark as solved' : 'Reopen'}
              </button>
            </li>))}
          </ul>)}
      </Section>
    </div>
  );
}
