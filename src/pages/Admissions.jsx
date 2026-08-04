import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ChevronDown, ChevronUp, GraduationCap, ClipboardList, BookOpen, Clock } from 'lucide-react';
import { mockCourses } from '../services/mockData';

export default function Admissions() {
  const [openFAQ, setOpenFAQ] = useState(null);

  const steps = [
    { title: 'Create Portal Account', desc: 'Register as a subscriber on our TTI Ecosystem platform. An automated email with your portal credentials will be generated.' },
    { title: 'Fill Application Forms', desc: 'Access the student dashboard, navigate to "My Application", and enter your trade choices and personal information.' },
    { title: 'Upload Academic Records', desc: 'Upload your BECE results slip, WASSCE transcript, or vocational training credentials directly in PDF/JPEG format.' },
    { title: 'Entrance Interview', desc: 'The TTI registrar will schedule a practical entrance interview at our Tema Community 1 campus to evaluate trade aptitude.' }
  ];

  const faqs = [
    {
      q: 'What certificate will I receive upon graduation?',
      a: 'Depending on the track, graduates receive National Vocational Training Institute (NVTI) Grade I & II certificates, Commission for Technical and Vocational Education Training (CTVET) Certificates, or Ghana Education Service (GES) technical diplomas.'
    },
    {
      q: 'Can I apply if I do not have a BECE or WASSCE certificate?',
      a: 'Yes. TTI supports an adult apprenticeship stream and practical trade entry for applicants with verified work experience. You will be scheduled for a trade aptitude test.'
    },
    {
      q: 'What is the fee structure for courses?',
      a: 'Fees average between GHS 1,600 and GHS 2,200 per term. This fee covers workshop material fees, safety equipment hire, and campus library fees.'
    },
    {
      q: 'Is hostel accommodation available on campus?',
      a: 'We offer limited residential boarding facilities for engineering and creative arts students. Most students reside locally in the Tema Harbour and Community areas.'
    }
  ];

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Admissions & Entry Requirements</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Apply online for accredited technical and vocational programs at Tema Technical Institute.
          </p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">
        
        {/* Requirements and Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Prerequisites</h2>
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">Admissions Standards</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                TTI maintains high standards of practical training. Entrance is audit-based depending on certificates and practical tests.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-start space-x-4 p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm">
                <GraduationCap className="h-6 w-6 text-primary-700 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">3-Year CTVET Certificate</h4>
                  <p className="text-xs text-slate-500 mt-1">Requires BECE or WASSCE results with passes in English, Mathematics, and Integrated Science.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm">
                <ClipboardList className="h-6 w-6 text-primary-700 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">2-Year Practical Trade Certificate</h4>
                  <p className="text-xs text-slate-500 mt-1">Requires BECE Certificate or verified informal trade training (apprenticeships).</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm">
                <BookOpen className="h-6 w-6 text-primary-700 mt-1 shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Entrance Interview Assessment</h4>
                  <p className="text-xs text-slate-500 mt-1">All qualified candidates undergo a basic safety awareness and trade orientation interview.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Process Timeline */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Application Steps</h3>
            
            <div className="space-y-6 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
              {steps.map((st, idx) => (
                <div key={idx} className="relative flex items-start space-x-4">
                  <div className="absolute left-[-22px] top-1.5 h-3.5 w-3.5 rounded-full bg-primary-700 border-4 border-white dark:border-slate-900"></div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">Step {idx + 1}: {st.title}</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{st.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Link
                to="/register"
                className="bg-primary-700 text-white font-bold px-6 py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg hover:bg-primary-600 transition-all"
              >
                Start Online Application
              </Link>
            </div>
          </div>

        </div>

        {/* Program durations list */}
        <div className="space-y-6">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">Academic Program Streams</h3>
            <p className="text-slate-500 text-xs">Verify program duration and term tuition for each trade.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockCourses.map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/50 p-5 rounded-2xl shadow-sm space-y-4">
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 px-2 py-0.5 rounded">
                    {c.category.split(' ')[0]}
                  </span>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-1.5">{c.title}</h4>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-500">
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4 text-primary-555" />
                    <span>{c.duration}</span>
                  </div>
                  <div>
                    <span>GHS {c.fees} / Term</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Admissions FAQs */}
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="text-center space-y-2">
            <HelpCircle className="h-8 w-8 text-primary-700 mx-auto" />
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">Admissions FAQ</h3>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-5 shadow-sm cursor-pointer select-none"
                onClick={() => setOpenFAQ(openFAQ === idx ? null : idx)}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">{faq.q}</h4>
                  {openFAQ === idx ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                </div>
                {openFAQ === idx && (
                  <p className="text-xs text-slate-550 dark:text-slate-400 leading-relaxed mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">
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
