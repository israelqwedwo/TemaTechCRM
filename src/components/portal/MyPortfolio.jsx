import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { Empty, Field, Section, btnDanger, btnPrimary, input, useToast } from '../ui';
import ImageField from './ImageField';

export default function MyPortfolio() {
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [p, setP] = useState({ trade: '', bio: '', skills: '', phone: '', github: '', linkedin: '' });
  const [projects, setProjects] = useState([]);
  const [exists, setExists] = useState(false);
  const [proj, setProj] = useState({ title: '', description: '', image: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { portfolio } = await api.portfolios.getMy();
      if (portfolio) { setExists(true); setP({ trade: portfolio.trade || '', bio: portfolio.bio || '', skills: (portfolio.skills || []).join(', '), phone: portfolio.phone || '', github: portfolio.github || '', linkedin: portfolio.linkedin || '' }); setProjects(portfolio.projects || []); }
    } catch (e) { toast.error(e.message); } finally { setLoaded(true); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.portfolios.updateMy(p); setExists(true); toast.success('Portfolio saved'); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  const addProject = async (e) => {
    e.preventDefault();
    try { const r = await api.portfolios.addProject(proj); setProjects(r.projects || []); setProj({ title: '', description: '', image: '' }); toast.success('Work added'); } catch (err) { toast.error(err.message); }
  };

  if (!loaded) return <Empty>Loading…</Empty>;
  return (
    <div className="space-y-6">
      <Section title="About you" hint="This is shown on the public Graduate portfolios page. Keep it short and honest."
        action={exists && <Link to="/portfolios" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700"><ExternalLink className="h-4 w-4" /> See public page</Link>}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your trade" hint="For example: Welding, Fashion design, Electrical"><input required className={input} value={p.trade} onChange={set('trade')} /></Field>
            <Field label="Skills" hint="Separate with commas"><input className={input} value={p.skills} onChange={set('skills')} placeholder="Arc welding, Pattern making" /></Field>
          </div>
          <Field label="A few lines about you" hint="What you make, what you trained in, what work you want"><textarea rows={4} maxLength={1000} className={input} value={p.bio} onChange={set('bio')} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Phone" hint="Only employers who are signed in can see it"><input type="tel" className={input} value={p.phone} onChange={set('phone')} /></Field>
            <Field label="LinkedIn link" hint="Optional"><input className={input} placeholder="https://" value={p.linkedin} onChange={set('linkedin')} /></Field>
            <Field label="Website or GitHub" hint="Optional"><input className={input} placeholder="https://" value={p.github} onChange={set('github')} /></Field>
          </div>
          <button disabled={busy} className={btnPrimary}>{exists ? 'Save changes' : 'Create my portfolio'}</button>
        </form>
      </Section>

      <Section title="Your work" hint="Add pictures of things you have made. Employers and customers look at these first.">
        {!exists ? <Empty title="Save your details first">Create your portfolio above, then you can add your work.</Empty> : (
          <div className="space-y-6">
            {projects.length === 0 ? <Empty title="No work added yet">Add your first piece below.</Empty> : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((x) => (
                  <li key={x.id} className="overflow-hidden rounded-2xl border border-slate-200">
                    <img src={x.image} alt={x.title} className="aspect-[4/3] w-full object-cover bg-slate-100" />
                    <div className="space-y-1 p-4"><p className="font-bold">{x.title}</p><p className="text-sm text-slate-600 line-clamp-3">{x.description}</p>
                      <button className={`${btnDanger} mt-2 !min-h-9`} onClick={() => window.confirm('Remove this work from your portfolio?') && api.portfolios.deleteProject(x.id).then((r) => setProjects(r.projects || [])).catch((err) => toast.error(err.message))}><Trash2 className="h-4 w-4" /> Remove</button></div>
                  </li>))}
              </ul>
            )}
            <form onSubmit={addProject} className="space-y-4 rounded-2xl bg-slate-50 p-5">
              <h3 className="font-bold">Add a piece of work</h3>
              <ImageField value={proj.image} onChange={(v) => setProj({ ...proj, image: v })} label="Add a picture" />
              <Field label="Name of the work"><input required maxLength={120} className={input} value={proj.title} onChange={(e) => setProj({ ...proj, title: e.target.value })} /></Field>
              <Field label="What is it?" hint="Materials, size, who it was for"><textarea required rows={3} maxLength={1000} className={input} value={proj.description} onChange={(e) => setProj({ ...proj, description: e.target.value })} /></Field>
              <button className={btnPrimary}>Add to my portfolio</button>
            </form>
          </div>
        )}
      </Section>
    </div>
  );
}

