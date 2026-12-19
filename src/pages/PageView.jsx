import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../services/api';
import SafeHtml from '../components/SafeHtml';
import Photo from '../components/common/Photo';

export default function PageView() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.pages.getPublicBySlug(slug)
      .then(({ page: p }) => setPage(p))
      .catch(() => setError('Page not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-20 text-slate-500 animate-pulse">Loading…</div>;
  if (error || !page) return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
      <p className="text-5xl font-extrabold text-primary-600">404</p>
      <h1 className="text-2xl font-bold">This page isn't published yet</h1>
      <p className="text-slate-500">The page you're looking for may have been moved, or TTI hasn't published it. Try the main site instead.</p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link to="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-700 text-white text-sm font-bold hover:bg-primary-600">Back to home</Link>
        <Link to="/contact" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800">Contact TTI</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen"><section className="relative isolate overflow-hidden bg-primary-950 py-14 text-white"><Photo slot="story" eager className="absolute inset-0 size-full opacity-45" /><div aria-hidden className="absolute inset-0 z-10 bg-primary-950/80" /><div className="relative z-20 max-w-3xl mx-auto px-4 sm:px-6"><h1 className="text-3xl sm:text-5xl font-extrabold">{page.title}</h1></div></section><div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-primary-700 font-semibold mb-8 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>
      <SafeHtml className="prose prose-slate dark:prose-invert mt-8 max-w-none" html={page.content} />
    </div></div>
  );
}
