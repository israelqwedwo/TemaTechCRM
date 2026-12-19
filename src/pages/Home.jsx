import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Wrench, Briefcase, LogIn, MapPin, Landmark, Hammer } from 'lucide-react';
import { api } from '../services/api';
import useSiteSettings from '../hooks/useSiteSettings';
import useReveal from '../hooks/useReveal';
import Photo from '../components/common/Photo';

/** A curved edge in the colour of the section below it (sits on the section above). */
function Sweep({ flip = false, className = 'text-primary-950' }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 90" preserveAspectRatio="none" className={`block w-full h-12 sm:h-20 fill-current ${className} ${flip ? '-scale-x-100' : ''}`}>
      <path d="M0 90V70C380 -10 900 -10 1440 62V90Z" />
    </svg>
  );
}

const newsPhotoSlot = (post) => { const t = `${post.category_name || ''} ${post.title || ''}`.toLowerCase(); return /fashion|tailor|sew/.test(t) ? 'fashion' : /elect|solar|technology/.test(t) ? 'electrical' : /weld|metal|fabricat/.test(t) ? 'welding' : /wood|carpent|furniture/.test(t) ? 'carpentry' : 'classroom'; };

const FEATURED = [
  { slot: 'welding', match: /welding/i, fallbackTitle: 'Welding and Fabrication' },
  { slot: 'electrical', match: /electrical/i, fallbackTitle: 'Electrical Installation Work' },
  { slot: 'fashion', match: /fashion/i, fallbackTitle: 'Fashion and Design' },
];

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [programs, setPrograms] = useState([]);
  const settings = useSiteSettings();
  useReveal(`${posts.length}-${programs.length}`);

  useEffect(() => {
    api.posts.getPublic().then(({ posts: p }) => setPosts(p.slice(0, 3))).catch(() => {});
    api.academic.getPrograms().then(({ programs: p = [] }) => setPrograms(p)).catch(() => {});
  }, []);

  const real = programs.filter((p) => String(p.code).startsWith('TTI-'));
  const list = real.length ? real : programs;
  const levels = [...new Set(list.map((p) => p.category).filter(Boolean))];
  const sampleOn = settings.sample_mode === '1';
  const stats = sampleOn ? [] : [[settings.stat_students, 'Students'], [settings.stat_staff, 'Staff'], [settings.stat_departments, 'Departments']].filter(([v]) => v);

  return (
    <div className="text-slate-800">
      {/* ---------- Hero: the photo stays put, the page slides up over it ---------- */}
      <section className="hero-stage bg-primary-950" aria-label="Welcome">
        <Photo slot="hero" eager className="absolute inset-0 size-full" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-primary-950 via-primary-950/55 to-primary-950/30" />
        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-24 sm:pb-28 pt-28">
          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-10 items-end">
            <div className="text-white">
              <h1 className="text-[clamp(2.6rem,6.4vw,5.2rem)] font-extrabold leading-[0.98] tracking-tight animate-[fadeUp_.8s_ease_both]">
                {settings.hero_title || 'Skills that build Ghana'}
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/85 leading-relaxed animate-[fadeUp_.8s_.12s_ease_both]">
                {settings.hero_subtitle || 'Tema Technical Institute trains the electricians, welders, mechanics, designers and technicians that industry depends on.'}
              </p>
              <div className="mt-8 flex flex-wrap gap-3 animate-[fadeUp_.8s_.24s_ease_both]">
                <Link to="/admissions" className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-accent-500/30 hover:bg-accent-600">Apply now <ArrowRight className="h-4 w-4" /></Link>
                <Link to="/courses" className="inline-flex items-center rounded-lg border border-white/60 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/10">See programmes</Link>
              </div>
            </div>
            <dl className="border-l-2 border-accent-400 pl-6 text-white grid gap-5 animate-[fadeUp_.8s_.36s_ease_both]">
              <div className="flex gap-3"><Landmark className="h-5 w-5 mt-0.5 text-accent-300 shrink-0" /><div><dt className="text-xs text-white/70">Founded</dt><dd className="font-bold">1964, in Tema</dd></div></div>
              <div className="flex gap-3"><Hammer className="h-5 w-5 mt-0.5 text-accent-300 shrink-0" /><div><dt className="text-xs text-white/70">What we teach</dt><dd className="font-bold">Technical and vocational skills</dd></div></div>
              <div className="flex gap-3"><MapPin className="h-5 w-5 mt-0.5 text-accent-300 shrink-0" /><div><dt className="text-xs text-white/70">Find us</dt><dd className="font-bold">Heavy Industrial Area, Tema</dd></div></div>
            </dl>
          </div>
        </div>
      </section>

      {/* ---------- Everything below slides over the hero ---------- */}
      <div className="hero-cover">
        
        {/* Programmes */}
        <section className="bg-slate-50 pt-16 pb-20 sm:pb-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="reveal max-w-2xl">
              <h2 className="text-3xl sm:text-5xl font-extrabold text-primary-900 leading-tight">Learn a trade. Build a career.</h2>
              <p className="mt-4 text-lg text-slate-600">Choose from {list.length || 'our'} technical and vocational programmes, taught in real workshops by experienced instructors.</p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {FEATURED.map((f, i) => {
                const prog = list.find((p) => f.match.test(p.name));
                return (
                  <Link to="/courses" key={f.slot} className={`reveal group relative overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200`} style={{ transitionDelay: `${i * 90}ms` }}>
                    <div className="overflow-hidden"><Photo slot={f.slot} className="h-72 w-full transition-transform duration-700 group-hover:scale-105" /></div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500">{prog?.category || 'Programme'}</p>
                      <h3 className="text-lg font-bold text-primary-900">{prog?.name || f.fallbackTitle}</h3>
                    </div>
                  </Link>
                );
              })}
            </div>

            {list.length > 0 && (
              <div className="reveal mt-12 grid gap-8 md:grid-cols-2">
                {levels.map((lv) => (
                  <div key={lv}>
                    <h3 className="text-sm font-bold text-primary-700 mb-3">{lv}</h3>
                    <ul className="flex flex-wrap gap-2">
                      {list.filter((p) => p.category === lv).map((p) => <li key={p.id}><Link to="/courses" className="inline-block rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 hover:border-primary-400 hover:text-primary-800 transition-colors">{p.name}</Link></li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <Link to="/courses" className="reveal mt-10 inline-flex items-center gap-2 text-sm font-bold text-primary-700 hover:text-primary-900">See all programmes <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </section>

        {/* Story */}
        <section className="bg-primary-950 text-white">
          <div className="bg-slate-50"><Sweep className="text-primary-950" /></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <figure className="reveal">
              <Photo slot="story" className="h-[26rem] w-full rounded-lg" />
              <figcaption className="mt-3 text-sm text-white/60">Trainees at work in the workshops, Heavy Industrial Area, Tema.</figcaption>
            </figure>
            <div className="reveal">
              <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight">Training Ghana’s technicians for more than 60 years</h2>
              <p className="mt-5 text-lg text-white/80 leading-relaxed">We began in 1964 as a training centre for the textile industry, set up with technical aid from the Japanese Government. Since then we have added tailoring, photography, engineering, plumbing, catering and more.</p>
              <p className="mt-4 text-white/70 leading-relaxed">Our vision is to be among the best technical training institutions in Ghana, using motivated trainers and appropriate technology to meet industry’s needs and support self-employment.</p>
              <Link to="/about" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-primary-900 hover:bg-accent-300">Read our story <ArrowRight className="h-4 w-4" /></Link>
              {stats.length > 0 && <dl className="mt-10 grid grid-cols-3 gap-4">{stats.map(([v, l]) => <div key={l}><dd className="text-3xl font-extrabold text-accent-300">{v}</dd><dt className="text-xs text-white/60">{l}</dt></div>)}</dl>}
            </div>
          </div>
        </section>

        {/* Paths */}
        <section className="bg-slate-50 py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="reveal text-3xl sm:text-4xl font-extrabold text-primary-900">Where do you want to start?</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                [GraduationCap, 'I want to study here', 'See what you need, apply online and track your application.', '/admissions', 'Start an application'],
                [LogIn, 'I’m already a member', 'Students, graduates, employers and staff sign in to their own portal.', '/login', 'Sign in'],
                [Briefcase, 'I’m hiring', 'Browse verified graduate portfolios and post jobs for free.', '/employer', 'Find graduates'],
              ].map(([I, t, d, to, cta], i) => (
                <Link key={t} to={to} className="reveal group rounded-3xl bg-white p-7 border border-slate-200 hover:border-primary-300 hover:shadow-xl hover:-translate-y-1 transition-all" style={{ transitionDelay: `${i * 90}ms` }}>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-100 text-primary-700 group-hover:bg-accent-500 group-hover:text-white transition-colors"><I className="h-6 w-6" /></span>
                  <h3 className="mt-5 text-xl font-extrabold text-primary-900">{t}</h3>
                  <p className="mt-2 text-slate-600">{d}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary-700">{cta} <ArrowRight className="h-4 w-4" /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* News */}
        {posts.length > 0 && (
          <section className="bg-white pb-20 sm:pb-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-primary-900 pt-16">News and events</h2>
                <Link to="/blog" className="text-sm font-bold text-primary-700 hover:underline shrink-0">All news</Link>
              </div>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {posts.map((post) => (
                  <Link key={post.id} to={`/blog/${post.slug}`} className="reveal group">
                    <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden mb-4">{post.featured_image ? <img src={post.featured_image} alt={post.title} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <Photo slot={newsPhotoSlot(post)} className="h-full w-full group-hover:scale-105 transition-transform duration-500" alt={`Ghanaian school news: ${post.title}`} />}</div>
                    <p className="text-xs font-bold text-accent-600">{post.category_name}</p>
                    <h3 className="mt-1 text-lg font-extrabold text-slate-900 group-hover:text-primary-700">{post.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2">{post.excerpt}</p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Hire + shop */}
        <section className="bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid gap-6 md:grid-cols-2">
            <Link to="/hire" className="reveal group relative overflow-hidden rounded-[2rem] bg-primary-950 p-8 sm:p-10 text-white transition-transform hover:-translate-y-1"><Photo slot="welding" className="absolute inset-0 h-full w-full opacity-25 transition-transform duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-r from-primary-950 via-primary-950/90 to-primary-950/50" /><div className="relative z-10">
              <Wrench className="h-8 w-8 text-accent-300" />
              <h2 className="mt-4 text-3xl font-extrabold leading-tight">Need an artisan for a job?</h2>
              <p className="mt-3 text-white/75">Welders, electricians, carpenters, plumbers and tailors trained here. Tell us the job and we call you with a price.</p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-500 px-6 py-3 text-sm font-bold">Hire an artisan</span></div>
            </Link>
            <Link to="/shop" className="reveal group relative overflow-hidden rounded-[2rem] bg-accent-300/40 p-8 sm:p-10 text-primary-950 transition-transform hover:-translate-y-1"><Photo slot="fashion" className="absolute inset-0 h-full w-full opacity-25 transition-transform duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/40" /><div className="relative z-10">
              <h2 className="text-3xl font-extrabold leading-tight">Buy things made by our students</h2>
              <p className="mt-3 text-primary-950/75">Furniture, clothes, metalwork and more. Message the maker directly to order.</p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-950 px-6 py-3 text-sm font-bold text-white">Visit the shop</span></div>
            </Link>
          </div>
        </section>

        {/* Closing call */}
        <section className="bg-primary-950 text-white">
          <div className="bg-white"><Sweep flip className="text-primary-950" /></div>
          <div className="max-w-3xl mx-auto px-4 text-center pb-20 sm:pb-24">
            <Wrench className="mx-auto h-9 w-9 text-accent-300" />
            <h2 className="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">Ready to learn a skill that pays?</h2>
            <p className="mt-4 text-lg text-white/75">Applications are online. It takes about ten minutes.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/admissions" className="rounded-full bg-accent-500 px-8 py-3.5 text-sm font-bold hover:bg-accent-600">Apply now</Link>
              <Link to="/contact" className="rounded-lg border border-white/50 px-8 py-3.5 text-sm font-bold hover:bg-white/10">Ask us a question</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
