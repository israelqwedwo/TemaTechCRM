import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ChevronDown, ChevronUp, ClipboardList, BookOpen, MessageCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import Photo from '../components/common/Photo';

export default function Admissions() {
  const [openFAQ, setOpenFAQ] = useState(null);
  const steps = [
    { title: 'Pick a programme', desc: 'Browse the programmes on the Courses page and choose the one that suits you.' },
    { title: 'Check the entry requirements', desc: 'Each programme lists what you need. The admissions office will confirm documents and dates with you.' },
    { title: 'Apply online', desc: 'Create a free account, open Apply for Admission and submit the form. You can follow the status of your application from your dashboard.' },
  ];
  const faqs = [
    { q: 'Where can I find the current programme list?', a: 'Use the Programmes & Courses page. Every programme and its courses are listed there.' },
    { q: 'What are the entry requirements?', a: 'Entry requirements can vary by programme and intake. Each programme page lists its requirements; the admissions office will confirm the details with you.' },
    { q: 'Do courses in this portal have school fees?', a: 'This TTI portal does not assign school fees to courses. If the institute confirms a specific authorized payment category, it should be handled separately and clearly identified.' },
    { q: 'Does creating a portal account mean I am admitted?', a: 'No. A portal account provides access to the features allowed for your account role. Admission must follow TTI’s official admissions process.' },
  ];

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="classroom" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]" />
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-primary-300">Admissions information</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Admissions & Entry Information</h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">Find out how to confirm programme details and follow TTI’s official application process.</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Before you apply</h2>
            <h3 className="text-3xl font-extrabold">Get the right information first</h3>
            <p className="text-sm text-slate-500 leading-relaxed">Choose a programme, create an account and apply online — the admissions office will guide you through the rest.</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register" className="btn-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">Apply online <ArrowRight className="h-4 w-4"/></Link>
              <Link to="/login" className="btn-glass inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">Have an account? Sign in</Link>
            </div>
            <Link to="/courses" className="inline-flex items-center gap-2 font-bold text-primary-700 dark:text-primary-300 hover:underline pt-1">View programmes <ArrowRight className="h-4 w-4"/></Link>
          </div>
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-xl font-extrabold mb-6">Suggested next steps</h3>
            <div className="space-y-6">{steps.map((step, index) => <div key={step.title} className="flex gap-4"><div className="h-10 w-10 shrink-0 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 flex items-center justify-center font-black">{index + 1}</div><div><h4 className="font-bold">{step.title}</h4><p className="text-sm text-slate-500 mt-1 leading-relaxed">{step.desc}</p></div></div>)}</div>
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800"><Link to="/contact" className="btn-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">Contact TTI <ArrowRight className="h-4 w-4"/></Link></div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-2"><HelpCircle className="h-8 w-8 text-primary-700 mx-auto"/><h3 className="text-2xl font-extrabold">Frequently asked questions</h3></div>
          <div className="space-y-3">{faqs.map((faq, index) => <div key={faq.q} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"><button type="button" className="w-full flex items-center justify-between gap-4 text-left" aria-expanded={openFAQ === index} onClick={() => setOpenFAQ(openFAQ === index ? null : index)}><span className="font-bold text-sm">{faq.q}</span>{openFAQ === index ? <ChevronUp className="h-5 w-5 text-slate-400 shrink-0"/> : <ChevronDown className="h-5 w-5 text-slate-400 shrink-0"/>}</button>{openFAQ === index && <p className="text-sm text-slate-500 leading-relaxed mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">{faq.a}</p>}</div>)}</div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">{[[BookOpen,'Programme details','See every programme and course.'],[ClipboardList,'Application process','Apply online in a few minutes.'],[ShieldCheck,'Track your application','See your admission status from your own dashboard.']].map(([Icon,title,description]) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-200"><Icon className="h-5 w-5 text-primary-700"/><h4 className="font-bold mt-3">{title}</h4><p className="text-sm text-slate-500 mt-1">{description}</p></div>)}</div>
      </section>
    </div>
  );
}
