import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import SafeHtml from '../components/SafeHtml';
import { useToast } from '../components/ui';
import { getArticlePhoto } from '../config/images';

export default function BlogPost() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.posts.getPublicBySlug(slug)
      .then(({ post: p }) => {
        setPost(p);
        return api.comments.getByPost(p.id);
      })
      .then(({ comments: c }) => setComments(c))
      .catch(() => setError('Post not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    try {
      await api.comments.create(post.id, newComment);
      setNewComment('');
      toast.success('Comment submitted for moderation.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-20 text-slate-500 animate-pulse">Loading...</div>;
  if (error || !post) return <div className="max-w-3xl mx-auto px-4 py-20 text-red-500">{error || 'Not found'}</div>;

  const fallback = getArticlePhoto(post);
  const articleImage = post.featured_image || fallback.src;

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-primary-700 font-semibold mb-8 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Blog
      </Link>

      <span className="text-[10px] font-bold uppercase text-primary-600">{post.category_name}</span>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-2">{post.title}</h1>
      <p className="text-sm text-slate-400 mt-4">By {post.author_name} · {post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}</p>

      <figure className="my-8">
        <img src={articleImage} alt={post.title} title={!post.featured_image ? `Photo: ${fallback.credit}` : post.title} onError={(e) => { e.currentTarget.src = fallback.src; }} className="w-full h-64 sm:h-[28rem] object-cover rounded-2xl" />
        {!post.featured_image && <figcaption className="mt-2 text-xs text-slate-400">Illustrative Ghana photo · <a href={fallback.creditUrl} target="_blank" rel="noopener noreferrer" className="underline">{fallback.credit}</a></figcaption>}
      </figure>

      <SafeHtml className="prose prose-slate dark:prose-invert mt-8 max-w-none" html={post.content} />

      <section className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
        <h2 className="font-bold text-lg flex items-center gap-2 mb-6"><MessageSquare className="h-5 w-5" /> Comments ({comments.length})</h2>
        {comments.map((c) => (
          <div key={c.id} className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl mb-3">
            <p className="text-sm">{c.content}</p>
            <p className="text-xs text-slate-400 mt-2">{c.user_name} · {new Date(c.created_at).toLocaleDateString()}</p>
          </div>
        ))}
        {isAuthenticated ? (
          <form onSubmit={handleComment} className="mt-6 space-y-3">
            <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a comment..." required rows={3} className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" />
            <button type="submit" className="flex items-center gap-2 px-5 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-bold uppercase"><Send className="h-4 w-4" /> Submit Comment</button>
          </form>
        ) : (
          <p className="text-sm text-slate-500 mt-4"><Link to="/login" className="text-primary-700 font-bold hover:underline">Sign in</Link> to leave a comment.</p>
        )}
      </section>
    </article>
  );
}
