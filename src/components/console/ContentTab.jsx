import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../../services/api';
import PostEditor from '../PostEditor';
import { Badge, Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, statusTone, th, useToast } from '../ui';

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export default function ContentTab() {
  const toast = useToast();
  const [view, setView] = useState('posts');
  const [posts, setPosts] = useState([]);
  const [pages, setPages] = useState([]);
  const [cats, setCats] = useState([]);
  const [editing, setEditing] = useState(null); // {kind, item}
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [p, g, c] = await Promise.all([api.posts.getAll(), api.pages.getAll(), api.categories.getAll()]);
      setPosts(p.posts || []); setPages(g.pages || []); setCats(c.categories || []);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => { try { await fn(); toast.success(ok); await load(); return true; } catch (e) { toast.error(e.message); return false; } };

  if (editing?.kind === 'post') {
    return <PostEditor post={editing.item} categories={cats} canPublish
      onCancel={() => setEditing(null)}
      onSave={async (data) => { if (await run(() => editing.item ? api.posts.update(editing.item.id, data) : api.posts.create(data), 'Article saved')) setEditing(null); }} />;
  }
  if (editing?.kind === 'page') {
    return <PageEditor page={editing.item} onCancel={() => setEditing(null)}
      onSave={async (data) => { if (await run(() => editing.item ? api.pages.update(editing.item.id, data) : api.pages.create(data), 'Page saved')) setEditing(null); }} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Website content</h2>
        <p className="text-xs text-slate-500">Everything the public sees: news articles, information pages and categories. Changes go live as soon as an item is published.</p>
      </div>
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider">
        {[['posts', `News & articles (${posts.length})`], ['pages', `Pages (${pages.length})`], ['cats', `Categories (${cats.length})`]].map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={`px-3 py-2 -mb-px border-b-2 ${view === k ? 'border-primary-600 text-primary-700 dark:text-primary-400' : 'border-transparent text-slate-400'}`}>{l}</button>
        ))}
      </div>

      {loading ? <Empty>Loading…</Empty> : view === 'posts' ? (
        <div className={card}>
          <div className="flex justify-end mb-3"><button className={btnPrimary} onClick={() => setEditing({ kind: 'post' })}><Plus className="h-4 w-4" /> New article</button></div>
          {posts.length === 0 ? <Empty>No articles yet.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full text-xs text-left">
              <thead><tr className="border-b border-slate-200 dark:border-slate-800"><th className={th}>Title</th><th className={th}>Author</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
              <tbody>{posts.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-3"><div className="flex items-center gap-3">{p.featured_image && <img src={p.featured_image} alt="" className="h-9 w-14 rounded object-cover" />}<span className="font-bold text-slate-900 dark:text-white">{p.title}</span></div></td>
                  <td className="py-3 text-slate-500">{p.author_name}</td>
                  <td className="py-3"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                  <td className="py-3 text-right whitespace-nowrap space-x-1">
                    {p.status === 'published' && <a className={btnGhost} href={`/blog/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>}
                    <button className={btnGhost} onClick={() => setEditing({ kind: 'post', item: p })}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    <button className={btnDanger} onClick={() => window.confirm(`Delete "${p.title}"? This cannot be undone.`) && run(() => api.posts.delete(p.id), 'Article deleted')}><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>))}</tbody></table></div>)}
        </div>
      ) : view === 'pages' ? (
        <div className={card}>
          <div className="flex justify-end mb-3"><button className={btnPrimary} onClick={() => setEditing({ kind: 'page' })}><Plus className="h-4 w-4" /> New page</button></div>
          {pages.length === 0 ? <Empty>No pages yet. Pages appear at /page/your-slug.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full text-xs text-left">
              <thead><tr className="border-b border-slate-200 dark:border-slate-800"><th className={th}>Title</th><th className={th}>Address</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
              <tbody>{pages.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-3 font-bold text-slate-900 dark:text-white">{p.title}</td>
                  <td className="py-3 text-slate-500">/page/{p.slug}</td>
                  <td className="py-3"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                  <td className="py-3 text-right whitespace-nowrap space-x-1">
                    {p.status === 'published' && <a className={btnGhost} href={`/page/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>}
                    <button className={btnGhost} onClick={() => setEditing({ kind: 'page', item: p })}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    <button className={btnDanger} onClick={() => window.confirm(`Delete page "${p.title}"?`) && run(() => api.pages.delete(p.id), 'Page deleted')}><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>))}</tbody></table></div>)}
        </div>
      ) : (
        <Categories cats={cats} run={run} />
      )}
    </div>
  );
}

function PageEditor({ page, onSave, onCancel }) {
  const [form, setForm] = useState({ title: page?.title || '', slug: page?.slug || '', content: page?.content || '', status: page?.status || 'draft' });
  const [touchedSlug, setTouchedSlug] = useState(!!page);
  const [saving, setSaving] = useState(false);
  return (
    <form className={`${card} space-y-4`} onSubmit={async (e) => { e.preventDefault(); setSaving(true); try { await onSave(form); } finally { setSaving(false); } }}>
      <h3 className="font-bold text-base">{page ? 'Edit page' : 'New page'}</h3>
      <Field label="Title"><input required className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: touchedSlug ? form.slug : slugify(e.target.value) })} /></Field>
      <Field label="Web address" hint={`Will appear at /page/${form.slug || 'your-slug'}`}><input required className={input} value={form.slug} onChange={(e) => { setTouchedSlug(true); setForm({ ...form, slug: slugify(e.target.value) }); }} /></Field>
      <Field label="Content" hint="Basic HTML is allowed. Scripts are removed automatically."><textarea required rows={12} className={`${input} font-mono`} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
      <Field label="Status"><select className={input} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></Field>
      <div className="flex gap-3"><button className={btnPrimary} disabled={saving}>{saving ? 'Saving…' : 'Save page'}</button><button type="button" className={btnGhost} onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function Categories({ cats, run }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  return (
    <div className={`${card} space-y-4`}>
      <form className="grid md:grid-cols-3 gap-3 items-end" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.categories.create({ name, description }), 'Category added')) { setName(''); setDescription(''); } }}>
        <Field label="Name"><input required className={input} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Description (optional)"><input className={input} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <button className={btnPrimary}><Plus className="h-4 w-4" /> Add category</button>
      </form>
      {cats.length === 0 ? <Empty>No categories yet.</Empty> : cats.map((c) => (
        <div key={c.id} className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-sm">
          <div><p className="font-bold">{c.name}</p><p className="text-xs text-slate-500">{c.post_count ?? 0} article(s){c.description ? ` · ${c.description}` : ''}</p></div>
          <button className={btnDanger} onClick={() => window.confirm(`Delete category "${c.name}"? Its articles stay but become uncategorised.`) && run(() => api.categories.delete(c.id), 'Category deleted')}><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}
    </div>
  );
}
