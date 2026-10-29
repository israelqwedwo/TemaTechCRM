import { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { api } from '../services/api';
import PostEditor from './PostEditor';
import { Badge, Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, statusTone, useToast } from './ui';

// Students/teachers: ask for blog access (reviewed by TTI staff), then write articles that are moderated before publishing.
export default function StudentBlog({ canWriteAlready = false }) {
  const toast = useToast();
  const [access, setAccess] = useState(undefined);
  const [posts, setPosts] = useState([]);
  const [cats, setCats] = useState([]);
  const [editing, setEditing] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      const a = await api.posts.getMyAccess();
      setAccess(a);
      if (a.canBlog || canWriteAlready) {
        const [p, c] = await Promise.all([api.posts.getAll(), api.categories.getAll()]);
        setPosts(p.posts || []); setCats(c.categories || []);
      }
    } catch (e) { toast.error(e.message); setAccess({}); }
  }, [canWriteAlready, toast]);
  useEffect(() => { load(); }, [load]);

  if (access === undefined) return <Empty>Loading…</Empty>;
  const allowed = access.canBlog || canWriteAlready;
  const req = access.request;

  if (!allowed) return (
    <div className={`${card} space-y-3`}>
      <h3 className="text-base font-extrabold">TTI blog</h3>
      {req?.status === 'pending' ? <Badge tone="amber">Request waiting for approval</Badge> : (
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); try { await api.posts.requestAccess(reason); toast.success('Request sent to TTI'); await load(); } catch (err) { toast.error(err.message); } }}>
          <p className="text-xs text-slate-500">Want to share your workshop projects on the official blog? Ask for writing access. Your articles are checked by TTI before they appear.</p>
          {req?.status === 'rejected' && <p className="text-xs text-red-600">Your last request was declined{req.decision_note ? `: ${req.decision_note}` : '.'} You may ask again.</p>}
          <Field label="What would you like to write about?"><textarea required rows={3} maxLength={500} className={input} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <button className={btnPrimary}>Request blog access</button>
        </form>
      )}
    </div>
  );

  if (editing) return <PostEditor post={editing.item} categories={cats} canPublish={false} onCancel={() => setEditing(null)}
    onSave={async (data) => { try { editing.item ? await api.posts.update(editing.item.id, data) : await api.posts.create(data); toast.success(data.status === 'published' ? 'Submitted for review' : 'Saved as draft'); setEditing(null); await load(); } catch (e) { toast.error(e.message); } }} />;

  return (
    <div className={`${card} space-y-4`}>
      <div className="flex items-center justify-between"><h3 className="text-base font-extrabold">My articles</h3><button className={btnPrimary} onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Write article</button></div>
      {posts.length === 0 ? <Empty>You haven't written anything yet.</Empty> : posts.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-sm">
          <div><p className="font-bold">{p.title}</p><Badge tone={statusTone(p.status)}>{p.status === 'pending' ? 'In review' : p.status}</Badge></div>
          <div className="space-x-1 whitespace-nowrap"><button className={btnGhost} onClick={() => setEditing({ item: p })}><Pencil className="h-3.5 w-3.5" /> Edit</button><button className={btnDanger} onClick={() => window.confirm('Delete this article?') && api.posts.delete(p.id).then(() => { toast.success('Deleted'); load(); }).catch((e) => toast.error(e.message))}><Trash2 className="h-3.5 w-3.5" /></button></div>
        </div>
      ))}
    </div>
  );
}
