import { ArrowRight } from 'lucide-react';

/**
 * "What to do next" strip for the top of a home page.
 * steps: [{ title, text, count, onClick, tone }]  (tone 'urgent' = coral, default = indigo)
 */
export default function NextSteps({ title = 'What to do next', steps }) {
  const list = steps.filter(Boolean);
  if (!list.length) return null;
  return (
    <section aria-label={title} className="mb-8">
      <h2 className="mb-3 text-sm font-bold text-slate-500">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <button key={s.title} onClick={s.onClick} className={`group flex items-start gap-4 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg ${s.count > 0 && s.tone === 'urgent' ? 'border-accent-300 bg-accent-300/20' : 'border-slate-200 bg-white hover:border-primary-300'}`}>
            {s.count !== undefined && <span className={`grid h-11 min-w-11 place-items-center rounded-xl px-2 text-lg font-extrabold ${s.count > 0 ? 'bg-accent-500 text-white' : 'bg-slate-100 text-slate-400'}`}>{s.count}</span>}
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-slate-900">{s.title}</span>
              <span className="mt-0.5 block text-sm text-slate-600">{s.text}</span>
            </span>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-primary-600" />
          </button>
        ))}
      </div>
    </section>
  );
}
