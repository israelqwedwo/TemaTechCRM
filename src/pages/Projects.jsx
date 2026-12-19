import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Hammer, Cpu, Cog, Scissors, HardDrive, FolderOpen, RefreshCw, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import Photo from '../components/common/Photo';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProjects = async () => {
    setLoading(true); setError('');
    try {
      const { portfolios = [] } = await api.portfolios.getPublic();
      setProjects(portfolios.flatMap(portfolio => (portfolio.projects || []).map(project => ({
        ...project,
        portfolioName: portfolio.name,
        category: portfolio.trade || 'Technical project',
        skillsUsed: Array.isArray(portfolio.skills) ? portfolio.skills : [],
      }))));
    } catch (err) {
      setError(err.message || 'Project records could not be loaded.');
      setProjects([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadProjects(); }, []);
  const categories = useMemo(() => ['All', ...new Set(projects.map(project => project.category).filter(Boolean))], [projects]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter(project => {
      const matchesSearch = `${project.title || ''} ${project.description || ''} ${project.portfolioName || ''} ${project.category || ''}`.toLowerCase().includes(query);
      return matchesSearch && (selectedCat === 'All' || project.category === selectedCat);
    });
  }, [projects, search, selectedCat]);

  const getCategoryIcon = (category = '') => {
    const value = category.toLowerCase();
    if (value.includes('electrical') || value.includes('power')) return Cpu;
    if (value.includes('mechanical') || value.includes('automotive')) return Cog;
    if (value.includes('fashion') || value.includes('textile')) return Scissors;
    if (value.includes('ict') || value.includes('computer') || value.includes('network')) return HardDrive;
    return Hammer;
  };

  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <section className="bg-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <Photo slot="welding" className="absolute inset-0 h-full w-full opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,131,230,0.2),transparent_50%)]" />
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4"><h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Student & Graduate Projects</h1><p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">Explore projects recorded in portfolio profiles. Only records stored in the portal appear here; TTI should verify project ownership and outcomes before using them as official case studies.</p></div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4"><div className="relative w-full lg:max-w-md"><Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400"/><input type="search" aria-label="Search projects" placeholder="Search project records…" value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-700/50 shadow-sm"/></div><div className="flex flex-wrap items-center justify-center gap-2">{categories.map(cat=><button key={cat} onClick={()=>setSelectedCat(cat)} className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${selectedCat===cat?'bg-primary-700 text-white shadow-md':'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'}`}>{cat}</button>)}</div></div>
        {loading ? <div className="glass-card p-10 text-center text-sm text-slate-500">Loading project records…</div> : error ? <div className="glass-card p-8 text-center space-y-3"><p className="font-bold">Projects could not be loaded.</p><p className="text-sm text-slate-500">{error}</p><button onClick={loadProjects} className="inline-flex items-center gap-2 rounded-xl bg-primary-700 px-4 py-2 text-sm font-bold text-white"><RefreshCw className="h-4 w-4"/> Try again</button></div> : filtered.length ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">{filtered.map(project=>{const IconComponent=getCategoryIcon(project.category);return <article key={project.id} className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm flex flex-col">{project.image ? <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-950"><img src={project.image} alt={project.title || 'Project'} className="w-full h-full object-cover" loading="lazy"/></div> : <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-950 overflow-hidden"><Photo slot={/fashion|tailor|sew/i.test(project.category || '') ? 'fashion' : /elect|solar|computer|electronics/i.test(project.category || '') ? 'electrical' : /wood|carpent|furniture/i.test(project.category || '') ? 'carpentry' : /weld|metal|fabricat/i.test(project.category || '') ? 'welding' : 'trade'} className="w-full h-full" alt={`Student project in ${project.category || 'technical training'}`} /></div>}<div className="p-6 space-y-3 flex-1"><span className="text-[10px] font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300">{project.category}</span><h2 className="text-lg font-extrabold">{project.title || 'Untitled project'}</h2><p className="text-sm text-slate-500 leading-relaxed">{project.description || 'No project description has been added.'}</p><p className="text-xs text-slate-500">Portfolio: <span className="font-bold text-slate-700 dark:text-slate-300">{project.portfolioName || 'Not recorded'}</span></p></div></article>})}</div> : <div className="max-w-3xl mx-auto glass-card p-8 sm:p-10 text-center space-y-4"><div className="mx-auto h-14 w-14 rounded-2xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center"><FolderOpen className="h-7 w-7 text-primary-700 dark:text-primary-300"/></div><h2 className="text-xl font-extrabold">No project records available</h2><p className="text-sm text-slate-500 leading-relaxed">Project examples will appear when students or graduates add them to their portfolios. This page does not invent project titles, staff names or impact figures.</p><Link to="/portfolios" className="inline-flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-bold text-white">View portfolio directory <ArrowRight className="h-4 w-4"/></Link></div>}
      </section>
    </div>
  );
}
