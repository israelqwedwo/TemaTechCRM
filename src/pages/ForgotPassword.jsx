import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { KeyRound, Mail } from 'lucide-react';
import { api } from '../services/api';

const shell = 'min-h-[80vh] flex items-center justify-center py-12 px-4 bg-slate-50';
const cardCls = 'max-w-md w-full rounded-3xl border border-slate-200/50 p-8 shadow-xl bg-white space-y-5';

export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { setMsg((await api.auth.forgotPassword(email)).message); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return (
    <div className={shell}><div className={cardCls}>
      <div className="text-center space-y-2"><div className="bg-primary-700 text-white p-3 rounded-2xl w-fit mx-auto"><Mail className="h-6 w-6" /></div><h1 className="text-2xl font-extrabold text-slate-900">Forgot your password?</h1><p className="text-sm text-slate-500">Type your email. We will send you a link to choose a new one.</p></div>
      {msg ? <p className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-semibold">{msg}</p> : (
        <form onSubmit={submit} className="space-y-4">
          {err && <p className="text-sm text-red-600">{err}</p>}
          <input type="email" required className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p className="text-xs text-slate-400 text-center">No email arriving? Ask the school office — they can give you a link directly.</p>
        </form>
      )}
      <p className="text-center text-xs"><Link to="/login" className="font-bold text-primary-700">Back to sign in</Link></p>
    </div></div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams(); const nav = useNavigate();
  const token = params.get('token') || '';
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pw.length < 10) return setErr('Use at least 10 characters. A few words together make a good password.');
    if (pw !== pw2) return setErr('The two passwords are not the same.');
    setBusy(true); try { await api.auth.resetPassword(token, pw); setDone(true); setTimeout(() => nav('/login'), 2500); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className={shell}><div className={cardCls}>
      <div className="text-center space-y-2"><div className="bg-primary-700 text-white p-3 rounded-2xl w-fit mx-auto"><KeyRound className="h-6 w-6" /></div><h1 className="text-2xl font-extrabold text-slate-900">Choose a new password</h1></div>
      {!token ? <p className="text-sm text-red-600">This link is not complete. Open it again from your email, or ask the school office for a new one.</p> : done ? <p className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-semibold">Password saved. Taking you to sign in…</p> : (
        <form onSubmit={submit} className="space-y-4">
          {err && <p className="text-sm text-red-600">{err}</p>}
          <input type="password" required className="field" placeholder="New password (10+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          <input type="password" required className="field" placeholder="Type it again" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        </form>
      )}
      <p className="text-center text-xs"><Link to="/login" className="font-bold text-primary-700">Back to sign in</Link></p>
    </div></div>
  );
}
