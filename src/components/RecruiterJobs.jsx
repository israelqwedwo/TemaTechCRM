import { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, Plus, Users as UsersIcon, Lock, Unlock } from 'lucide-react';
import { api } from '../services/api';
import { Badge, Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, statusTone, th, useToast } from './ui';

const EMPTY = { title: '', company: '', location: '', salary: '', type: 'Full-Time', description: '', requirements: '', closing_date: '' };
const APP_STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];

export default function RecruiterJobs() {
  const toast = useToast();
  const [jobs, setJobs] = useState(null);
  const [form, setForm] = useState(null); // null = list view
  const [openApps, setOpenApps] = useState(null); // { job, applications }

  const load = useCallback(async () => {
    try { setJobs((await api.jobs.getMine()).jobs || []); } catch (e) { toast.error(e.message); setJobs([]); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, requirements: form.requirements };
    try {
      if (form.id) await api.jobs.update(form.id, body); else await api.jobs.create(body);
      toast.success(form.id ? 'Job updated' : 'Job posted');
      setForm(null); await load();
    } catch (err) { toast.error(err.message); }
  };

  const showApplicants = async (job) => {
    try { const r = await api.jobs.getApplications(job.id); setOpenApps({ job, applications: r.applications || [] }); } catch (e) { toast.error(e.message); }
  };
  const setAppStatus = async (a, status) => {
    try { await api.jobs.setApplicationStatus(a.id, status); setOpenApps((o) => ({ ...o, applications: o.applications.map((x) => x.id === a.id ? { ...x, status } : x) })); toast.success(`${a.student_name}: ${status}`); } catch (e) { toast.error(e.message); }
  };
  const remove = async (job) => {
    const hasApps = Number(job.application_count) > 0;
    if (!window.confirm(hasApps ? `"${job.title}" has ${job.application_count} applicant(s). Deleting removes their applications too. Delete anyway?` : `Delete "${job.title}"?`)) return;
    try { await api.jobs.delete(job.id, hasApps); toast.success('Job deleted'); await load(); } catch (e) { toast.error(e.message); }
  };

  if (form) return (
    <form onSubmit={save} className={`${card} max-w-2xl space-y-4`}>
      <h2 className="text-lg font-bold">{form.id ? 'Edit job opening' : 'Post a job opening'}</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Job title"><input required className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Company"><input required className={input} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
        <Field label="Location"><input required className={input} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
        <Field label="Pay / salary"><input required className={input} value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="e.g. GHS 1,500 / month or Negotiable" /></Field>
        <Field label="Type"><select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['Full-Time', 'Part-Time', 'Contract', 'Internship', 'Apprenticeship'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Closing date (optional)"><input type="date" className={input} value={form.closing_date || ''} onChange={(e) => setForm({ ...form, closing_date: e.target.value })} /></Field>
      </div>
      <Field label="Description"><textarea required rows={5} className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
      <Field label="Requirements" hint="Separate with commas."><input className={input} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></Field>
      <div className="flex gap-3"><button className={btnPrimary}>{form.id ? 'Save changes' : 'Post job'}</button><button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button></div>
    </form>
  );

  if (openApps) return (
    <div className={`${card} space-y-4`}>
      <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Applicants — {openApps.job.title}</h2><p className="text-xs text-slate-500">{openApps.applications.length} application(s)</p></div><button className={btnGhost} onClick={() => setOpenApps(null)}>Back</button></div>
      {openApps.applications.length === 0 ? <Empty>No applications yet.</Empty> : (
        <div className="overflow-x-auto"><table className="w-full text-xs text-left"><thead><tr className="border-b border-slate-200 dark:border-slate-800"><th className={th}>Candidate</th><th className={th}>Trade / skills</th><th className={th}>CV</th><th className={th}>Status</th></tr></thead>
          <tbody>{openApps.applications.map((a) => (
            <tr key={a.id} className="border-b border-slate-100 dark:border-slate-800/60 align-top">
              <td className="py-3"><p className="font-bold">{a.student_name}</p><a className="text-primary-700 dark:text-primary-400" href={`mailto:${a.email}`}>{a.email}</a>{a.phone && <p className="text-slate-500">{a.phone}</p>}</td>
              <td className="py-3 text-slate-500">{a.trade || '—'}<br />{(a.skills || []).join(', ')}</td>
              <td className="py-3">{/^https:\/\//.test(a.resume_url || '') ? <a className="text-primary-700 underline" href={a.resume_url} target="_blank" rel="noreferrer">Open CV</a> : (a.resume_url || '—')}</td>
              <td className="py-3"><select className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" value={a.status} onChange={(e) => setAppStatus(a, e.target.value)}>{APP_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
            </tr>))}</tbody></table></div>)}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Your job openings</h2><button className={btnPrimary} onClick={() => setForm({ ...EMPTY })}><Plus className="h-4 w-4" /> Post a job</button></div>
      {!jobs ? <Empty>Loading…</Empty> : jobs.length === 0 ? <Empty>You haven't posted any jobs yet.</Empty> : jobs.map((j) => (
        <div key={j.id} className={`${card} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
          <div className="space-y-1"><div className="flex gap-2"><Badge tone="blue">{j.type}</Badge><Badge tone={statusTone(j.status)}>{j.status}</Badge></div><h3 className="font-bold">{j.title}</h3><p className="text-xs text-slate-500">{j.company} · {j.location}{j.closing_date ? ` · closes ${j.closing_date}` : ''}</p></div>
          <div className="flex flex-wrap gap-2">
            <button className={btnGhost} onClick={() => showApplicants(j)}><UsersIcon className="h-3.5 w-3.5" /> Applicants ({j.application_count || 0})</button>
            <button className={btnGhost} onClick={() => setForm({ ...EMPTY, ...j, requirements: (j.requirements || []).join(', '), closing_date: j.closing_date || '' })}><Pencil className="h-3.5 w-3.5" /> Edit</button>
            <button className={btnGhost} onClick={() => api.jobs.setStatus(j.id, j.status === 'open' ? 'closed' : 'open').then(() => { toast.success(j.status === 'open' ? 'Job closed' : 'Job reopened'); load(); }).catch((e) => toast.error(e.message))}>{j.status === 'open' ? <><Lock className="h-3.5 w-3.5" /> Close</> : <><Unlock className="h-3.5 w-3.5" /> Reopen</>}</button>
            <button className={btnDanger} onClick={() => remove(j)}><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      ))}
    </div>
  );
}
