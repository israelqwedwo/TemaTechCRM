import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2, RotateCcw, KeyRound, Link2 } from 'lucide-react';
import { api, ROLE_LABELS, ROLES } from '../../services/api';
import { Badge, Empty, Field, btnDanger, btnGhost, btnPrimary, card, input, statusTone, th, useToast } from '../ui';

const label = (r) => ROLE_LABELS[r] || r;

function tempPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const values = new Uint32Array(14);
  window.crypto.getRandomValues(values);
  return Array.from(values, (v) => alphabet[v % alphabet.length]).join('');
}

export default function UsersTab({ me }) {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [assignable, setAssignable] = useState([]);
  const [trash, setTrash] = useState([]);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('all');
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: '' });
  const [reset, setReset] = useState(null);
  const [linkForm, setLinkForm] = useState({ parent: '', student: '' });
  const canTrash = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(me.role);

  const load = useCallback(async () => {
    try {
      const res = await api.users.getAll();
      setUsers(res.users || []);
      setAssignable(res.assignableRoles || []);
      setForm((f) => ({ ...f, role: f.role || (res.assignableRoles || [])[0] || '' }));
      setLinks((await api.users.getRelationships()).links || []);
      if (canTrash) setTrash((await api.users.getTrash()).users || []);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  }, [canTrash, toast]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, okMessage) => {
    try { const r = await fn(); if (okMessage) toast.success(okMessage); await load(); return r; } catch (e) { toast.error(e.message); }
  };

  const pending = users.filter((u) => u.approval_status === 'pending');
  const shown = useMemo(() => users.filter((u) => {
    if (u.approval_status === 'pending') return false;
    if (roleFilter && u.role !== roleFilter) return false;
    const t = q.trim().toLowerCase();
    return !t || u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t);
  }), [users, q, roleFilter]);
  const parents = users.filter((u) => u.role === ROLES.PARENT && u.is_active);
  const students = users.filter((u) => [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT].includes(u.role) && u.is_active);

  const create = async (e) => {
    e.preventDefault();
    const ok = await act(() => api.users.create(form), 'Member created. They can sign in straight away.');
    if (ok) { setShowForm(false); setForm({ name: '', email: '', phone: '', password: '', role: assignable[0] || '' }); }
  };

  const resetPassword = async (u) => {
    if (!window.confirm(`Generate a new temporary password for ${u.name}? Their current password will stop working.`)) return;
    const password = tempPassword();
    try { await api.users.resetPassword(u.id, password); setReset({ name: u.name, email: u.email, password }); } catch (e) { toast.error(e.message); }
  };

  const canActOn = (u) => Number(u.id) !== Number(me.id) && (u.role !== ROLES.SUPER_ADMIN || me.role === ROLES.SUPER_ADMIN);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Users & access</h2>
          <p className="text-xs text-slate-500">Approve sign-ups, assign roles, suspend or remove accounts. Every action is recorded in the audit log.</p>
        </div>
        <button className={btnPrimary} onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4" /> Add member</button>
      </div>

      {reset && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm space-y-2">
          <p className="font-bold">Temporary password for {reset.name}</p>
          <p>Share this once, securely. It will not be shown again.</p>
          <code className="block bg-white dark:bg-slate-900 rounded-lg px-3 py-2 select-all font-mono">{reset.password}</code>
          <div className="flex gap-2">
            <button className={btnGhost} onClick={() => { navigator.clipboard?.writeText(reset.password); toast.success('Copied'); }}>Copy</button>
            <button className={btnGhost} onClick={() => setReset(null)}>Done</button>
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={create} className={`${card} grid md:grid-cols-3 gap-3`}>
          <Field label="Full name"><input required className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email"><input required type="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Phone (optional)"><input type="tel" className={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Temporary password" hint="At least 10 characters."><input required minLength={10} type="text" className={input} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role"><select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{assignable.map((r) => <option key={r} value={r}>{label(r)}</option>)}</select></Field>
          <div className="flex items-end gap-2"><button className={btnPrimary} type="submit">Create</button><button type="button" className={btnGhost} onClick={() => { setForm((f) => ({ ...f, password: tempPassword() })); }}>Generate password</button></div>
        </form>
      )}

      {pending.length > 0 && (
        <div className={`${card} border-amber-300 dark:border-amber-800 space-y-3`}>
          <h3 className="font-bold text-sm">Waiting for approval <Badge tone="amber">{pending.length}</Badge></h3>
          {pending.map((u) => (
            <PendingRow key={u.id} u={u} assignable={assignable} canActOn={canActOn(u)}
              onApprove={(role) => act(() => api.users.approve(u.id, role), `${u.name} approved`)}
              onReject={() => { const note = window.prompt(`Reject ${u.name}? Optional reason:`); if (note !== null) act(() => api.users.reject(u.id, note), `${u.name} rejected`); }} />
          ))}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider">
        {[['all', 'Accounts'], ['parents', `Parent links (${links.length})`], ...(canTrash ? [['trash', `Trash (${trash.length})`]] : [])].map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={`px-3 py-2 -mb-px border-b-2 ${view === k ? 'border-primary-600 text-primary-700 dark:text-primary-400' : 'border-transparent text-slate-400'}`}>{l}</button>
        ))}
      </div>

      {view === 'all' && (
        <div className={card}>
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[12rem]"><Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" /><input className={`${input} pl-9`} placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select className={`${input} w-auto`} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All roles</option>
              {Object.keys(ROLE_LABELS).map((r) => <option key={r} value={r}>{label(r)}</option>)}
            </select>
          </div>
          {loading ? <Empty>Loading…</Empty> : shown.length === 0 ? <Empty>No accounts match.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead><tr className="border-b border-slate-200 dark:border-slate-800"><th className={th}>Person</th><th className={th}>Role</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
                <tbody>
                  {shown.map((u) => (
                    <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-3"><div className="flex items-center gap-3"><img src={u.avatar} alt="" className="h-8 w-8 rounded-full bg-slate-100" /><div><p className="font-bold text-slate-900 dark:text-white">{u.name}</p><p className="text-slate-500">{u.email}</p></div></div></td>
                      <td className="py-3">
                        {canActOn(u) && assignable.includes(u.role) ? (
                          <select value={u.role} className="text-[11px] font-semibold px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg" onChange={(e) => act(() => api.users.updateRole(u.id, e.target.value), 'Role updated')}>
                            {assignable.map((r) => <option key={r} value={r}>{label(r)}</option>)}
                          </select>
                        ) : <span className="font-semibold">{label(u.role)}</span>}
                      </td>
                      <td className="py-3">{u.approval_status === 'rejected' ? <Badge tone="red">Rejected</Badge> : <Badge tone={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Active' : 'Suspended'}</Badge>}</td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1">
                        {canActOn(u) && <>
                          <button className={btnGhost} onClick={() => act(() => api.users.updateStatus(u.id, u.is_active ? 0 : 1), u.is_active ? 'Account suspended' : 'Account activated')}>{u.is_active ? 'Suspend' : 'Activate'}</button>
                          <button className={btnGhost} onClick={() => resetPassword(u)} title="Reset password"><KeyRound className="h-3.5 w-3.5" /></button>
                          {canTrash && <button className={btnDanger} onClick={() => window.confirm(`Move ${u.name} to Trash? Their access is removed immediately.`) && act(() => api.users.delete(u.id), 'Moved to Trash')} title="Move to Trash"><Trash2 className="h-3.5 w-3.5" /></button>}
                        </>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {view === 'parents' && (
        <div className={`${card} space-y-4`}>
          <p className="text-xs text-slate-500">Parents only ever see the report cards of students linked to them here. Create the Parent account first, then link it to the student.</p>
          <div className="grid md:grid-cols-3 gap-3 items-end">
            <Field label="Parent / guardian"><select className={input} value={linkForm.parent} onChange={(e) => setLinkForm({ ...linkForm, parent: e.target.value })}><option value="">Choose…</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}</select></Field>
            <Field label="Student"><select className={input} value={linkForm.student} onChange={(e) => setLinkForm({ ...linkForm, student: e.target.value })}><option value="">Choose…</option>{students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}</select></Field>
            <button className={btnPrimary} disabled={!linkForm.parent || !linkForm.student} onClick={async () => { const ok = await act(() => api.users.addRelationship(Number(linkForm.parent), Number(linkForm.student)), 'Linked'); if (ok) setLinkForm({ parent: '', student: '' }); }}><Link2 className="h-4 w-4" /> Link</button>
          </div>
          {links.length === 0 ? <Empty>No parent links yet.</Empty> : links.map((l) => (
            <div key={l.id} className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-sm">
              <span><b>{l.parent_name}</b> <span className="text-slate-400">→</span> {l.student_name}</span>
              <button className={btnDanger} onClick={() => window.confirm('Remove this link? The parent will lose access to this student\'s report cards.') && act(() => api.users.removeRelationship(l.id), 'Link removed')}>Remove</button>
            </div>
          ))}
        </div>
      )}

      {view === 'trash' && canTrash && (
        <div className={card}>
          {trash.length === 0 ? <Empty>Trash is empty.</Empty> : trash.map((u) => (
            <div key={u.id} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800 text-sm">
              <div><p className="font-bold">{u.name}</p><p className="text-xs text-slate-500">{u.email} · {label(u.role)}</p></div>
              <div className="space-x-2">
                <button className={btnGhost} onClick={() => act(() => api.users.restore(u.id), 'Restored (suspended — activate when ready)')}><RotateCcw className="h-3.5 w-3.5" /> Restore</button>
                {me.role === ROLES.SUPER_ADMIN && <button className={btnDanger} onClick={() => window.confirm(`Permanently delete ${u.name}? This cannot be undone.`) && act(() => api.users.permanentDelete(u.id), 'Permanently deleted')}>Delete forever</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PendingRow({ u, assignable, canActOn, onApprove, onReject }) {
  const [role, setRole] = useState(assignable.includes(u.requested_role) ? u.requested_role : (assignable.includes(ROLES.CUSTOMER) ? ROLES.CUSTOMER : assignable[0]));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-slate-100 dark:border-slate-800 pt-3">
      <div><p className="font-bold">{u.name}</p><p className="text-xs text-slate-500">{u.email} · asked to join as <b>{label(u.requested_role || ROLES.CUSTOMER)}</b></p></div>
      {canActOn && (
        <div className="flex items-center gap-2">
          <select className="text-xs px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" value={role} onChange={(e) => setRole(e.target.value)}>{assignable.map((r) => <option key={r} value={r}>{label(r)}</option>)}</select>
          <button className={btnPrimary} onClick={() => onApprove(role)}>Approve</button>
          <button className={btnDanger} onClick={onReject}>Reject</button>
        </div>
      )}
    </div>
  );
}
