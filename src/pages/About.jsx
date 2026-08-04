import { ShieldCheck, Target, Eye, Award, BookOpen, GraduationCap } from 'lucide-react';

export default function About() {
  const leadership = [
    {
      name: 'Mr. Albert Kobina Mensah',
      role: 'Principal / Director of Studies',
      image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Albert',
      bio: 'Over 25 years of educational administration and technical training management across West Africa.'
    },
    {
      name: 'Mrs. Faustina Agyeiwaa',
      role: 'Registrar / Academic Counselor',
      image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Faustina',
      bio: 'Dedicated to student placement, admissions counseling, and industry-institution collaboration.'
    },
    {
      name: 'Mr. Isaac Cudjoe',
      role: 'Head of Engineering & Fabrications',
      image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Isaac',
      bio: 'Master welder and structural fabrication engineer with 15 years of industry project experience.'
    },
    {
      name: 'Mrs. Beatrice Osei',
      role: 'Head of Creative Arts & Fashion',
      image: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Beatrice',
      bio: 'Award-winning pattern draftsman and textile consultant specializing in traditional wax styling.'
    }
  ];

  const coreValues = [
    { title: 'Practical Competence', desc: 'We value hands-on ability above theoretical concepts. Doing is understanding.' },
    { title: 'Safety & Integrity', desc: 'All workshop activities adhere to international safety protocols and professional honesty.' },
    { title: 'Community Service', desc: 'Providing commercial-grade technical support to our local community builds social value.' },
    { title: 'Employment Readiness', desc: 'We design our curricula to align with real job placement, matching employer expectations.' }
  ];

  return (
    <div className="relative min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* Page Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">About Tema Technical Institute</h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Empowering Ghanaian youth through state-of-the-art technical skills and hands-on vocational training since 1994.
          </p>
        </div>
      </section>

      {/* History & Mission */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Our History</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Three Decades of Vocational Excellence</p>
            <p className="text-slate-600 dark:text-slate-350 leading-relaxed text-sm sm:text-base">
              Tema Technical Institute (TTI) was founded in 1994 in the industrial heart of Tema to bridge the gap between academic theory and practical trades. Our proximity to the Tema Harbour and heavy industries allowed us to forge deep links with maritime, engineering, and fabrications workshops.
            </p>
            <p className="text-slate-600 dark:text-slate-350 leading-relaxed text-sm sm:text-base">
              Today, TTI has grown to support thousands of students across 10 specialized technical streams. Our digital ecosystem matches students with client service request tickets, allowing them to construct homes, design fashion lines, and install server networks before they graduate.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-3 shadow-md bg-white dark:bg-slate-900">
              <div className="bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-400 p-2.5 rounded-xl w-fit">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Our Mission</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                To deliver top-tier, practical, and demand-driven technical education that turns students into self-reliant, ethical, and industry-leading professionals.
              </p>
            </div>

            <div className="glass p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 space-y-3 shadow-md bg-white dark:bg-slate-900">
              <div className="bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-400 p-2.5 rounded-xl w-fit">
                <Eye className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Our Vision</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                To be the leading center of technical excellence in West Africa, uniting institutional training with commercial service marketplace solutions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-slate-50 dark:bg-slate-950 py-16 sm:py-24 border-y border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Foundational Pillars</h2>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Our Core Institutional Values</p>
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

      {/* Leadership Team */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Board & Staff</h2>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white">TTI Leadership Team</p>
          <p className="text-slate-500 dark:text-slate-400">
            Meet the instructors and administrators who drive the technical standards and curriculum of our institute.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {leadership.map((member, idx) => (
            <div key={idx} className="glass p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 shadow-md text-center flex flex-col items-center justify-between group hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
              <div className="space-y-4">
                <img
                  src={member.image}
                  alt={member.name}
                  className="h-24 w-24 rounded-full border-4 border-slate-100 dark:border-slate-850 shadow-inner group-hover:scale-105 transition-transform"
                />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">{member.name}</h4>
                  <p className="text-xs font-bold text-primary-700 dark:text-primary-400 uppercase tracking-wide">{member.role}</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 leading-relaxed italic">
                "{member.bio}"
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Accreditation & Quality Certifications */}
      <section className="bg-white dark:bg-slate-900 border-t border-slate-200/50 dark:border-slate-800/50 py-16 sm:py-20 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-center">
            <div className="space-y-4">
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Accreditations</h2>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white">Quality Training Standards</p>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                Our certification curriculum is audited and approved by national technical education councils, qualifying graduates for municipal, national, and international engineering projects.
              </p>
            </div>
            
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex items-start space-x-4 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20">
                <Award className="h-6 w-6 text-primary-700 dark:text-primary-400 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-950 dark:text-white text-sm">CTVET Ghana</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">Commission for Technical and Vocational Education Training Approved.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20">
                <GraduationCap className="h-6 w-6 text-primary-700 dark:text-primary-400 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-950 dark:text-white text-sm">NVTI Standards</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">National Vocational Training Institute certification programs.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20">
                <BookOpen className="h-6 w-6 text-primary-700 dark:text-primary-400 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-950 dark:text-white text-sm">GES Curriculum</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">Ghana Education Service curriculum compliance for technical streams.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
