import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, ArrowRight, BookOpen, GraduationCap, Award, Wrench, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { mockCourses } from '../services/mockData';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.posts.getPublic().then(({ posts: p }) => setPosts(p.slice(0, 3))).catch(() => {});
    api.dashboard.getPublic().then(({ settings: s }) => setSettings(s)).catch(() => {});
  }, []);

  const siteName = settings.site_name || 'Tema Technical Institute';
  const tagline = settings.site_tagline || 'Pioneering Technical & Vocational Excellence';

  // Statistics Highlights
  const stats = [
    { value: '30+', label: 'Years of Training' },
    { value: '10,000+', label: 'Graduated Alumni' },
    { value: '10', label: 'Specialized Trades' },
    { value: '95%', label: 'Employment Rate' }
  ];

  return (
    <div className="relative min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* 1. Hero Section */}
      <section className="relative py-20 lg:py-28 overflow-hidden px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto hero-gradient">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center space-x-2 bg-primary-100 dark:bg-primary-950/50 text-primary-850 dark:text-primary-300 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="h-4 w-4 text-primary-700" />
              <span>Accredited CTVET / NVTI Centre</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
              {siteName}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-350 max-w-lg leading-relaxed">
              {tagline}. Empowering Ghanaian youth through hands-on technical skills. Hire our student technical teams or enroll in our verified trade certifications.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/courses"
                className="bg-primary-700 text-white font-bold px-6 py-4 rounded-2xl hover:bg-primary-600 shadow-xl shadow-primary-700/20 transition-all flex items-center space-x-2 text-sm uppercase tracking-wider"
              >
                <span>Explore Courses</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="border border-slate-300 dark:border-slate-700 font-bold px-6 py-4 rounded-2xl hover:bg-white/50 dark:hover:bg-slate-900/50 transition-all text-sm uppercase tracking-wider"
              >
                Book Service Team
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              { icon: BookOpen, label: '10 Departments', desc: 'From Construction to Graphic Design' },
              { icon: Users, label: 'Verified Portfolios', desc: 'Recruit graduates directly' },
              { icon: Wrench, label: 'Trade Marketplace', desc: 'Instructor-supervised contracting' },
              { icon: Award, label: 'Accredited Exams', desc: 'CTVET and NVTI Grade I & II' },
            ].map((item, i) => (
              <div key={i} className="glass-card p-5">
                <item.icon className="h-6 w-6 text-primary-700 mb-3" />
                <h3 className="font-extrabold text-sm">{item.label}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-normal">{item.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 2. Technical & Vocational Education Focus */}
      <section className="bg-slate-900 text-white py-16 sm:py-20 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-400">Educational Focus</h2>
              <h3 className="text-3xl font-extrabold tracking-tight">"Doing is Understanding"</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Tema Technical Institute bridges academic theory and industrial application. Our workshop-first pedagogy places students directly on construction blocks, wiring panels, and machining yards under certified master trade guidance.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-300">
              <div className="flex items-start space-x-3 p-4 bg-slate-850 rounded-2xl border border-slate-800">
                <CheckCircle className="h-5 w-5 text-primary-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-sm">Industrial Harbour Synergy</h4>
                  <p className="text-[11px] text-slate-450 mt-1">Our proximity to the Tema Harbour allows direct placement and projects with maritime, engineering, and manufacturing workshops.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-4 bg-slate-850 rounded-2xl border border-slate-800">
                <CheckCircle className="h-5 w-5 text-primary-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-sm">Supervised Service Marketplace</h4>
                  <p className="text-[11px] text-slate-450 mt-1">Students execute actual commercial building and wiring contracts, generating funds for school stipends and tools.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Student Success Highlights (Stats) */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          {stats.map((stat, idx) => (
            <div key={idx} className="glass-card py-8 border border-slate-200/50 dark:border-slate-800/50">
              <p className="text-3xl sm:text-4xl font-extrabold text-primary-700 dark:text-primary-400">{stat.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-450 mt-2 font-bold uppercase tracking-wider">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Featured Departments & Services */}
      <section className="bg-slate-50 dark:bg-slate-950 py-16 sm:py-24 border-y border-slate-200/30 dark:border-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">Specialized Streams</h2>
            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">Featured Trade Departments</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs">Accredited vocational programs featuring instructor-supervised commercial services.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {mockCourses.slice(0, 3).map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-md hover:shadow-lg transition-shadow flex flex-col justify-between group">
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <img src={c.image} alt={c.title} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-350" />
                </div>
                <div className="p-6 space-y-4">
                  <span className="text-[9px] font-bold uppercase tracking-widest bg-primary-50 dark:bg-primary-950/40 text-primary-800 dark:text-primary-300 px-2.5 py-0.5 rounded-full">{c.category}</span>
                  <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">{c.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">{c.description}</p>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-850 p-6 pt-4 flex justify-between items-center text-xs">
                  <Link to={`/services/${c.id}`} className="font-bold text-primary-700 hover:underline">View Service Marketplace →</Link>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link to="/courses" className="inline-flex items-center space-x-1 text-sm font-bold text-primary-750 hover:underline">
              <span>View All 10 Departments & Commercial Services</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Latest News / Blog Section */}
      {posts.length > 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="flex items-end justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-xs uppercase font-bold tracking-widest text-primary-700 dark:text-primary-400">TTI News & Events</h2>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">Latest Announcements</h3>
            </div>
            <Link to="/blog" className="text-xs text-primary-750 font-bold hover:underline flex items-center space-x-1 shrink-0">
              <span>View all news</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link key={post.id} to={`/blog/${post.slug}`} className="glass-card hover:shadow-lg transition-all group flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-primary-600">{post.category_name}</span>
                  <h3 className="font-bold text-lg mt-2 group-hover:text-primary-700 transition-colors">{post.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-3">{post.excerpt}</p>
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-4 pt-4 border-t border-slate-100 dark:border-slate-850">
                  <span>By {post.author_name}</span>
                  <span>{new Date(post.published_at).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Call-To-Action Admissions & Service Requests */}
      <section className="bg-slate-900 text-white py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(14,131,230,0.15),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto text-center px-4 relative z-10 space-y-6">
          <h2 className="text-xs uppercase font-bold tracking-widest text-primary-400">Start Your Journey</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Join the Leading Centre of Technical Excellence</h3>
          <p className="text-slate-450 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Apply online for the upcoming academic semester, or request an instructor-supervised student technical team to execute work at your site.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              to="/admissions"
              className="bg-primary-700 text-white font-bold px-6 py-4 rounded-xl hover:bg-primary-600 shadow-md transition-all text-xs uppercase tracking-wider"
            >
              Admissions Portal
            </Link>
            <Link
              to="/contact"
              className="bg-slate-850 hover:bg-slate-800 text-white font-bold px-6 py-4 rounded-xl border border-slate-800 transition-all text-xs uppercase tracking-wider"
            >
              Request Service Quote
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
