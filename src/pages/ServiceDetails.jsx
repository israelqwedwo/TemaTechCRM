import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ClipboardList, AlertCircle, CheckCircle, Wrench, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ServiceDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [request, setRequest] = useState(null);
  const [form, setForm] = useState({ description: '', requested_date: '', location: '' });

  useEffect(() => {
    let alive = true;
    api.services.getCatalog()
      .then(({ services: items = [] }) => {
        if (!alive) return;
        setServices(items);
        const match = items.find(item => String(item.id) === String(id) || String(item.code) === String(id));
        setService(match || null);
      })
      .catch(err => { if (alive) setError(err.message || 'Trade services could not be loaded.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [id]);

  async function submitRequest(event) {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/services/${id}` } });
      return;
    }
    setSaving(true);
    setError('');
    try {
      const result = await api.services.createRequest({
        service_id: service.id,
        description: form.description.trim(),
        requested_date: form.requested_date || null,
        location: form.location.trim() || null,
      });
      setRequest(result.request || result);
      setForm({ description: '', requested_date: '', location: '' });
    } catch (err) {
      setError(err.message || 'The service request could not be submitted.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="max-w-5xl mx-auto p-8 text-sm text-slate-500">Loading TTI service information…</div>;
  if (!service) return <div className="max-w-3xl mx-auto p-8 sm:p-12 text-center space-y-4"><Wrench className="h-10 w-10 mx-auto text-slate-400"/><h1 className="text-2xl font-extrabold">{error ? 'Service information unavailable' : 'Service not found'}</h1><p className="text-sm text-slate-500">{error || 'This service is not currently published in the TTI service catalogue.'}</p><div className="flex flex-wrap justify-center gap-3"><Link to="/courses" className="rounded-xl bg-primary-700 px-4 py-2.5 text-sm font-bold text-white">View programmes</Link><Link to="/contact" className="rounded-xl border px-4 py-2.5 text-sm font-bold">Contact TTI</Link></div></div>;

  return (
    <div className="min-h-screen max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-primary-700"><ChevronLeft className="h-4 w-4"/> Back to programmes</Link>
      <div className="grid lg:grid-cols-[1fr_420px] gap-8 items-start">
        <div className="space-y-6">
          <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10"><div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center mb-5"><Wrench className="h-6 w-6"/></div><p className="text-xs uppercase tracking-widest font-bold text-primary-300">Published TTI service</p><h1 className="text-3xl sm:text-4xl font-black mt-2">{service.name}</h1>{service.code && <p className="text-sm text-slate-300 mt-2">Service code: {service.code}</p>}</div>
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"><h2 className="font-extrabold text-lg">Service information</h2><p className="text-sm text-slate-500 leading-relaxed mt-3">{service.description || 'TTI has not yet published a detailed description for this service. Contact the institute for scope, availability and supervision details.'}</p>{service.department && <p className="text-xs text-slate-500 mt-4">Department: <span className="font-bold text-slate-700 dark:text-slate-300">{service.department}</span></p>}<p className="text-xs text-slate-500 mt-4">No price or turnaround time is displayed unless TTI has explicitly configured it. Submitting a request does not confirm acceptance, price or booking.</p></section>
          {request && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-900 p-5"><div className="flex gap-3"><CheckCircle className="h-5 w-5 text-emerald-600 shrink-0"/><div><h2 className="font-bold text-emerald-800 dark:text-emerald-300">Request submitted</h2><p className="text-sm text-emerald-800 dark:text-emerald-300 mt-1">Your request has been recorded for TTI to review. This is not yet a confirmed booking or quote.</p><p className="text-xs text-emerald-800 dark:text-emerald-300 mt-2">Reference: {request.id ? `SR-${request.id}` : 'Saved in your account'}</p></div></div></div>}
        </div>
        <aside className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-5"><div><p className="text-xs uppercase tracking-widest text-primary-700 dark:text-primary-300 font-bold">Service enquiry</p><h2 className="text-xl font-extrabold mt-2">Request information or a quote</h2><p className="text-sm text-slate-500 mt-2">Tell TTI what you need. Staff can review the request and follow up about scope, availability and any applicable charge.</p></div>
          {error && <div className="rounded-xl bg-amber-50 dark:bg-amber-950/20 p-3 text-sm text-amber-800 dark:text-amber-300 flex gap-2"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5"/>{error}</div>}
          {request ? <button onClick={() => setRequest(null)} className="w-full rounded-xl border px-4 py-3 text-sm font-bold">Submit another request</button> : <form onSubmit={submitRequest} className="space-y-4"><label className="block"><span className="block text-xs font-bold mb-1.5">What do you need?</span><textarea required minLength={10} maxLength={5000} rows={5} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the work or information you are requesting…" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-3 text-sm"/></label><label className="block"><span className="block text-xs font-bold mb-1.5">Preferred date (optional)</span><input type="date" value={form.requested_date} onChange={e => setForm({ ...form, requested_date: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm"/></label><label className="block"><span className="block text-xs font-bold mb-1.5">Location (optional)</span><input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} maxLength={500} placeholder="Where is the service needed?" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm"/></label><button disabled={saving} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Submitting…' : isAuthenticated ? 'Submit service request' : 'Sign in to submit request'} <ArrowRight className="h-4 w-4"/></button>{!isAuthenticated && <p className="text-xs text-slate-500">You need to sign in before submitting a request.</p>}</form>}
        </aside>
      </div>
    </div>
  );
}
