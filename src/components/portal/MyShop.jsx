import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2, CheckCheck } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Empty, Field, Section, btnDanger, btnGhost, btnPrimary, input, useToast } from '../ui';
import ImageField from './ImageField';

const STATUS = { pending: ['amber', 'Waiting for review'], approved: ['green', 'Live in the shop'], rejected: ['red', 'Not accepted'], sold: ['slate', 'Sold'] };
const BLANK = { title: '', description: '', price_ghs: '', contact: '', image: '' };

export default function MyShop() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null); // null = list; object = adding/editing
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.products.mine().then((r) => setItems(r.products || [])).catch((e) => { toast.error(e.message); setItems([]); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (form.id) await api.products.update(form.id, form); else await api.products.create(form);
      toast.success(form.id ? 'Saved. It will be checked again before it shows in the shop.' : 'Sent for review. It will show in the shop once approved.');
      setForm(null); load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  if (!items) return <Empty>Loading…</Empty>;
  if (form) return (
    <Section title={form.id ? 'Edit product' : 'Add a product'} hint="A member of staff checks every product before it shows in the shop.">
      <form onSubmit={save} className="space-y-4 max-w-2xl">
        <ImageField value={form.image || ''} onChange={(v) => setForm({ ...form, image: v })} label="Add a picture" />
        <Field label="What is it?"><input required maxLength={100} className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Wooden study table" /></Field>
        <Field label="Describe it" hint="Size, materials, colour, how long it takes to make"><textarea required rows={4} maxLength={1000} className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price in cedis" hint="Leave empty to let buyers ask"><input type="number" min="0" step="0.01" className={input} value={form.price_ghs ?? ''} onChange={(e) => setForm({ ...form, price_ghs: e.target.value })} /></Field>
          <Field label="Your phone or WhatsApp" hint="Buyers will contact you on this number. It is shown publicly."><input required type="tel" className={input} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
        </div>
        <div className="flex gap-3"><button disabled={busy} className={btnPrimary}>{form.id ? 'Save changes' : 'Send for review'}</button><button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button></div>
      </form>
    </Section>
  );

  return (
    <Section title="Things I am selling" hint="Add what you have made. Buyers message you directly, so keep your phone number up to date."
      action={<button className={btnPrimary} onClick={() => setForm({ ...BLANK })}><Plus className="h-4 w-4" /> Add a product</button>}>
      {items.length === 0 ? <Empty title="You have nothing for sale yet">Take a clear picture of something you made and add it. <Link className="underline font-semibold text-primary-700" to="/shop">See the shop</Link></Empty> : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((p) => (
            <li key={p.id} className="flex gap-4 rounded-2xl border border-slate-200 p-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-bold truncate">{p.title}</p>
                <p className="text-sm text-slate-600">{p.price_ghs != null ? `GH₵ ${Number(p.price_ghs).toLocaleString()}` : 'Ask for price'}</p>
                <Badge tone={STATUS[p.status]?.[0] || 'slate'}>{STATUS[p.status]?.[1] || p.status}</Badge>
                {p.status === 'rejected' && p.review_note && <p className="text-sm text-red-700">{p.review_note}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button className={`${btnGhost} !min-h-9`} onClick={() => setForm({ ...p, price_ghs: p.price_ghs ?? '', image: p.image || '' })}><Pencil className="h-4 w-4" /> Edit</button>
                  {p.status === 'approved' && <button className={`${btnGhost} !min-h-9`} onClick={() => api.products.markSold(p.id).then(() => { toast.success('Marked as sold'); load(); }).catch((e) => toast.error(e.message))}><CheckCheck className="h-4 w-4" /> Sold</button>}
                  <button className={`${btnDanger} !min-h-9`} onClick={() => window.confirm('Remove this product?') && api.products.remove(p.id).then(load).catch((e) => toast.error(e.message))}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </li>))}
        </ul>
      )}
    </Section>
  );
}
