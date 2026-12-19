import { useCallback, useEffect, useState } from 'react';
import { Megaphone, KeyRound, DatabaseBackup, Mail, Download, Copy } from 'lucide-react';
import { api, ROLES } from '../../services/api';
import { Empty, btnGhost, btnPrimary, card, useToast } from '../ui';

const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function MessagesTab({ me }) {
  const toast = useToast();
  const isAdmin = me.role === ROLES.SUPER_ADMIN;
  const [notice, setNotice] = useState({ title: '', body: '' });
  const [email, setEmail] = useState('');
  const [link, setLink] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [list, setList] = useState([]);

  const loadAdmin = useCallback(() => { if (isAdmin) api.campus.adminOverview().then(setAdmin).catch((e) => toast.error(e.message)); }, [isAdmin, toast]);
  const loadNotices = useCallback(() => api.campus.announcements().then((r) => setList(r.announcements.filter((a) => !a.teaching_assignment_id))).catch(() => {}), []);
  useEffect(() => { loadAdmin(); loadNotices(); }, [loadAdmin, loadNotices]);

  const post = async (e) => {
    e.preventDefault();
    try { const r = await api.campus.postAnnouncement(notice); toast.success(`Notice sent to ${r.notified} people`); setNotice({ title: '', body: '' }); loadNotices(); } catch (err) { toast.error(err.message); }
  };
  const makeLink = async (e) => { e.preventDefault(); setLink(null); try { setLink(await api.campus.resetLink(email)); } catch (err) { toast.error(err.message); } };

  return (
    <div className="space-y-6">
      <section className={`${card} space-y-4`}>
        <div><h3 className="text-lg font-bold flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary-700" /> Post a notice for everyone</h3><p className="text-sm text-slate-500">Everyone with an account sees it on their dashboard and in their bell.</p></div>
        <form onSubmit={post} className="space-y-3">
          <input required maxLength={120} className="field" placeholder="Title, e.g. School closes early on Friday" value={notice.title} onChange={(e) => setNotice({ ...notice, title: e.target.value })} />
          <textarea required rows={3} maxLength={1200} className="field" placeholder="Your message…" value={notice.body} onChange={(e) => setNotice({ ...notice, body: e.target.value })} />
          <button className={btnPrimary}>Send to everyone</button>
        </form>
        {list.length > 0 && <div className="space-y-2 pt-2">{list.slice(0, 5).map((n) => <div key={n.id} className="flex justify-between gap-3 text-sm border-t border-slate-100 pt-2"><span><b>{n.title}</b> <span className="text-slate-400">· {new Date(n.created_at + 'Z').toLocaleDateString()}</span></span><button className="text-xs font-bold text-red-600" onClick={async () => { await api.campus.deleteAnnouncement(n.id).catch((x) => toast.error(x.message)); loadNotices(); }}>Remove</button></div>)}</div>}
      </section>

      <section className={`${card} space-y-4`}>
        <div><h3 className="text-lg font-bold flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary-700" /> Help someone who forgot their password</h3><p className="text-sm text-slate-500">Type their email, then send them the link (WhatsApp, SMS, in person). It works for 24 hours.</p></div>
        <form onSubmit={makeLink} className="flex flex-wrap gap-3"><input required type="email" className="field max-w-sm" placeholder="their@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className={btnPrimary}>Create link</button></form>
        {link && <div className="rounded-xl bg-emerald-50 p-3 text-sm space-y-2"><p className="font-bold text-emerald-800">Link for {link.name} (valid {link.valid_for}):</p><p className="break-all text-xs text-emerald-900">{link.link}</p><button className={btnGhost} onClick={() => navigator.clipboard?.writeText(link.link).then(() => toast.success('Link copied'))}><Copy className="h-4 w-4" /> Copy link</button></div>}
      </section>

      {isAdmin && (admin ? (
        <>
          <section className={`${card} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="text-lg font-bold flex items-center gap-2"><DatabaseBackup className="h-5 w-5 text-primary-700" /> Backups</h3><p className="text-sm text-slate-500">A copy of all school data is saved automatically every day (the last 14 are kept). Download one regularly and keep it somewhere safe.</p></div>
              <button className={btnPrimary} onClick={async () => { try { await api.campus.backupNow(); toast.success('Backup created'); loadAdmin(); } catch (e) { toast.error(e.message); } }}>Back up now</button>
            </div>
            {admin.backups.length === 0 ? <Empty>No backups yet.</Empty> : admin.backups.slice(0, 6).map((b) => (
              <div key={b.name} className="flex flex-wrap justify-between gap-2 text-sm border-t border-slate-100 pt-2"><span>{new Date(b.created).toLocaleString()} <span className="text-slate-400">· {kb(b.size)}</span></span><button className={btnGhost} onClick={() => api.campus.downloadBackup(b.name).catch((e) => toast.error(e.message))}><Download className="h-4 w-4" /> Download</button></div>
            ))}
          </section>
          <section className={`${card} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="text-lg font-bold flex items-center gap-2"><Mail className="h-5 w-5 text-primary-700" /> Email messages</h3>
                <p className="text-sm text-slate-500">{admin.email_configured ? 'Email is connected. Messages are sent automatically.' : 'Email sending is not connected yet, so messages wait in this list. Connect an email service (see the README) and they will be sent.'}</p></div>
              {admin.email_configured && <button className={btnGhost} onClick={async () => { try { const r = await api.campus.sendEmails(); toast.success(`${r.sent} sent`); loadAdmin(); } catch (e) { toast.error(e.message); } }}>Send waiting emails ({admin.queued})</button>}
            </div>
            {admin.outbox.length === 0 ? <Empty>No messages yet.</Empty> : <div className="max-h-64 overflow-auto text-xs divide-y divide-slate-100">{admin.outbox.map((m) => <div key={m.id} className="py-2 flex justify-between gap-3"><span className="truncate"><b>{m.subject}</b> → {m.to_addr}</span><span className={m.status === 'sent' ? 'text-emerald-600 font-bold' : m.status === 'failed' ? 'text-red-600 font-bold' : 'text-amber-600 font-bold'}>{m.status}</span></div>)}</div>}
          </section>
        </>
      ) : <Empty>Loading…</Empty>)}
    </div>
  );
}
