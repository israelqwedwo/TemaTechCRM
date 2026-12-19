import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { api } from '../services/api';
import Photo from '../components/common/Photo';

const newsPhotoSlot = (post) => { const t = `${post.category_name || ''} ${post.title || ''}`.toLowerCase(); return /fashion|tailor|sew/.test(t) ? 'fashion' : /elect|solar|technology/.test(t) ? 'electrical' : /weld|metal|fabricat/.test(t) ? 'welding' : /wood|carpent|furniture/.test(t) ? 'carpentry' : 'classroom'; };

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

  const filtered = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.excerpt?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="relative mb-10 overflow-hidden rounded-3xl bg-primary-950 px-7 py-10 sm:px-10 sm:py-14 text-white"><Photo slot="classroom" className="absolute inset-0 h-full w-full opacity-30" /><div className="absolute inset-0 bg-gradient-to-r from-primary-950/95 via-primary-950/80 to-primary-950/45" /><div className="relative z-10 space-y-2">
        <span className="eyebrow-premium"><FileText className="h-4 w-4" /> TTI Newsroom</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">News &amp; Events</h1>
        <p className="text-white/80">Announcements, achievements and stories from Tema Technical Institute.</p>
      </div></div>

      <div className="relative mb-8 max-w-md">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search posts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400"
        />
      </div>

      {loading ? (
        <p className="text-slate-500 animate-pulse">Loading posts...</p>
      ) : filtered.length === 0 ? (
        <p className="text-slate-500">No posts found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((post) => (
            <Link key={post.id} to={`/blog/${post.slug}`} className="glass-card hover:shadow-lg transition-all group overflow-hidden p-0 flex flex-col">
              <div className="h-52 overflow-hidden">{post.featured_image ? <img src={post.featured_image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <Photo slot={newsPhotoSlot(post)} className="w-full h-full group-hover:scale-105 transition-transform duration-500" alt={`Ghanaian technical education story: ${post.title}`} />}</div>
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
          ))}
        </div>
      )}
    </div>
  );
}
