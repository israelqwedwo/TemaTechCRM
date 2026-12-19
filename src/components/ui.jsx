/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

// ---- shared class names so every panel looks the same ----
export const card = 'bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm';
export const input = 'w-full min-h-11 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15';
export const btnPrimary = 'inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-primary-700 hover:bg-primary-800 text-white text-sm font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
export const btnGhost = 'inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 transition-colors';
export const btnDanger = 'inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-xl border border-red-200 bg-white text-red-700 text-sm font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors';
export const th = 'py-3 px-3 text-sm font-semibold text-slate-500 text-left';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300',
  blue: 'bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};
export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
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
      <span className="block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-sm text-slate-500">{hint}</span>}
    </label>
  );
}

export function Empty({ children, title }) {
  return (
    <div className="py-10 text-center">
      {title && <p className="font-bold text-slate-700">{title}</p>}
      <p className="text-[15px] text-slate-500 mt-1 max-w-md mx-auto">{children}</p>
    </div>
  );
}

/** A titled block inside a portal page. */
export function Section({ title, hint, action, children, className = '' }) {
  return (
    <section className={`${card} ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            {title && <h2 className="text-lg font-bold text-slate-900">{title}</h2>}
            {hint && <p className="text-sm text-slate-500 mt-0.5 max-w-2xl">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** A row of filter chips. options: [[value, label, count?]] */
export function Chips({ value, onChange, options, label = 'Filter' }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {options.map(([v, text, n]) => (
        <button key={v} role="tab" aria-selected={value === v} onClick={() => onChange(v)} className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${value === v ? 'bg-primary-700 text-white border-primary-700' : 'bg-white text-slate-700 border-slate-200 hover:border-primary-300'}`}>
          {text}{n !== undefined && <span className="opacity-70"> {n}</span>}
        </button>
      ))}
    </div>
  );
}

/** Big, plain stat. */
export function Stat({ label, value, hint, tone = 'primary' }) {
  const t = { primary: 'text-primary-700', green: 'text-emerald-600', amber: 'text-amber-600', red: 'text-red-600' }[tone];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold ${t}`}>{value}</p>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  );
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
