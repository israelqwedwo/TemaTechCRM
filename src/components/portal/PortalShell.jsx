import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, LogOut, Globe, UserCircle } from 'lucide-react';
import Avatar from '../common/Avatar';
import NotificationBell from '../NotificationBell';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../services/api';

/**
 * One layout for every portal.
 *   groups: [{ title, items: [{ id, label, icon, hint, badge }] }]
 * The page header always shows the chosen item's label and a one-line hint saying what the page is for.
 */
export default function PortalShell({ groups, active, onSelect, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = groups.flatMap((g) => g.items);
  const current = items.find((i) => i.id === active) || items[0];

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const pick = (id) => { setOpen(false); onSelect(id); window.scrollTo({ top: 0 }); };
  const signOut = () => { logout(); navigate('/'); };

  const nav = (
    <nav aria-label="Portal menu" className="space-y-4">
      {groups.map((g, gi) => (
        <div key={g.title || gi}>
          {g.title && <p className="px-3 pb-2 text-xs font-semibold text-white/45">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = it.id === current?.id;
              const Icon = it.icon;
              return (
                <li key={it.id}>
                  <button
                    onClick={() => pick(it.id)}
                    aria-current={on ? 'page' : undefined}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] font-medium transition-colors ${on ? 'bg-white text-primary-900 shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                  >
                    {Icon && <Icon className={`h-[18px] w-[18px] shrink-0 ${on ? 'text-primary-600' : 'text-white/60 group-hover:text-white'}`} />}
                    <span className="flex-1 truncate">{it.label}</span>
                    {it.badge > 0 && <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${on ? 'bg-accent-500 text-white' : 'bg-accent-500 text-white'}`}>{it.badge}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-4 text-[15px]">
      <button onClick={() => { setOpen(false); navigate('/profile'); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white"><UserCircle className="h-[18px] w-[18px]" /> My profile</button>
      <Link to="/" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white"><Globe className="h-[18px] w-[18px]" /> View website</Link>
      <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white"><LogOut className="h-[18px] w-[18px]" /> Sign out</button>
    </div>
  );

  const identity = (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
      <Avatar src={user.avatar} name={user.name} className="h-10 w-10 rounded-full" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-xs text-white/60">{ROLE_LABELS[user.role] || user.role}</p>
      </div>
    </div>
  );

  const brand = (
    <div className="flex items-center gap-2.5 text-white">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-500"><GraduationCap className="h-5 w-5" /></span>
      <span className="text-lg font-extrabold tracking-tight">Tema Tech</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-5 bg-primary-950 p-5 sticky top-0 h-screen overflow-y-auto">
        {brand}
        {identity}
        <div className="flex-1">{nav}</div>
        {footer}
      </aside>

      {/* Mobile top bar + drawer */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-primary-950 px-4 py-3 lg:hidden">
        {brand}
        <div className="flex items-center gap-2">
          <NotificationBell dark />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-11 w-11 place-items-center rounded-xl text-white hover:bg-white/10"><Menu className="h-6 w-6" /></button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[19rem] max-w-[85%] flex-col gap-6 overflow-y-auto bg-primary-950 p-5">
            <div className="flex items-center justify-between">{brand}<button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-xl text-white hover:bg-white/10"><X className="h-5 w-5" /></button></div>
            {identity}
            <div className="flex-1">{nav}</div>
            {footer}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{current?.title || current?.label}</h1>
              {current?.hint && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate-600">{current.hint}</p>}
            </div>
            <div className="hidden lg:block shrink-0"><NotificationBell /></div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
