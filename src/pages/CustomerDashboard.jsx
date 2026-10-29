import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Calendar, Wrench, FileText, CheckCircle, Upload, Plus, DollarSign } from 'lucide-react';

import Avatar from '../components/common/Avatar';
import ApplyAdmission from '../components/ApplyAdmission';
import { useToast } from '../components/ui';
function statusLabel(request) {
  return request.contract_status || request.quote_status || request.status || 'Submitted';
}

function statusClass(status) {
  const s = String(status).toLowerCase();
  if (['approved', 'paid', 'completed'].includes(s)) return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20';
  if (['in_progress', 'assigned', 'contracted'].includes(s)) return 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20';
  if (['rejected', 'cancelled'].includes(s)) return 'bg-red-50 text-red-600 dark:bg-red-950/20';
  return 'bg-amber-50 text-amber-600 dark:bg-amber-950/20';
}

export default function CustomerDashboard() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState('admission');
  const [feedback, setFeedback] = useState({ rating: 5, comment: '' });

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login'); return; }
    let cancelled = false;
    setLoadingData(true);
    api.services.getMyRequests()
      .then(({ requests: data }) => { if (!cancelled) setRequests(data || []); })
      .catch((err) => console.error('Unable to load customer service data:', err))
      .finally(() => { if (!cancelled) setLoadingData(false); });
    return () => { cancelled = true; };
  }, [isAuthenticated, navigate]);

  if (!user) return null;

  const activeRequests = requests.filter(r => !['completed', 'cancelled'].includes(String(r.contract_status || '').toLowerCase()));
  const billingTotal = requests.reduce((sum, r) => sum + Number(r.quote_amount || 0), 0);

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    toast.success('Thanks — reviews will be linked to completed service contracts soon.');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 p-6 flex flex-col justify-between border-r border-slate-800 shrink-0">
        <div className="space-y-8">
          <div className="flex items-center space-x-3 text-white"><div className="bg-primary-600 p-1.5 rounded-xl"><Wrench className="h-5 w-5" /></div><span className="font-extrabold text-lg tracking-tight">TTI Services</span></div>
          <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-2xl border border-slate-800">
            <Avatar src={user.avatar} name={user.name} className="h-10 w-10 rounded-full border border-primary-500/20" />
            <div className="min-w-0"><p className="font-bold text-white text-xs truncate uppercase tracking-wider">{user.name}</p><p className="text-[10px] text-primary-400 font-semibold truncate">{user.roleLabel || 'Customer'}</p></div>
          </div>
          <nav className="flex flex-col space-y-1 text-xs font-bold uppercase tracking-wider">
            {['admission','bookings','files','billing'].map(tab => <button key={tab} onClick={() => setActiveTab(tab)} className={`text-left px-3 py-3 rounded-xl transition-all ${activeTab === tab ? 'bg-primary-700 text-white' : 'hover:bg-slate-800'}`}>{tab === 'admission' ? 'Apply to TTI' : tab === 'bookings' ? 'My Service Requests' : tab === 'files' ? 'Project Files' : 'Billing & Statements'}</button>)}
          </nav>
        </div>
        <button onClick={() => { logout(); navigate('/'); }} className="text-left px-3 py-3 text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-wider mt-10 hover:bg-red-950/20 rounded-xl">Exit Dashboard</button>
      </aside>

      <main className="flex-grow p-6 sm:p-10 lg:p-14 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div><p className="text-xs text-primary-700 dark:text-primary-400 font-bold uppercase tracking-widest">Service Customer</p><h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">My TTI Service Account</h1><p className="text-xs text-slate-500 mt-1">Only your own service requests, files and billing records appear here.</p></div>
            <Link to="/courses" className="bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-md hover:bg-primary-600 transition-all flex items-center space-x-1.5 w-fit"><Plus className="h-4 w-4" /><span>Request a Service</span></Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm"><p className="text-xs text-slate-400 font-semibold">Total Service Requests</p><p className="text-xl font-extrabold mt-1">{requests.length}</p><Calendar className="h-5 w-5 text-primary-600 mt-3" /></div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm"><p className="text-xs text-slate-400 font-semibold">Active Requests</p><p className="text-xl font-extrabold mt-1">{activeRequests.length}</p><CheckCircle className="h-5 w-5 text-emerald-600 mt-3" /></div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm"><p className="text-xs text-slate-400 font-semibold">Quoted Total</p><p className="text-xl font-extrabold mt-1">GHS {billingTotal.toLocaleString()}</p><DollarSign className="h-5 w-5 text-indigo-600 mt-3" /></div>
          </div>

          {activeTab === 'admission' && <ApplyAdmission />}
          {activeTab === 'bookings' && <div className="space-y-6"><div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm"><h3 className="text-base font-extrabold">My Service Requests</h3>{loadingData ? <p className="text-sm text-slate-500 py-8">Loading your records...</p> : requests.length === 0 ? <div className="py-12 text-center"><p className="font-bold">No service requests yet.</p><p className="text-xs text-slate-500 mt-1">When you request a TTI service, it will appear here.</p><Link to="/courses" className="inline-flex mt-4 bg-primary-700 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase">Browse Services</Link></div> : <div className="overflow-x-auto mt-5"><table className="w-full text-xs text-left"><thead><tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase"><th className="py-3">Service</th><th className="py-3">Target Date</th><th className="py-3">Quote</th><th className="py-3">Status</th></tr></thead><tbody>{requests.map(r => { const status = statusLabel(r); return <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800"><td className="py-4 font-bold">{r.service_name}</td><td className="py-4 text-slate-500">{r.requested_date || 'Not scheduled'}</td><td className="py-4 font-bold">{r.quote_amount ? `GHS ${Number(r.quote_amount).toLocaleString()}` : 'Awaiting quote'}</td><td className="py-4"><span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${statusClass(status)}`}>{status.replaceAll('_',' ')}</span></td></tr>; })}</tbody></table></div>}</div><div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm max-w-xl"><h3 className="text-base font-extrabold">Service Review</h3><p className="text-[11px] text-slate-500 mt-1">Reviews will be attached to completed TTI service contracts, not stored as local demo data.</p><form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-3"><select value={feedback.rating} onChange={e => setFeedback({...feedback, rating:Number(e.target.value)})} className="px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-950 text-xs"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Average</option><option value="2">2 — Poor</option></select><textarea value={feedback.comment} onChange={e => setFeedback({...feedback, comment:e.target.value})} rows={3} placeholder="Your feedback" className="w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-950 text-xs" /><button className="bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase">Submit Review</button></form></div></div>}

          {activeTab === 'files' && <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm"><h3 className="text-base font-extrabold">Project Files</h3><div className="py-12 text-center"><FileText className="h-8 w-8 mx-auto text-slate-300" /><p className="font-bold mt-3">No project files yet.</p><p className="text-xs text-slate-500 mt-1">Files will appear here once they are attached to one of your service requests.</p></div><div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center max-w-md mx-auto"><Upload className="h-6 w-6 mx-auto text-slate-400" /><p className="text-xs font-semibold mt-2">File uploads will be linked to a service request</p></div></div>}

          {activeTab === 'billing' && <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-6 shadow-sm"><h3 className="text-base font-extrabold">Billing & Statements</h3>{requests.filter(r => r.quote_amount).length === 0 ? <div className="py-12 text-center"><DollarSign className="h-8 w-8 mx-auto text-slate-300" /><p className="font-bold mt-3">No billing records yet.</p><p className="text-xs text-slate-500 mt-1">Quotes and confirmed payments will appear here when you have a service transaction.</p></div> : <div className="overflow-x-auto mt-5"><table className="w-full text-xs text-left"><thead><tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase"><th className="py-3">Request</th><th className="py-3">Service</th><th className="py-3">Amount</th><th className="py-3">Status</th></tr></thead><tbody>{requests.filter(r=>r.quote_amount).map(r=><tr key={r.id} className="border-b border-slate-100 dark:border-slate-800"><td className="py-4 font-bold">#{r.id}</td><td className="py-4">{r.service_name}</td><td className="py-4 font-extrabold">GHS {Number(r.quote_amount).toLocaleString()}</td><td className="py-4">{statusLabel(r).replaceAll('_',' ')}</td></tr>)}</tbody></table></div>}</div>}
        </div>
      </main>
    </div>
  );
}
