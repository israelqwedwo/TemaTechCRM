import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Briefcase, Users, Handshake, CheckCircle2, Clipboard, ArrowRight, UserPlus } from 'lucide-react';
import Photo from '../components/common/Photo';

export default function Employer() {

  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    partnershipType: 'Hire Graduates',
    description: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.crm.createLead({
        name: formData.contactPerson,
        company: formData.companyName,
        email: formData.email,
        phone: formData.phone,
        source: `Partnership: ${formData.partnershipType}${formData.description ? ' — ' + formData.description.slice(0, 60) : ''}`,
      });
      setFormData({ companyName: '', contactPerson: '', email: '', phone: '', partnershipType: 'Hire Graduates', description: '' });
      setSent(true);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="carpentry" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Recruiter & Industrial Partnerships</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Partner with Tema Technical Institute to hire certified graduates, request technical teams, or build training programs.
          </p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        
        {/* Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
            <div className="bg-primary-50 dark:bg-primary-950/40 text-primary-700 p-3 rounded-2xl w-fit">
              <Briefcase className="h-6 w-6" />
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Hire Verified Graduates</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Recruit graduates certified under CTVET, NVTI, and GES curricula. Search our live Student Portfolio directory to review candidate trade projects and contact them directly.
            </p>
            <Link to="/portfolios" className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary-700 hover:underline pt-2">
              <span>Browse Candidates</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
            <div className="bg-primary-50 dark:bg-primary-950/40 text-primary-700 p-3 rounded-2xl w-fit">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Request Student Teams</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Commission instructor-supervised student teams for building construction, industrial wiring, pipe fitting, sheet metal fabrication, auto diagnostics, or hospitality services.
            </p>
            <Link to="/courses" className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary-700 hover:underline pt-2">
              <span>View Service Marketplace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
            <div className="bg-primary-50 dark:bg-primary-950/40 text-primary-700 p-3 rounded-2xl w-fit">
              <Handshake className="h-6 w-6" />
            </div>
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Corporate Partnerships</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Align our technical workshops with your corporate engineering tools. Sponsor modern lathe cutters, EV testbeds, or server hardware to secure a custom graduate talent pipeline.
            </p>
            <a href="#partner-form" className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary-700 hover:underline pt-2">
              <span>Partner With Us</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

        </div>

        {/* Process Steps */}
        <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200/40 dark:border-slate-800/40 rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">Recruitment Portal Workflow</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Post job openings directly to TTI graduates and trace applications via your Recruiter dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 text-center">
            {[
              { icon: UserPlus, title: '1. Register Account', desc: 'Create a portal account specifying your Employer credentials.' },
              { icon: Clipboard, title: '2. Post Job Openings', desc: 'Detail job descriptions, salary scales, and required trade skills.' },
              { icon: Users, title: '3. Filter Candidates', desc: 'Search graduate portfolios and download validated resumes.' },
              { icon: CheckCircle2, title: '4. Instant Placement', desc: 'Interview candidates directly or contact the TTI registrar.' }
            ].map((st, idx) => (
              <div key={idx} className="space-y-2 flex flex-col items-center">
                <div className="bg-white dark:bg-slate-900 border border-slate-100 p-3.5 rounded-2xl shadow-sm w-fit">
                  <st.icon className="h-5 w-5 text-primary-750" />
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">{st.title}</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed max-w-[180px]">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recruiter Partnership Request Form */}
        <div id="partner-form" className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-5 space-y-6">
            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">Collaborate With TTI</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              Enter your details, and our vocational studies director and industrial coordinators will schedule a technical alignment meeting.
            </p>
            <div className="space-y-3 pt-2 text-xs font-semibold text-slate-500">
              <p className="flex items-center space-x-2"><CheckCircle2 className="h-4.5 w-4.5 text-emerald-650 shrink-0" /> <span>Direct pipeline to 1,000+ technical candidates</span></p>
              <p className="flex items-center space-x-2"><CheckCircle2 className="h-4.5 w-4.5 text-emerald-650 shrink-0" /> <span>Supervised on-site contracting safety standards</span></p>
              <p className="flex items-center space-x-2"><CheckCircle2 className="h-4.5 w-4.5 text-emerald-650 shrink-0" /> <span>Accredited curriculum under CTVET and NVTI guidelines</span></p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 shadow-xl bg-white dark:bg-slate-900">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Partnership Registration</h3>
              
              <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Company Name</label>
                    <input
                      type="text"
                      name="companyName"
                      required
                      value={formData.companyName}
                      onChange={handleInputChange}
                      placeholder="e.g. Peterson Engineering"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Contact Person</label>
                    <input
                      type="text"
                      name="contactPerson"
                      required
                      value={formData.contactPerson}
                      onChange={handleInputChange}
                      placeholder="e.g. John Peterson"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="john@peterson.com"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+233 24 111 2222"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Partnership Interest</label>
                  <select
                    name="partnershipType"
                    value={formData.partnershipType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none text-xs"
                  >
                    <option value="Hire Graduates">Hire Certified Graduates</option>
                    <option value="Request Student Teams">Request Student Contracting Team</option>
                    <option value="Curriculum Sponsorship">Workshop Machinery/Curriculum Sponsorship</option>
                    <option value="Internship Programs">Host Student Internships</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Request Details</label>
                  <textarea
                    name="description"
                    required
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter details about your hiring quotas, project layouts, or sponsorship packages..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                  ></textarea>
                </div>

                {error && <p className="text-red-600 text-xs font-semibold">{error}</p>}
                {sent && <p className="text-emerald-600 text-xs font-semibold">Thank you — your request has been received. TTI will contact you.</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full disabled:opacity-60 bg-primary-700 text-white hover:bg-primary-600 py-3 rounded-xl font-bold uppercase tracking-wider text-xs shadow-lg transition-all"
                >
                  {busy ? 'Sending…' : 'Send Partnership Request'}
                </button>
              </form>
            </div>
          </div>

        </div>

      </section>

    </div>
  );
}
