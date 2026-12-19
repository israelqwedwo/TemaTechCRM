import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import { Badge, Chips, Empty, Section, btnGhost, btnPrimary, useToast } from '../ui';

const FILTERS = [['all', 'All'], ['Pending Review', 'To review'], ['Interview Scheduled', 'Interview'], ['Approved', 'Approved'], ['Rejected', 'Declined']];
const TONE = { Approved: 'green', 'Interview Scheduled': 'blue', Rejected: 'red', 'Pending Review': 'amber' };
const LABEL = { Approved: 'Approved', 'Interview Scheduled': 'Interview set', Rejected: 'Declined', 'Pending Review': 'To review' };

export default function Admissions({ onChange }) {
  const toast = useToast();
  const [apps, setApps] = useState(null);
  const [filter, setFilter] = useState('Pending Review');
  const changed = useRef(onChange);
  useEffect(() => { changed.current = onChange; });
  const load = useCallback(() => api.admissions.getAll().then((r) => { setApps(r.applications || []); changed.current?.(); }).catch((e) => { toast.error(e.message); setApps([]); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const decide = async (a, status) => {
    const text = status === 'Approved' ? `Approve ${a.name}? This records them as admitted and cannot be undone.` : status === 'Rejected' ? `Decline ${a.name}? This is final.` : `Set up an interview for ${a.name}?`;
    if (!window.confirm(text)) return;
    let note;
    if (status === 'Rejected') { note = (window.prompt('Give a short reason. The applicant can see it.') || '').trim(); if (!note) return toast.error('A reason is needed to decline an application.'); }
    try { await api.admissions.updateStatus(a.id, status, note); toast.success('Updated'); load(); } catch (e) { toast.error(e.message); }
  };
  const actions = (a) => (
    <div className="flex flex-wrap gap-2">
      {a.status === 'Pending Review' && <button className={`${btnPrimary} !min-h-9`} onClick={() => decide(a, 'Interview Scheduled')}>Schedule interview</button>}
      {a.status === 'Interview Scheduled' && <button className={`${btnPrimary} !min-h-9 !bg-emerald-600 hover:!bg-emerald-700`} onClick={() => decide(a, 'Approved')}>Approve admission</button>}
      {['Pending Review', 'Interview Scheduled'].includes(a.status) && <button className={`${btnGhost} !min-h-9`} onClick={() => decide(a, 'Rejected')}>Decline</button>}
      {['Approved', 'Rejected'].includes(a.status) && <span className="text-sm text-slate-400">Decision made</span>}
    </div>
  );
  if (!apps) return <Empty>Loading…</Empty>;
  const shown = apps.filter((a) => filter === 'all' || a.status === filter);
  return (
    <div className="space-y-5">
      <Chips value={filter} onChange={setFilter} label="Filter applications" options={FILTERS.map(([k, l]) => [k, l, k === 'all' ? apps.length : apps.filter((a) => a.status === k).length])} />
      <Section>
        {shown.length === 0 ? <Empty title="Nothing in this list">Applications from the website appear here.</Empty> : (
          <ul className="divide-y divide-slate-100">{shown.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0"><p className="font-semibold text-slate-900">{a.name}</p><p className="text-sm text-slate-600">{a.course}</p><p className="text-sm text-slate-500">Applied {a.date}{a.document ? ` · ${a.document}` : ''}</p></div>
              <div className="flex flex-wrap items-center gap-3"><Badge tone={TONE[a.status] || 'slate'}>{LABEL[a.status] || a.status}</Badge>{actions(a)}</div>
            </li>))}
          </ul>)}
      </Section>
    </div>
  );
}
