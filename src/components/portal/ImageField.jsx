import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { api } from '../../services/api';
import { btnGhost, useToast } from '../ui';

/** Pick a picture from the phone or computer. It uploads straight away and gives back its address. */
export default function ImageField({ value, onChange, label = 'Add a picture' }) {
  const toast = useToast();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true);
    try { const r = await api.uploads.image(file); onChange(r.url); } catch (err) { toast.error(err.message); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div className="flex items-center gap-4">
      <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
      </div>
      <div className="space-y-2">
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} />
        <button type="button" disabled={busy} className={btnGhost} onClick={() => ref.current?.click()}>{busy ? 'Uploading…' : value ? 'Change picture' : label}</button>
        {value && <button type="button" className="ml-2 inline-flex items-center gap-1 text-sm font-semibold text-red-600" onClick={() => onChange('')}><X className="h-4 w-4" /> Remove</button>}
        <p className="text-sm text-slate-500">JPG or PNG, up to 5 MB.</p>
      </div>
    </div>
  );
}
