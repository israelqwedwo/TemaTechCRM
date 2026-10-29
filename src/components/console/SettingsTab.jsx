import { useCallback, useEffect, useState } from 'react';
import { Upload, Image as ImageIcon, Sparkles, Trash2, ExternalLink, Save } from 'lucide-react';
import { api, ROLES } from '../../services/api';
import { refreshSiteSettings } from '../../hooks/useSiteSettings';
import { Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, useToast } from '../ui';

function ImageField({ label, hint, value, onChange, wide }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { const { url } = await api.uploads.image(file); onChange(url); toast.success('Image uploaded — press Save to publish it'); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center gap-4">
        <div className={`${wide ? 'h-24 w-40' : 'h-20 w-20'} rounded-2xl border border-dashed border-slate-300 bg-slate-50 grid place-items-center overflow-hidden`}>
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <ImageIcon className="h-6 w-6 text-slate-400" />}
        </div>
        <div className="space-y-2">
          <label className={`${btnGhost} cursor-pointer`}><Upload className="h-4 w-4" /> {busy ? 'Uploading…' : value ? 'Change picture' : 'Upload picture'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={pick} disabled={busy} /></label>
          {value && <button type="button" className="block text-xs font-semibold text-red-600" onClick={() => onChange('')}>Remove (use the default)</button>}
        </div>
      </div>
    </Field>
  );
}

const T = (label, key, hint) => ({ label, key, hint, type: 'text' });
const A = (label, key, hint, rows = 3) => ({ label, key, hint, type: 'area', rows });

const SECTIONS = [
  { title: '1. Home page', desc: 'The first thing visitors see.', fields: [
    T('Big headline', 'hero_title', 'Short and bold. The last word is highlighted.'), A('Sentence under the headline', 'hero_subtitle', null, 3),
    A('Message from the Principal', 'principal_message', 'Shown in a quote box on the home page. Leave empty to hide it.', 4),
    T('Number of students', 'stat_students'), T('Number of teachers & staff', 'stat_staff'), T('Number of departments', 'stat_departments'), T('Year founded', 'stat_founded'),
  ] },
  { title: '2. About page', desc: 'Your story, mission and recognition.', fields: [
    A('Our story', 'about_history', null, 5), A('Mission', 'mission'), A('Vision', 'vision', null, 2),
    T('Core values', 'core_values', 'Separate with commas, e.g. Excellence, Teamwork, Innovation'), A('Awards & recognition', 'awards', 'One per line.', 4),
  ] },
  { title: '3. Contact details & social media', desc: 'Shown on the Contact page and at the bottom of every page.', fields: [
    A('Address', 'contact_address', null, 2), T('Phone', 'contact_phone'), T('Email', 'contact_email'), T('Opening hours', 'opening_hours'),
    T('Facebook link', 'social_facebook', 'Full link starting with https://'), T('X (Twitter) link', 'social_x'), T('Instagram link', 'social_instagram'), T('TikTok link', 'social_tiktok'), T('YouTube link', 'social_youtube'),
  ] },
  { title: '4. Basic details', desc: 'Name and tagline of the institute.', fields: [T('Institute name', 'site_name'), T('Tagline', 'site_tagline'), A('Short description', 'site_description', null, 2), T('News items per page', 'posts_per_page')] },
];

