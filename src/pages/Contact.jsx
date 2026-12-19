import { useState } from 'react';
import { Mail, MapPin, Phone, Clock, Send, CheckCircle2 } from 'lucide-react';
import useSiteSettings from '../hooks/useSiteSettings';
import { api } from '../services/api';
import Photo from '../components/common/Photo';

export default function Contact() {
  const s = useSiteSettings();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api.crm.createLead({ name: form.name, company: 'Website enquiry', email: form.email, phone: form.phone || 'n/a', source: `Contact form: ${form.message}`.slice(0, 78) });
      setSent(true); setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const items = [
    [MapPin, 'Visit us', s.contact_address || 'High Industrial Area, Community 7, Tema, Ghana'],
    [Phone, 'Call', s.contact_phone],
    [Mail, 'Email', s.contact_email],
    [Clock, 'Opening hours', s.opening_hours],
  ].filter(([, , v]) => v);

  return (
    <div className="min-h-screen text-slate-800">
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="campus" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]" />
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <p className="text-xs uppercase tracking-widest font-bold text-primary-300">Get in touch</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Contact TTI</h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">Questions about programmes, admissions or partnerships? Send us a message and the office will reply.</p>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map(([Icon, title, value]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex gap-4 items-start">
              <div className="h-11 w-11 rounded-xl bg-primary-50 text-primary-700 grid place-items-center shrink-0"><Icon className="h-5 w-5" /></div>
              <div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</p><p className="font-semibold text-slate-900 mt-0.5 whitespace-pre-line">{value}</p></div>
            </div>
          ))}
        </div>
        <form onSubmit={submit} className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Send a message</h2>
          {sent && <p className="flex items-center gap-2 text-emerald-700 bg-emerald-50 rounded-xl px-4 py-3 text-sm font-semibold"><CheckCircle2 className="h-4 w-4" /> Thank you — we have received your message.</p>}
          {error && <p className="text-red-600 text-sm font-semibold">{error}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold text-slate-500">Your name<input required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="space-y-1 text-xs font-semibold text-slate-500">Email<input required type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          </div>
          <label className="block space-y-1 text-xs font-semibold text-slate-500">Phone (optional)<input className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="block space-y-1 text-xs font-semibold text-slate-500">How can we help?<textarea required rows={5} className="field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <button className="btn btn-primary" disabled={busy}><Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </section>
    </div>
  );
}
