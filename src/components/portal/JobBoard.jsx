import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Banknote } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Empty, Section, btnPrimary, useToast } from '../ui';

export default function JobBoard() {
  const toast = useToast();
  const [jobs, setJobs] = useState(null);
  const [applied, setApplied] = useState([]);
  useEffect(() => { api.jobs.getAll().then((r) => setJobs(r.jobs || [])).catch((e) => { toast.error(e.message); setJobs([]); }); }, [toast]);
  const apply = async (job) => {
    try { await api.jobs.apply(job.id, { resume_url: '' }); setApplied((a) => [...a, job.id]); toast.success('Application sent. The employer can now see your portfolio.'); }
    catch (e) { if (/already/i.test(e.message)) setApplied((a) => [...a, job.id]); toast.error(e.message); }
  };
  if (!jobs) return <Empty>Loading…</Empty>;
  return (
    <Section title="Open jobs" hint={<>Employers see your portfolio when you apply, so <Link to="/dashboard?tab=portfolio" className="font-semibold text-primary-700 underline">make sure it is complete</Link>.</>}>
      {jobs.length === 0 ? <Empty title="No jobs right now">Check back soon. Employers post new jobs here.</Empty> : (
        <ul className="space-y-4">{jobs.map((j) => (
          <li key={j.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{j.title}</h3><Badge tone="blue">{j.type}</Badge></div>
              <p className="font-semibold text-slate-700">{j.company}</p>
              <p className="flex flex-wrap gap-x-4 text-sm text-slate-500"><span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{j.location}</span>{j.salary && <span className="inline-flex items-center gap-1"><Banknote className="h-4 w-4" />{j.salary}</span>}</p>
              <p className="text-[15px] text-slate-700 max-w-2xl">{j.description}</p>
            </div>
            <button className={`${btnPrimary} shrink-0`} disabled={applied.includes(j.id)} onClick={() => apply(j)}>{applied.includes(j.id) ? 'Applied' : 'Apply'}</button>
          </li>))}
        </ul>)}
    </Section>
  );
}
