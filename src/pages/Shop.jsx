import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MessageCircle, Phone, ShoppingBag, ImageOff } from 'lucide-react';
import { api } from '../services/api';
import { input } from '../components/ui';
import { PHOTOS } from '../config/images';

// Ghana numbers: 024… becomes 23324… for WhatsApp.
const productPhoto = (p) => {
  const text = `${p.title || ''} ${p.description || ''} ${p.seller_trade || ''}`.toLowerCase();
  if (/fashion|cloth|dress|sew|tailor|bag|fabric/.test(text)) return PHOTOS.fashion.src;
  if (/electric|wire|solar|circuit|electronic/.test(text)) return PHOTOS.electrical.src;
  if (/wood|furniture|chair|table|carpent/.test(text)) return PHOTOS.carpentry.src;
  if (/weld|metal|steel|gate|fabricat/.test(text)) return PHOTOS.welding.src;
  return PHOTOS.trade.src;
};
const digits = (n = '') => { const d = String(n).replace(/\D/g, ''); return d.startsWith('0') ? `233${d.slice(1)}` : d; };

export default function Shop() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { api.products.list().then((r) => setItems(r.products || [])).catch(() => setItems([])); }, []);
  const shown = useMemo(() => (items || []).filter((p) => `${p.title} ${p.description} ${p.seller_name} ${p.seller_trade || ''}`.toLowerCase().includes(q.trim().toLowerCase())), [items, q]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <section className="bg-primary-950 text-white pt-20 pb-16 sm:pt-28 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0"><img src={PHOTOS.carpentry.src} alt="Ghanaian craft makers at work" className="w-full h-full object-cover opacity-35" /><div className="absolute inset-0 bg-gradient-to-r from-primary-950 via-primary-950/85 to-primary-950/45" /></div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">Made at Tema Tech</h1>
          <p className="mt-4 text-lg text-white/75 max-w-2xl">Furniture, clothes, metalwork and more, made and sold by our students and graduates. Message the maker to buy.</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[['fashion','Fashion & textiles','Clothing, tailoring and handmade pieces'],['carpentry','Woodwork & furniture','Furniture and crafted wood products'],['welding','Metalwork & fabrication','Gates, frames and practical metalwork']].map(([slot,title,desc]) => (
            <div key={slot} className="group relative h-48 sm:h-56 overflow-hidden rounded-2xl bg-primary-950">
              <img src={PHOTOS[slot].src} alt={PHOTOS[slot].alt} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white"><h2 className="font-extrabold text-lg">{title}</h2><p className="mt-1 text-sm text-white/80">{desc}</p></div>
            </div>
          ))}
        </div>
        <div className="relative max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input type="search" aria-label="Search the shop" placeholder="Search products or makers" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} !pl-12`} />
        </div>

        {items === null ? <p className="text-slate-500">Loading…</p> : shown.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-3xl bg-white border border-slate-200 p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-xl font-bold">{items.length ? 'Nothing matches your search' : 'The shop is opening soon'}</h2>
            <p className="mt-2 text-slate-600">{items.length ? 'Try another word.' : 'Students and graduates are adding their work. Come back soon, or ask us to make something for you.'}</p>
            <Link to="/hire" className="mt-5 inline-flex items-center min-h-11 px-5 rounded-xl bg-primary-700 text-white text-sm font-semibold">Hire an artisan</Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((p) => (
              <article key={p.id} className={`flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ${p.status === 'sold' ? 'opacity-75' : ''}`}>
                <div className="relative aspect-[4/3] bg-slate-100">
                  <img src={p.image || productPhoto(p)} alt={p.title} loading="lazy" onError={(e) => { e.currentTarget.src = PHOTOS.trade.src; }} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                  {p.status === 'sold' && <span className="absolute left-3 top-3 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">Sold</span>}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-bold leading-snug">{p.title}</h2>
                  <p className="mt-1 font-extrabold text-primary-700">{p.price_ghs != null ? `GH₵ ${Number(p.price_ghs).toLocaleString()}` : 'Ask for the price'}</p>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-3">{p.description}</p>
                  <p className="mt-3 text-sm text-slate-500">By <b className="text-slate-700">{p.seller_name}</b>{p.seller_trade ? ` · ${p.seller_trade}` : ''}</p>
                  {p.status !== 'sold' && (
                    <div className="mt-4 flex gap-2 pt-1 mt-auto">
                      <a className="inline-flex flex-1 items-center justify-center gap-2 min-h-11 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${digits(p.contact)}?text=${encodeURIComponent(`Hello, I saw "${p.title}" on the Tema Tech shop.`)}`}><MessageCircle className="h-4 w-4" /> WhatsApp</a>
                      <a className="inline-flex items-center justify-center gap-2 min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50" href={`tel:${digits(p.contact)}`} aria-label={`Call ${p.seller_name}`}><Phone className="h-4 w-4" /></a>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        <p className="text-sm text-slate-500 max-w-2xl">Tema Technical Institute checks each listing before it appears, but buyers and sellers deal with each other directly. Meet in a safe place and inspect an item before you pay.</p>
      </div>
    </div>
  );
}
