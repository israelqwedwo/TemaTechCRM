import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { api } from '../services/api';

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
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
          <FileText className="h-8 w-8 text-primary-600" />
          Blog
        </h1>
        <p className="text-slate-500 mt-2">Published articles and updates from the ContentHub team.</p>
      </div>

      <div className="relative mb-8 max-w-md">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search posts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm"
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
              {post.featured_image ? (
                <img src={post.featured_image} alt={post.title} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" />
              ) : (
                <div className="w-full h-48 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <FileText className="h-8 w-8" />
                </div>
              )}
              <div className="p-6 flex flex-col flex-grow justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-primary-600">{post.category_name || 'General'}</span>
                  <h2 className="font-bold text-xl mt-2 group-hover:text-primary-700 transition-colors">{post.title}</h2>
                  <p className="text-sm text-slate-505 mt-2 line-clamp-3">{post.excerpt}</p>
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
