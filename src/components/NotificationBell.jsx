import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../services/api';

const ICON = { results: '📊', attendance: '📅', notice: '📣', admission: '🎓', review: '📝', info: '🔔' };
const ago = (iso) => {
  const s = (Date.now() - new Date(String(iso).replace(' ', 'T') + 'Z').getTime()) / 1000;
  if (s < 90) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`; return `${Math.round(s / 86400)} d ago`;
};

/** Bell with a red dot; opens the list of notifications for the signed-in person. */
export default function NotificationBell({ dark = false }) {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const load = useCallback(() => api.campus.notifications().then(setData).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close);
  }, []);
  const toggle = () => { setOpen(!open); if (!open) load(); };
  const readAll = async () => { await api.campus.markRead({ all: true }).catch(() => {}); load(); };

  return (
    <div className="relative" ref={box}>
      <button onClick={toggle} aria-label={`Notifications${data.unread ? `, ${data.unread} new` : ''}`} className={`relative p-2.5 rounded-xl border ${dark ? 'border-slate-600 text-white hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
        <Bell className="h-5 w-5" />
        {data.unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold grid place-items-center">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[min(92vw,22rem)] bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <p className="font-bold text-sm">Notifications</p>
            {data.unread > 0 && <button onClick={readAll} className="text-xs font-bold text-primary-700">Mark all as read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {data.items.length === 0 && <p className="p-6 text-sm text-slate-400 text-center">Nothing new yet. News about your results, notices and applications will appear here.</p>}
            {data.items.map((n) => (
              <button key={n.id} onClick={async () => { if (!n.read_at) { await api.campus.markRead({ ids: [n.id] }).catch(() => {}); load(); } }} className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-slate-50 ${n.read_at ? '' : 'bg-primary-50/60'}`}>
                <span className="text-lg" aria-hidden="true">{ICON[n.kind] || ICON.info}</span>
                <span className="min-w-0"><span className="block text-sm font-bold leading-snug">{n.title}</span>{n.body && <span className="block text-xs text-slate-500 mt-0.5 line-clamp-2">{n.body}</span>}<span className="block text-[10px] text-slate-400 mt-1">{ago(n.created_at)}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
