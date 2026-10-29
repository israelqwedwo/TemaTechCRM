import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Lock, Save, ShieldCheck, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/common/Avatar';
import { Field, btnDanger, btnPrimary, card, input, useToast } from '../components/ui';

export default function Profile() {
  const { logout, updateUser, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [groups, setGroups] = useState([]);
  const [canPhoto, setCanPhoto] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', avatar: '' });
  const [group, setGroup] = useState(0);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    api.auth.getProfile().then(({ profile: p, stickerGroups, canUploadPhoto }) => {
      setProfile(p); setGroups(stickerGroups || []); setCanPhoto(!!canUploadPhoto);
      setForm({ name: p.display_name || p.name || '', phone: p.phone || '', avatar: p.avatar || '' });
    }).catch((e) => toast.error(e.message));
  }, [toast]);

  const save = async (e, next = form) => {
    e?.preventDefault(); setSaving(true);
    try {
      const result = await api.auth.updateProfile(next);
      updateUser(result.user); setForm(next); toast.success('Profile saved');
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.uploads.image(file);
      await save(null, { ...form, avatar: url });
    } catch (err) { toast.error(err.message); } finally { setUploading(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) return toast.error('The new passwords do not match.');
    try { const r = await api.auth.changePassword(pw.current, pw.next); toast.success(r.message || 'Password changed. Please sign in again.'); setPw({ current: '', next: '', confirm: '' }); setTimeout(() => logout(), 1200); } catch (err) { toast.error(err.message); }
  };

  const deleteProfile = async (e) => {
    e.preventDefault();
    if (!window.confirm('Deactivate your account? You will be signed out and will not be able to log in until an administrator restores it.')) return;
    try { await api.auth.deleteProfile(deletePassword); await logout(); navigate('/'); } catch (err) { toast.error(err.message); }
  };

  if (!profile) return <div className="max-w-5xl mx-auto p-8 text-sm text-slate-500">Loading your profile…</div>;
  const canSelfDelete = !['super_admin', 'Principal', 'Registrar'].includes(user?.role);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div><p className="eyebrow">My account</p><h1 className="font-display text-3xl font-extrabold text-primary-950 mt-2">My profile</h1></div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <section className={`${card} lg:col-span-2 space-y-6`}>
          <div className="flex items-center gap-5">
            <Avatar src={form.avatar} name={form.name} className="h-24 w-24 rounded-3xl text-5xl ring-4 ring-primary-100" />
            <div className="space-y-2">
              <p className="font-bold text-primary-950">Profile picture</p>
              {canPhoto ? (
                <>
                  <button type="button" className={btnPrimary} onClick={() => fileRef.current?.click()} disabled={uploading}><Camera className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload a photo'}</button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickPhoto} />
                  <p className="text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB. Or pick a sticker below.</p>
                </>
              ) : <p className="text-xs text-slate-500 max-w-xs">Choose a sticker you like below. Students use stickers so everyone looks friendly and safe.</p>}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap gap-2 mb-3">{groups.map((g, i) => <button key={g.name} type="button" onClick={() => setGroup(i)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${group === i ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-primary-50'}`}>{g.name}</button>)}</div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {(groups[group]?.items || []).map((s) => (
                <button type="button" key={s} onClick={() => setForm({ ...form, avatar: s })} aria-label={`Sticker ${s}`} className={`aspect-square rounded-2xl text-2xl grid place-items-center border-2 transition hover:scale-110 ${form.avatar === s ? 'border-primary-600 bg-primary-50' : 'border-transparent bg-slate-50'}`}>{s}</button>
              ))}
            </div>
          </div>

          <form onSubmit={save} className="space-y-4">
            <Field label="Your name"><input required className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email" hint="Your email is used to sign in. Ask the registry if it needs to change."><input readOnly className={`${input} bg-slate-100 text-slate-500`} value={profile.email} /></Field>
            <Field label="Phone (optional)"><input className={input} value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <button className={btnPrimary} disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save profile'}</button>
          </form>
        </section>

        <section className={`${card} space-y-4`}>
          <div className="flex items-center gap-3"><Lock className="h-5 w-5 text-primary-700" /><h2 className="font-bold">Change password</h2></div>
          <form onSubmit={changePassword} className="space-y-3">
            <input type="password" required placeholder="Current password" className={input} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <input type="password" required minLength={10} placeholder="New password (10+ characters)" className={input} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <input type="password" required placeholder="Repeat new password" className={input} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            <button className={btnPrimary}>Update password</button>
          </form>
          <p className="text-xs text-slate-500 flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0" /> Changing your password signs you out everywhere else.</p>
        </section>
      </div>

      {canSelfDelete && (
        <section className={`${card} border-red-200`}>
          <div className="flex items-start gap-3"><AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" /><div className="flex-1"><h2 className="font-bold text-red-700">Deactivate my account</h2><p className="text-sm text-slate-500 mt-1">Your records are kept, but you will not be able to sign in unless an administrator restores your account.</p>
            <form onSubmit={deleteProfile} className="mt-3 flex flex-wrap gap-2"><input type="password" required placeholder="Your password" className={`${input} max-w-xs`} value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} /><button className={btnDanger}>Deactivate</button></form></div></div>
        </section>
      )}
    </div>
  );
}
