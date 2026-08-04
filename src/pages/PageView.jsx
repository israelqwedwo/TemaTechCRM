import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../services/api';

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

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-20 text-slate-500 animate-pulse">Loading...</div>;
  if (error || !page) return <div className="max-w-3xl mx-auto px-4 py-20 text-red-500">{error || 'Not found'}</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-primary-700 font-semibold mb-8 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">{page.title}</h1>
      <div
        className="prose prose-slate dark:prose-invert mt-8 max-w-none"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />
    </div>
  );
}
