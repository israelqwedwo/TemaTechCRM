import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { api } from '../../services/api';
import SafeHtml from '../SafeHtml';
import { Badge, Empty, btnDanger, btnGhost, btnPrimary, card, useToast } from '../ui';

// Moderation has three queues: articles waiting for review, comments waiting for approval and
// students asking for permission to blog. Students/teachers with blog access are reviewed, not trusted blindly.
export default function ModerationTab({ canModerateComments = true }) {
  const toast = useToast();
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [p, r, c] = await Promise.all([
        canModerateComments ? api.posts.getAll() : Promise.resolve({ posts: [] }),
        api.posts.getAccessRequests(),
        canModerateComments ? api.comments.getPending() : Promise.resolve({ comments: [] }),
      ]);
      setPosts((p.posts || []).filter((x) => x.status === 'pending'));
      setRequests(r.requests || []);
      setComments(c.comments || []);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  }, [canModerateComments, toast]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, ok) => { try { await fn(); toast.success(ok); await load(); } catch (e) { toast.error(e.message); } };
  const pendingRequests = requests.filter((r) => r.status === 'pending');

  if (loading) return <Empty>Loading…</Empty>;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Moderation</h2>
        <p className="text-xs text-slate-500">Students and teachers with blog access can write, but their articles only go live after review here. Comments are also held until approved.</p>
      </div>

      <section className={`${card} space-y-3`}>
        <h3 className="font-bold text-sm">Blog access requests <Badge tone={pendingRequests.length ? 'amber' : 'slate'}>{pendingRequests.length}</Badge></h3>
        {pendingRequests.length === 0 ? <Empty>No students are waiting for blog access.</Empty> : pendingRequests.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-sm">
            <div><p className="font-bold">{r.name} <span className="text-xs font-normal text-slate-500">· {r.email}</span></p><p className="text-xs text-slate-500 max-w-xl">“{r.reason || 'No reason given'}”</p></div>
            <div className="space-x-2">
              <button className={btnPrimary} onClick={() => act(() => api.posts.decideAccess(r.id, 'approved'), 'Blog access granted')}><Check className="h-4 w-4" /> Approve</button>
              <button className={btnDanger} onClick={() => { const note = window.prompt('Reason (shown to the student):') ; if (note !== null) act(() => api.posts.decideAccess(r.id, 'rejected', note), 'Request declined'); }}><X className="h-4 w-4" /> Decline</button>
            </div>
          </div>
        ))}
        {requests.filter((r) => r.status === 'approved').length > 0 && (
          <details className="text-xs text-slate-500"><summary className="cursor-pointer font-semibold">Current bloggers ({requests.filter((r) => r.status === 'approved').length})</summary>
            <div className="mt-2 space-y-2">{requests.filter((r) => r.status === 'approved').map((r) => (
              <div key={r.id} className="flex items-center justify-between"><span>{r.name} · {r.email}</span><button className={btnGhost} onClick={() => window.confirm(`Remove blog access for ${r.name}?`) && act(() => api.posts.revokeAccess(r.account_id), 'Blog access removed')}>Revoke</button></div>
            ))}</div></details>
        )}
      </section>

      {canModerateComments && <>
        <section className={`${card} space-y-3`}>
          <h3 className="font-bold text-sm">Articles awaiting review <Badge tone={posts.length ? 'amber' : 'slate'}>{posts.length}</Badge></h3>
          {posts.length === 0 ? <Empty>Nothing to review.</Empty> : posts.map((p) => (
            <div key={p.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-bold text-sm">{p.title}</p><p className="text-xs text-slate-500">by {p.author_name}</p></div>
                <div className="space-x-2">
                  <button className={btnPrimary} onClick={() => act(() => api.posts.review(p.id, 'publish'), 'Published')}><Check className="h-4 w-4" /> Publish</button>
                  <button className={btnDanger} onClick={() => act(() => api.posts.review(p.id, 'reject'), 'Sent back to draft')}><X className="h-4 w-4" /> Send back</button>
                </div>
              </div>
              <details className="text-xs"><summary className="cursor-pointer text-slate-500 font-semibold">Preview</summary><SafeHtml className="mt-2 prose prose-sm dark:prose-invert max-w-none" html={p.content} /></details>
            </div>
          ))}
        </section>

        <section className={`${card} space-y-3`}>
          <h3 className="font-bold text-sm">Comments awaiting approval <Badge tone={comments.length ? 'amber' : 'slate'}>{comments.length}</Badge></h3>
          {comments.length === 0 ? <Empty>No comments waiting.</Empty> : comments.map((c) => (
            <div key={c.id} className="flex flex-wrap items-start justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-sm">
              <div className="max-w-2xl"><p className="text-xs text-slate-500">{c.user_name} on <b>{c.post_title}</b></p><p className="mt-1">{c.content}</p></div>
              <div className="space-x-2">
                <button className={btnPrimary} onClick={() => act(() => api.comments.updateStatus(c.id, 'approved'), 'Comment approved')}>Approve</button>
                <button className={btnDanger} onClick={() => act(() => api.comments.updateStatus(c.id, 'rejected'), 'Comment rejected')}>Reject</button>
              </div>
            </div>
          ))}
        </section>
      </>}
    </div>
  );
}
