import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { api } from '../../services/api';
import { Empty, Section, btnDanger, btnPrimary, useToast } from '../ui';

export default function ShopReview() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const load = useCallback(() => api.products.pending().then((r) => setItems(r.products || [])).catch((e) => { toast.error(e.message); setItems([]); }), [toast]);
  useEffect(() => { load(); }, [load]);
  const act = (fn, ok) => fn().then(() => { toast.success(ok); load(); }).catch((e) => toast.error(e.message));
  if (!items) return <Empty>Loading…</Empty>;
  return (
    <Section title="Products waiting for review" hint="Check the picture, name and price look fine and the phone number is real. Approved products appear in the public shop straight away.">
      {items.length === 0 ? <Empty title="All caught up">No products are waiting for review.</Empty> : (
        <ul className="space-y-4">{items.map((p) => (
          <li key={p.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row">
            <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-40">{p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <p className="grid h-full place-items-center text-sm text-slate-400">No picture</p>}</div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-bold text-lg">{p.title} <span className="font-semibold text-primary-700">{p.price_ghs != null ? `· GH₵ ${Number(p.price_ghs).toLocaleString()}` : '· No price'}</span></p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{p.description}</p>
              <p className="text-sm text-slate-500">By {p.seller_name}{p.seller_trade ? ` · ${p.seller_trade}` : ''} · Phone {p.contact}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button className={btnPrimary} onClick={() => act(() => api.products.review(p.id, 'approved'), 'Approved. It is now in the shop.')}><Check className="h-4 w-4" /> Approve</button>
                <button className={btnDanger} onClick={() => { const n = (window.prompt('Tell the seller what to change (they will see this):') || '').trim(); if (n) act(() => api.products.review(p.id, 'rejected', n), 'Sent back to the seller'); }}><X className="h-4 w-4" /> Decline</button>
              </div>
            </div>
          </li>))}
        </ul>
      )}
    </Section>
  );
}