export default function SettingsTab({ me }) {
  const toast = useToast();
  const [v, setV] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sample, setSample] = useState(null);
  const [busy, setBusy] = useState('');
  const isSuper = me?.role === ROLES.SUPER_ADMIN;

  const load = useCallback(async () => {
    try { setV((await api.dashboard.getPublic()).settings || {}); setSample(await api.studio.sampleStatus()); } catch (e) { toast.error(e.message); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);
  if (!v) return <Empty>Loading…</Empty>;

  const set = (k) => (e) => setV({ ...v, [k]: typeof e === 'string' ? e : e.target.value });
  const save = async () => {
    setSaving(true);
    try { await api.dashboard.updateSettings(v); await refreshSiteSettings(); toast.success('Saved. The public website now shows your changes.'); } catch (e) { toast.error(e.message); } finally { setSaving(false); }
  };
  const run = async (name, fn, ok) => { setBusy(name); try { await fn(); toast.success(ok); await refreshSiteSettings(); await load(); } catch (e) { toast.error(e.message); } finally { setBusy(''); } };

  return (
    <div className="space-y-6 max-w-4xl pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-2xl font-extrabold text-slate-900">Site Studio</h2><p className="text-sm text-slate-500 mt-1">Change what the public website says and shows — no coding needed. Press <b>Save</b> at the bottom when you are done.</p></div>
        <a href="/" target="_blank" rel="noreferrer" className={btnGhost}><ExternalLink className="h-4 w-4" /> View website</a>
      </div>

      {sample && (
        <section className={`${card} border-amber-300/70 bg-gradient-to-br from-amber-50/80 to-white space-y-3`}>
          <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-amber-500" /><h3 className="font-bold">Demonstration content</h3></div>
          <p className="text-sm text-slate-600">For presentations: fill the whole portal with realistic sample programmes, news, graduates, jobs, classes and marks. Remove it in one click when you are ready to use real information. Nothing real is ever deleted.</p>
          {sample.loaded && <p className="text-xs font-semibold text-slate-500">Currently loaded: {sample.counts.programmes} programmes · {sample.counts.courses} courses · {sample.counts.articles} news stories · {sample.counts.portfolios} graduates · {sample.counts.projects} projects · {sample.counts.jobs} jobs · {sample.counts.people} sample people</p>}
          <div className="flex flex-wrap gap-3 items-center">
            {isSuper && !sample.loaded && <button className={btnPrimary} disabled={!!busy} onClick={() => run('load', api.studio.loadSample, 'Sample content added')}>{busy === 'load' ? 'Adding…' : 'Add sample content'}</button>}
            {isSuper && sample.loaded && <button className={btnDanger} disabled={!!busy} onClick={() => window.confirm('Remove ALL sample content? Real records you created yourself are kept.') && run('clear', api.studio.clearSample, 'Sample content removed')}><Trash2 className="h-4 w-4" /> {busy === 'clear' ? 'Removing…' : 'Remove sample content'}</button>}
            {!isSuper && <span className="text-xs text-slate-500">Only the Super Admin can add or remove sample content.</span>}
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={sample.banner} onChange={(e) => run('banner', () => api.studio.setBanner(e.target.checked), e.target.checked ? 'Banner shown' : 'Banner hidden')} /> Show “sample content” notice at the top of the website</label>
          </div>
        </section>
      )}

      <section className={`${card} space-y-5`}>
        <div><h3 className="font-bold">Logo & pictures</h3><p className="text-xs text-slate-500">The logo is also used as the browser-tab icon.</p></div>
        <div className="grid sm:grid-cols-2 gap-6">
          <ImageField label="School logo" hint="Square picture works best (PNG or SVG-like artwork)." value={v.logo_url} onChange={set('logo_url')} />
          <ImageField label="Home page main picture" hint="A wide photo of the campus, workshops or students." value={v.hero_image} onChange={set('hero_image')} wide />
        </div>
      </section>

      {SECTIONS.map((sec) => (
        <section key={sec.title} className={`${card} space-y-4`}>
          <div><h3 className="font-bold">{sec.title}</h3><p className="text-xs text-slate-500">{sec.desc}</p></div>
          <div className="grid sm:grid-cols-2 gap-4">
            {sec.fields.map((f) => (
              <div key={f.key} className={f.type === 'area' || ['hero_title', 'core_values'].includes(f.key) ? 'sm:col-span-2' : ''}>
                <Field label={f.label} hint={f.hint}>
                  {f.type === 'area' ? <textarea rows={f.rows} className={input} value={v[f.key] || ''} onChange={set(f.key)} /> : <input className={input} value={v[f.key] || ''} onChange={set(f.key)} />}
                </Field>
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-40 bg-white/85 backdrop-blur border-t border-slate-200 px-6 py-3 flex items-center justify-between">
        <p className="text-xs text-slate-500">Changes appear on the public site as soon as you save.</p>
        <button className={btnPrimary} disabled={saving} onClick={save}><Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </div>
  );
}
