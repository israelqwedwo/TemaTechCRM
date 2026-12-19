import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, GraduationCap, ArrowRight, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { getProgramPhoto, PHOTOS } from '../config/images';
import Photo from '../components/common/Photo';

export default function Courses() {
  const [programs, setPrograms] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPrograms = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.academic.getPrograms();
      setPrograms((result.programs || []).map(program => ({
        ...program,
        courses: Array.isArray(program.courses) ? program.courses : [],
      })));
    } catch (err) {
      setError(err.message || 'Programme information could not be loaded.');
      setPrograms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPrograms(); }, []);

  const filteredPrograms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return programs;
    return programs.filter(program => `${program.name || ''} ${program.code || ''} ${program.description || ''} ${program.courses.map(course => `${course.name || ''} ${course.code || ''}`).join(' ')}`.toLowerCase().includes(query));
  }, [programs, searchQuery]);

  const courseCount = filteredPrograms.reduce((sum, program) => sum + program.courses.length, 0);

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <section className="relative isolate overflow-hidden bg-primary-950 text-white pt-32 pb-16 sm:pt-40 sm:pb-20"><Photo slot="campus" eager className="absolute inset-0 size-full opacity-45" /><div aria-hidden className="absolute inset-0 z-10 bg-gradient-to-r from-primary-950/95 via-primary-950/75 to-primary-950/40" />
        <div aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="max-w-5xl mx-auto px-4 relative z-20 space-y-4">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">Programmes</h1>
          <p className="text-white/75 max-w-2xl text-lg leading-relaxed">Every technical and vocational programme at Tema Technical Institute. Ask the school office about entry requirements, duration and fees for the one you like.</p>
        </div>
      </section>
      <div aria-hidden className="edge-arches text-slate-50 -mt-9 relative z-10" />

      <section className="bg-slate-50 max-w-none"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        <div className="relative w-full lg:max-w-xl mx-auto">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input type="search" aria-label="Search programmes and courses" placeholder="Search programmes or course names…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-700/50 shadow-sm" />
        </div>

        {loading ? <div className="glass-card p-10 text-center text-sm text-slate-500">Loading TTI programme catalogue…</div> : error ? (
          <div className="glass-card p-8 text-center space-y-3"><p className="font-bold">Programme information could not be loaded.</p><p className="text-sm text-slate-500">{error}</p><button onClick={loadPrograms} className="btn-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold"><RefreshCw className="h-4 w-4"/> Try again</button></div>
        ) : filteredPrograms.length ? (
          <>
            <p className="text-xs text-slate-500 text-center">{filteredPrograms.length} programme{filteredPrograms.length === 1 ? '' : 's'} · {courseCount} course{courseCount === 1 ? '' : 's'}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredPrograms.map(program => {
                const image = getProgramPhoto(program);
                return (
                  <article key={program.id} className="group overflow-hidden bg-white border border-slate-200/70 rounded-3xl shadow-sm flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:border-primary-200">
                    <div className="relative h-48 overflow-hidden bg-primary-950">
                      <img src={image.src} alt={image.alt} loading="lazy" decoding="async" onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = "1"; e.currentTarget.src = PHOTOS.student.src; } else { e.currentTarget.style.visibility = "hidden"; } }} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-primary-950/65 via-transparent to-transparent" />
                      {program.category && <span className="absolute bottom-4 left-5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-primary-900">{program.category}</span>}
                    </div>
                    <div className="p-6 flex flex-col gap-4 flex-1">
                      <div><h2 className="text-lg font-extrabold">{program.name}</h2>{program.description && <p className="text-sm text-slate-500 mt-3">{program.description}</p>}</div>
                      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                        <p className="text-xs font-bold text-slate-400 mb-2">Courses</p>
                        {program.courses.length ? <ul className="space-y-2">{program.courses.map(course => <li key={course.id} className="flex items-start gap-2 text-sm"><BookOpen className="h-4 w-4 mt-0.5 text-primary-600 shrink-0"/><span>{course.code ? `${course.code} — ` : ''}{course.name}</span></li>)}</ul> : <p className="text-sm text-slate-500">The course list for this programme will be published by the school.</p>}
                      </div>
                      <div className="mt-auto pt-2"><Link to="/contact" className="inline-flex items-center gap-2 text-sm font-bold text-primary-700 dark:text-primary-300 hover:underline">Ask about this programme <ArrowRight className="h-4 w-4"/></Link></div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div className="max-w-3xl mx-auto glass-card p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center"><BookOpen className="h-7 w-7 text-primary-700 dark:text-primary-300"/></div>
            <h2 className="text-xl font-extrabold">TTI programme information</h2>
            <p className="text-sm leading-relaxed text-slate-500">No programmes match your search. Try a different word, or contact the school office.</p>
            <Link to="/contact" className="btn-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">Contact TTI <ArrowRight className="h-4 w-4"/></Link>
          </div>
        )}
      </div></section>
    </div>
  );
}
