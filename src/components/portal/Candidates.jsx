import { useEffect, useMemo, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { api } from '../../services/api';
import Avatar from '../common/Avatar';
import { Badge, Chips, Empty, Section, input, useToast } from '../ui';

export default function Candidates() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [trade, setTrade] = useState('all');
  useEffect(() => { api.portfolios.getDirectory().then((r) => setList(r.portfolios || [])).catch((e) => { toast.error(e.message); setList([]); }); }, [toast]);
  const trades = useMemo(() => [...new Set((list || []).map((p) => p.trade).filter(Boolean))], [list]);
  const shown = (list || []).filter((p) => (trade === 'all' || p.trade === trade) && `${p.name} ${p.trade} ${p.bio || ''} ${(p.skills || []).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  if (!list) return <Empty>Loading…</Empty>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" className={`${input} sm:!w-80`} placeholder="Search by name, trade or skill" aria-label="Search graduates" value={q} onChange={(e) => setQ(e.target.value)} />
        {trades.length > 1 && <Chips value={trade} onChange={setTrade} label="Trade" options={[['all', 'All trades'], ...trades.map((t) => [t, t])]} />}
      </div>
      {shown.length === 0 ? <Section><Empty title="No graduates found">{list.length ? 'Try a different word or trade.' : 'Graduates will appear here once they publish their portfolios.'}</Empty></Section> : (
        <ul className="grid gap-5 md:grid-cols-2">{shown.map((p) => (
          <li key={p.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4"><Avatar src={p.avatar} name={p.name} className="h-14 w-14 rounded-full" /><div><p className="font-bold text-lg">{p.name}</p><Badge tone="blue">{p.trade}</Badge></div></div>
            {p.bio && <p className="mt-3 text-[15px] text-slate-700 line-clamp-3">{p.bio}</p>}
            {p.skills?.length > 0 && <p className="mt-3 flex flex-wrap gap-1.5">{p.skills.map((s) => <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{s}</span>)}</p>}
            <div className="mt-auto flex flex-wrap gap-4 border-t border-slate-100 pt-4 mt-4 text-sm font-semibold">
              {p.email && <a className="inline-flex items-center gap-1.5 text-primary-700" href={`mailto:${p.email}`}><Mail className="h-4 w-4" /> Email</a>}
              {p.phone && <a className="inline-flex items-center gap-1.5 text-primary-700" href={`tel:${p.phone}`}><Phone className="h-4 w-4" /> {p.phone}</a>}
              {!p.email && !p.phone && <span className="text-slate-400">No contact shared</span>}
            </div>
          </li>))}
        </ul>)}
    </div>
  );
}
