import useSiteSettings from '../hooks/useSiteSettings';
import { ShieldCheck, Target, Eye, Award, BookOpen, GraduationCap } from 'lucide-react';
import Photo from '../components/common/Photo';

export default function About() {
  const st = useSiteSettings();
  const awards = (st.awards || '').split('\n').filter(Boolean);

  const coreValues = (st.core_values ? st.core_values.split(',').map(v => v.trim()).filter(Boolean) : ['Excellence','Diversity','Diligence','Innovation','Teamwork','Sustainability']).map(title => ({ title, desc: '' }));

  return (
    <div className="relative min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Page Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="campus" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">About Tema Technical Institute</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Learn about TTI’s technical and vocational education, institutional services and student support.
          </p>
        </div>
      </section>

      {/* History & Mission */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Our History</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Technical and vocational education</p>
            <p className="text-slate-600 dark:text-slate-350 leading-relaxed text-sm sm:text-base">
              {st.about_history || 'Tema Technical Institute is a technical and vocational education institution in Tema, Ghana.'}
            </p>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">Today the Institute serves {st.stat_students || '3,700+'} students taught by {st.stat_staff || '160+'} staff across {st.stat_departments || '18'} departments — and this portal brings admissions, class marks, report cards, portfolios and jobs into one place.</p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-3 shadow-md bg-white dark:bg-slate-900">
              <div className="bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-400 p-2.5 rounded-xl w-fit">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Our Mission</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {st.mission}
              </p>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-3 shadow-md bg-white dark:bg-slate-900">
              <div className="bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-400 p-2.5 rounded-xl w-fit">
                <Eye className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Our Vision</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {st.vision}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-slate-50 dark:bg-slate-950 py-16 sm:py-24 border-y border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">What we stand for</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Our core values</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {coreValues.map((val, idx) => (
              <div key={idx} className="glass p-6 rounded-2xl border border-slate-200/30 dark:border-slate-800/30 bg-white dark:bg-slate-900 shadow-md space-y-3">
                <div className="flex items-center space-x-2 text-primary-700 dark:text-primary-400">
                  <ShieldCheck className="h-5 w-5" />
                  <h4 className="font-bold text-slate-900 dark:text-white text-base">{val.title}</h4>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Principal's message */}
      <section className="py-16 sm:py-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
        <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700">From the Principal</h2>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">“{st.principal_message}”</p>
      </section>

      {/* Awards */}
      {awards.length > 0 && (
        <section className="bg-slate-900 text-white py-16 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-400">Recognition</h2>
              <p className="text-3xl font-extrabold">Awards &amp; achievements</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-5">
              {awards.map((a) => (
                <div key={a} className="flex items-start gap-3 p-5 rounded-2xl bg-slate-800 border border-slate-700">
                  <Award className="h-6 w-6 text-primary-400 shrink-0" />
                  <p className="text-sm text-slate-200 leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
