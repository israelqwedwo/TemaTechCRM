/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

// ---- shared class names so every panel looks the same ----
export const card = 'bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-6 shadow-sm';
export const input = 'w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40';
export const btnPrimary = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-700 hover:bg-primary-600 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
export const btnGhost = 'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors';
export const btnDanger = 'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 transition-colors';
export const th = 'py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300',
  blue: 'bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};
export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${TONES[tone]}`}>{children}</span>;
}

export function statusTone(status) {
  const s = String(status || '').toLowerCase();
  if (['published', 'approved', 'active', 'open', 'hired', 'offer'].includes(s)) return 'green';
  if (['pending', 'pending review', 'submitted', 'review', 'interview scheduled', 'shortlisted', 'draft'].includes(s)) return 'amber';
  if (['rejected', 'closed', 'suspended', 'deleted'].includes(s)) return 'red';
  return 'slate';
}

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export function Empty({ children }) {
  return <p className="text-sm text-slate-400 py-8 text-center">{children}</p>;
}

// ---- toasts (replace alert()) ----
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const counter = useRef(0);

  const remove = useCallback((id) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback((kind, message) => {
    const id = ++counter.current;
    setItems((list) => [...list.slice(-3), { id, kind, message: String(message || '') }]);
    setTimeout(() => remove(id), kind === 'error' ? 6000 : 3500);
  }, [remove]);

  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[min(92vw,22rem)]" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg border text-sm bg-white dark:bg-slate-900 ${t.kind === 'error' ? 'border-red-300 dark:border-red-900' : 'border-emerald-300 dark:border-emerald-900'}`}>
            {t.kind === 'error' ? <AlertCircle className="h-5 w-5 text-red-500 shrink-0" /> : <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />}
            <p className="flex-1 text-slate-700 dark:text-slate-200">{t.message}</p>
            <button onClick={() => remove(t.id)} aria-label="Dismiss"><X className="h-4 w-4 text-slate-400" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) return { success: (m) => console.log(m), error: (m) => console.error(m) };
  return ctx;
}
