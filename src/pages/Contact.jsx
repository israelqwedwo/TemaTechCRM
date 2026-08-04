import { useState } from 'react';
import { Mail, Phone, MapPin, CheckCircle, Send, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '', role: 'Guest' });
  const [ticketData, setTicketData] = useState({ name: '', email: '', issue: '', priority: 'Medium' });
  
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [submittedTicketRef, setSubmittedTicketRef] = useState('');

  // FAQ state
  const [openFAQ, setOpenFAQ] = useState(null);

  const faqs = [
    {
      q: 'How do I request a Student Technical Team for my project?',
      a: 'Navigate to our Courses & Services page, select the specific trade you need (e.g., Electrical Installation), and click "View Service Marketplace". In the side panel, select the "Team" tab to fill out your project details. Our trade coordinators will review and assign an instructor-supervised student team.'
    },
    {
      q: 'What certificates do students receive upon graduation?',
      a: 'Graduates receive the National Vocational Training Institute (NVTI) Grades I & II Certificates, the Commission for Technical and Vocational Education Training (CTVET) Certificates, and a digital Student Portfolio verified by Tema Technical Institute.'
    },
    {
      q: 'Are the student teams fully insured and supervised?',
      a: 'Yes. All student technical teams are supervised on-site by certified trade instructors. The institute holds liability frameworks for projects undertaken, ensuring client safety and quality assurance.'
    },
    {
      q: 'How can I pay for my admission application or service invoice?',
      a: 'We support Paystack, Mobile Money (MTN, Telecel, AT), and Visa/Mastercard payments. Once you submit an application or book a service, you can pay online through your dashboard, and an automated digital receipt is generated.'
    }
  ];

  const handleFAQToggle = (idx) => {
    setOpenFAQ(openFAQ === idx ? null : idx);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSubmitted(true);
    setTimeout(() => {
      setFormData({ name: '', email: '', subject: '', message: '', role: 'Guest' });
      setContactSubmitted(false);
    }, 4000);
  };

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    const ref = Math.floor(1000 + Math.random() * 9000);
    setSubmittedTicketRef(`TTI-TKT-${ref}`);
    setTicketSubmitted(true);
    setTimeout(() => {
      setTicketData({ name: '', email: '', issue: '', priority: 'Medium' });
      setTicketSubmitted(false);
      setSubmittedTicketRef('');
    }, 4000);
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Contact & Helpdesk</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Have questions about admissions, technical services, or recruiter partnerships? Get in touch with us.
          </p>
        </div>
      </section>

      {/* Main Grid Contact & Ticket */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-20">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Info cards and Map */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Reach Us</h2>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Visit Our Campus</p>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                Our administrative offices are open Monday to Friday, 8:00 AM to 4:30 PM.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start space-x-4">
                <div className="bg-primary-100 dark:bg-primary-950/40 text-primary-700 dark:text-primary-400 p-3 rounded-xl shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Campus Location</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tema Community 1, Harbour Area Road, Greater Accra, Ghana</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="bg-primary-100 dark:bg-primary-950/40 text-primary-700 dark:text-primary-400 p-3 rounded-xl shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Call Support</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">+233 (0) 30 320 4567 / +233 (0) 24 556 1234</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="bg-primary-100 dark:bg-primary-950/40 text-primary-700 dark:text-primary-400 p-3 rounded-xl shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Email Admissions</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">admissions@tti.edu.gh / info@tti.edu.gh</p>
                </div>
              </div>
            </div>

            {/* Stylized Google Map Frame */}
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-slate-200/50 dark:border-slate-800/50 shadow-md relative bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-6">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,131,230,0.08),transparent_70%)]"></div>
              <div className="text-center space-y-3 z-10 max-w-xs">
                <MapPin className="h-10 w-10 text-primary-700 mx-auto animate-bounce" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Interactive Map Location</h4>
                <p className="text-[11px] text-slate-500">Opposite Harbour Health Clinic, Community 1, Tema, Ghana</p>
                <div className="inline-block text-[10px] bg-white dark:bg-slate-900 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 font-semibold shadow-sm">
                  GPS: GA-023-4567
                </div>
              </div>
            </div>

          </div>

          {/* Contact and Ticket forms */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* General Contact Form */}
            <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 shadow-xl bg-white dark:bg-slate-900">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Send a Message</h3>
              
              {contactSubmitted ? (
                <div className="text-center py-10 space-y-3">
                  <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
                  <h4 className="font-bold text-slate-900 dark:text-white">Message Dispatched!</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Thanks for contacting TTI. Our admin staff will email you shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@gmail.com"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">I am a...</label>
                      <select
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700 text-xs"
                      >
                        <option value="Guest">Guest Visitor</option>
                        <option value="Student">Student / Applicant</option>
                        <option value="Employer">Employer / Recruiter</option>
                        <option value="Customer">Commercial Customer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Subject</label>
                      <input
                        type="text"
                        required
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="e.g. Admission Requirements"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Message Description</label>
                    <textarea
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      rows={4}
                      placeholder="Write your details here..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-700"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="bg-primary-700 text-white hover:bg-primary-600 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs shadow-md shadow-primary-700/10 hover:shadow-primary-700/20 transition-all flex items-center space-x-2"
                  >
                    <span>Send Message</span>
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>

            {/* Helpdesk Ticket submission */}
            <div className="glass rounded-3xl border border-slate-200/50 dark:border-slate-800/50 p-6 sm:p-8 shadow-xl bg-white dark:bg-slate-900">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Helpdesk Support Portal</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Students and customers can submit support tickets directly to the TTI registrar or developer team.
              </p>

              {ticketSubmitted ? (
                <div className="text-center py-8 space-y-3">
                  <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
                  <h4 className="font-bold text-slate-900 dark:text-white">Ticket Created!</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your ticket reference has been logged. We will update you in your dashboard.
                  </p>
                  <div className="inline-block text-[10px] text-primary-700 bg-primary-50 px-3 py-1 rounded-full font-bold">
                    Ref: {submittedTicketRef}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleTicketSubmit} className="space-y-4 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        value={ticketData.name}
                        onChange={(e) => setTicketData({ ...ticketData, name: e.target.value })}
                        placeholder="Abena Osei"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Ticket Priority</label>
                      <select
                        value={ticketData.priority}
                        onChange={(e) => setTicketData({ ...ticketData, priority: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none text-xs"
                      >
                        <option value="Low">Low (General Inquiry)</option>
                        <option value="Medium">Medium (Account/Course Issue)</option>
                        <option value="High">High (Payment/Admissions Issue)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Issue Details</label>
                    <textarea
                      required
                      value={ticketData.issue}
                      onChange={(e) => setTicketData({ ...ticketData, issue: e.target.value })}
                      rows={3}
                      placeholder="Describe the issue or error you encountered..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all"
                  >
                    File Helpdesk Ticket
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>

      </section>

      {/* FAQ Center */}
      <section className="bg-slate-50 dark:bg-slate-950 py-16 sm:py-24 border-t border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <HelpCircle className="h-10 w-10 text-primary-700 mx-auto" />
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Quick answers to common questions from students, recruiters, and commercial partners.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-5 shadow-sm cursor-pointer select-none"
                onClick={() => handleFAQToggle(idx)}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base leading-snug">{faq.q}</h4>
                  {openFAQ === idx ? <ChevronUp className="h-5 w-5 text-slate-400 shrink-0" /> : <ChevronDown className="h-5 w-5 text-slate-400 shrink-0" />}
                </div>
                
                {openFAQ === idx && (
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
