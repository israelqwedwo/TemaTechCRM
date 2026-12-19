import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { api } from '../services/api';
import { getArticlePhoto } from '../config/images';
import Photo from '../components/common/Photo';

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.posts.getPublic()
      .then(({ posts: p }) => setPosts(p))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = posts.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.excerpt?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50"><section className="relative isolate overflow-hidden bg-primary-950 text-white py-16 sm:py-24"><Photo slot="story" eager className="absolute inset-0 size-full opacity-55" /><div aria-hidden className="absolute inset-0 z-10 bg-gradient-to-r from-primary-950/95 via-primary-950/75 to-primary-950/35" /><div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><span className="text-xs uppercase tracking-[0.2em] font-bold text-accent-300">From the TTI community</span><h1 className="mt-3 text-4xl sm:text-6xl font-extrabold tracking-tight">News, stories &amp; events</h1><p className="mt-4 max-w-2xl text-lg text-white/85">The people, achievements and moments shaping technical education in Ghana.</p></div></section><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 space-y-2">
        <span className="eyebrow-premium"><FileText className="h-4 w-4" /> TTI Newsroom</span>
        
        <p className="text-slate-500">Announcements, achievements and stories from Tema Technical Institute.</p>
      </div>

      <div className="relative mb-8 max-w-md">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search posts..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400" />
      </div>

      {loading ? <p className="text-slate-500 animate-pulse">Loading posts...</p> : filtered.length === 0 ? <p className="text-slate-500">No posts found.</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((post) => {
            const fallback = getArticlePhoto(post);
            return (
              <Link key={post.id} to={`/blog/${post.slug}`} className="glass-card hover:shadow-lg transition-all group overflow-hidden p-0 flex flex-col">
                <div className="relative overflow-hidden">
                  <img src={post.featured_image || fallback.src} alt={post.title} title={!post.featured_image ? `Photo: ${fallback.credit}` : post.title} loading="lazy" onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = "1"; e.currentTarget.src = fallback.src; } else { e.currentTarget.style.visibility = "hidden"; } }} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" />
                  {!post.featured_image && <a href={fallback.creditUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="absolute bottom-2 right-3 rounded bg-black/60 px-2 py-1 text-[9px] text-white">Photo: {fallback.credit}</a>}
                </div>
                <div className="p-6 flex flex-col flex-grow justify-between">
                  <div>
                    <span className="inline-block bg-primary-50 text-primary-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide">{post.category_name || 'General'}</span>
                    <h2 className="font-bold text-xl mt-2 group-hover:text-primary-700 transition-colors">{post.title}</h2>
                    <p className="text-sm text-slate-500 mt-2 line-clamp-3">{post.excerpt}</p>
                  </div>
                  <div className="flex items-center justify-between mt-6 text-xs text-slate-400 border-t border-slate-100 dark:border-slate-850 pt-3">
                    <span>{post.author_name}</span>
                    <span>{post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div></div>
  );
}
