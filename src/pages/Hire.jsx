import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Phone, Hammer, BadgeCheck, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import Photo from '../components/common/Photo';
import { useAuth } from '../context/AuthContext';
import useSiteSettings from '../hooks/useSiteSettings';
import { Field, input, btnPrimary } from '../components/ui';

const STEPS = [
  [Phone, 'You tell us the job', 'Fill in the short form below. No account is needed.'],
  [BadgeCheck, 'We call you with a price', 'A member of staff phones you, agrees the work and gives you a quote in cedis.'],
  [ShieldCheck, 'Supervised artisans do the work', 'Trained students and graduates, led by an instructor. We inspect the work before it is signed off.'],
];

export default function Hire() {
  const [params] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const s = useSiteSettings();
  const [trades, setTrades] = useState(null);
  const [form, setForm] = useState({ service_id: Number(params.get('trade')) || '', description: '', location: '', requested_date: '', name: '', phone: '', email: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => { api.services.getCatalog().then((r) => setTrades(r.services || [])).catch(() => setTrades([])); }, []);
  useEffect(() => { if (user) setForm((f) => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '' })); }, [user]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const body = { ...form, service_id: Number(form.service_id) };
      const r = isAuthenticated && user?.role === 'Customer'
        ? await api.services.createRequest(body).then((x) => ({ reference: `TTI-${(x.request || x).id}` }))
        : await api.services.enquiry(body);
      setDone(r.reference);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const picked = (trades || []).find((t) => t.id === Number(form.service_id));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-800 via-primary-900 to-primary-950 text-white pt-14 pb-20 sm:pt-20 sm:pb-24"><Photo slot="welding" className="absolute inset-0 size-full opacity-25" /><div aria-hidden className="absolute inset-0 bg-primary-950/70" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight max-w-2xl">Need an artisan? Hire one trained at Tema Tech.</h1>
          <p className="mt-4 text-lg text-white/75 max-w-2xl">Welding, wiring, carpentry, plumbing, tailoring and more. Tell us what you need and we will call you with a price.</p>
        </div>
      </section>
      <div aria-hidden className="edge-arches text-slate-50 -mt-9 relative z-10" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 -mt-2 grid lg:grid-cols-[1fr_380px] gap-8 items-start">
        {done ? (
          <div className="lg:col-span-2 max-w-xl mx-auto w-full rounded-3xl bg-white border border-emerald-200 p-8 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-4 text-2xl font-extrabold">We have your request</h2>
            <p className="mt-2 text-slate-600">Your reference is <b className="text-slate-900">{done}</b>. Someone from the school will call you on <b>{form.phone}</b>, usually within one working day.</p>
            {s.contact_phone && <p className="mt-2 text-sm text-slate-500">In a hurry? Call {s.contact_phone} and quote your reference.</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className={btnPrimary} onClick={() => { setDone(null); setForm((f) => ({ ...f, service_id: '', description: '', location: '', requested_date: '' })); }}>Request another artisan</button>
              <Link to="/" className="inline-flex items-center min-h-11 px-5 rounded-xl border border-slate-300 text-sm font-semibold">Back to home</Link>
            </div>
          </div>
        ) : (<>
          <form onSubmit={submit} className="rounded-3xl bg-white border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6 order-2 lg:order-1">
            <div>
              <h2 className="text-xl font-bold">1. What do you need?</h2>
              <div role="radiogroup" aria-label="Kind of artisan" className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {trades === null && <p className="col-span-full text-slate-500">Loading trades…</p>}
                {(trades || []).map((t) => (
                  <button type="button" role="radio" aria-checked={Number(form.service_id) === t.id} key={t.id} onClick={() => setForm((f) => ({ ...f, service_id: t.id }))}
                    className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold transition-colors min-h-12 ${Number(form.service_id) === t.id ? 'border-primary-600 bg-primary-50 text-primary-900 ring-2 ring-primary-600/20' : 'border-slate-200 hover:border-primary-300'}`}>
                    {t.name}
                  </button>
                ))}
              </div>
              {picked?.description && <p className="mt-2 text-sm text-slate-500">{picked.description}</p>}
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-bold">2. Tell us about the job</h2>
              <Field label="What work should be done?" hint="For example: a gate, 2 metres wide, with a lock. Mention sizes, numbers or problems.">
                <textarea required minLength={10} maxLength={2000} rows={4} className={input} value={form.description} onChange={set('description')} />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Where is the job?"><input className={input} placeholder="Town and area, e.g. Community 4, Tema" value={form.location} onChange={set('location')} /></Field>
                <Field label="When do you need it?" hint="Optional"><input type="date" className={input} min={new Date().toISOString().slice(0, 10)} value={form.requested_date} onChange={set('requested_date')} /></Field>
              </div>
            </div>
            <div className="space-y-4">
              <h2 className="text-xl font-bold">3. How can we reach you?</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Your name"><input required className={input} autoComplete="name" value={form.name} onChange={set('name')} /></Field>
                <Field label="Phone number" hint="We will call this number"><input required type="tel" inputMode="tel" className={input} autoComplete="tel" placeholder="024 000 0000" value={form.phone} onChange={set('phone')} /></Field>
              </div>
              <Field label="Email" hint="Optional"><input type="email" className={input} autoComplete="email" value={form.email} onChange={set('email')} /></Field>
              <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" name="website" value={form.website} onChange={set('website')} />
            </div>
            {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">{error}</p>}
            <button disabled={busy || !form.service_id} className={`${btnPrimary} w-full sm:w-auto`}>{busy ? 'Sending…' : 'Send my request'}</button>
            {!form.service_id && <p className="text-sm text-slate-500">Choose a kind of artisan in step 1 to continue.</p>}
          </form>

          <aside className="order-1 lg:order-2 space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-lg flex items-center gap-2"><Hammer className="h-5 w-5 text-accent-500" /> How it works</h2>
              <ol className="mt-4 space-y-4">
                {STEPS.map(([Icon, t, d], i) => (
                  <li key={t} className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700 font-extrabold">{i + 1}</span><span><b className="block">{t}</b><span className="text-sm text-slate-600">{d}</span></span></li>
                ))}
              </ol>
            </div>
            <p className="text-sm text-slate-500 px-2">You pay only after you agree a price. Already have an account? <Link to="/login" className="font-semibold text-primary-700 underline">Sign in</Link> to follow your requests.</p>
          </aside>
        </>)}
      </div>
    </div>
  );
}
