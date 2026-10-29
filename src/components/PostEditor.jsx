import { useState } from 'react';
import { Image as ImageIcon, Upload, X } from 'lucide-react';
import { api } from '../services/api';
import { Field, input, btnPrimary, btnGhost, card, useToast } from './ui';

// One post editor used by the Admin Console, instructors and approved student bloggers.
export default function PostEditor({ post, categories = [], canPublish, onSave, onCancel }) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: post?.title || '',
    excerpt: post?.excerpt || '',
    content: post?.content || '',
    category_id: post?.category_id || '',
    featured_image: post?.featured_image || '',
    status: post?.status || 'draft',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.uploads.image(file);
      set({ featured_image: url });
      toast.success('Image uploaded');
    } catch (err) { toast.error(err.message); } finally { setUploading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await onSave({ ...form, category_id: form.category_id || null, featured_image: form.featured_image || null }); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      <h3 className="font-bold text-base text-slate-900 dark:text-white">{post ? 'Edit article' : 'New article'}</h3>
      <Field label="Title"><input required maxLength={200} className={input} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label="Short summary" hint="Shown on the blog listing."><textarea rows={2} maxLength={400} className={input} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} /></Field>
      <Field label="Cover image">
        <div className="flex items-center gap-3">
          {form.featured_image ? (
            <div className="relative">
              <img src={form.featured_image} alt="Cover preview" className="h-20 w-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700" />
              <button type="button" onClick={() => set({ featured_image: '' })} aria-label="Remove image" className="absolute -top-2 -right-2 bg-white dark:bg-slate-800 rounded-full p-1 border shadow"><X className="h-3 w-3" /></button>
            </div>
          ) : <div className="h-20 w-32 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 grid place-items-center text-slate-400"><ImageIcon className="h-6 w-6" /></div>}
          <label className={`${btnGhost} cursor-pointer`}>
            <Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload image'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={pickImage} disabled={uploading} />
          </label>
        </div>
      </Field>
      <Field label="Body" hint="Basic HTML is allowed (headings, lists, links, images). Scripts are removed automatically.">
        <textarea required rows={9} className={`${input} font-mono`} value={form.content} onChange={(e) => set({ content: e.target.value })} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Category">
          <select className={input} value={form.category_id} onChange={(e) => set({ category_id: e.target.value })}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Status" hint={canPublish ? undefined : 'Your article is reviewed by a moderator before it goes live.'}>
          <select className={input} value={form.status} onChange={(e) => set({ status: e.target.value })}>
            <option value="draft">Draft</option>
            <option value="published">{canPublish ? 'Published' : 'Submit for review'}</option>
          </select>
        </Field>
      </div>
      <div className="flex gap-3 pt-1">
        <button type="submit" disabled={saving || uploading} className={btnPrimary}>{saving ? 'Saving…' : post ? 'Save changes' : 'Save article'}</button>
        <button type="button" onClick={onCancel} className={btnGhost}>Cancel</button>
      </div>
    </form>
  );
}
