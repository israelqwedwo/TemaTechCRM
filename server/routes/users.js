import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticate, authorize, ROLES, ROLE_LABELS } from '../middleware/auth.js';
import { audit } from '../audit.js';

const router = Router();
const MANAGERS = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const USER_COLUMNS = 'id, name, email, role, avatar, is_active, is_deleted, approval_status, requested_role, approved_at, deleted_at, created_at, can_blog';

// Who may touch whom. Registrars run day-to-day accounts but never the leadership tier.
const PROTECTED_FROM_REGISTRAR = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const ASSIGNABLE_BY = {
  [ROLES.SUPER_ADMIN]: Object.values(ROLES),
  [ROLES.PRINCIPAL]: Object.values(ROLES).filter((r) => ![ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(r)),
  [ROLES.REGISTRAR]: Object.values(ROLES).filter((r) => !PROTECTED_FROM_REGISTRAR.includes(r)),
};

function formatUser(row) {
  return {
    id: row.id, name: row.name, email: row.email, role: row.role,
    roleLabel: ROLE_LABELS[row.role] || row.role, avatar: row.avatar,
    is_active: row.is_active, approval_status: row.approval_status,
    requested_role: row.requested_role, approved_at: row.approved_at,
    deleted_at: row.deleted_at, created_at: row.created_at, can_blog: row.can_blog || 0,
  };
}

function getUser(id) {
  return db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id);
}

function activeSuperAdminCount() {
  return db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'super_admin' AND is_active = 1 AND is_deleted = 0").get().n;
}

/** Returns an error message when the actor may not manage the target, otherwise null. */
function cannotManage(req, target, { allowSelf = false } = {}) {
  if (!target) return 'User not found';
  const actor = req.user;
  if (!allowSelf && Number(target.id) === Number(actor.id)) return 'You cannot perform this action on your own account';
  if (actor.role !== ROLES.SUPER_ADMIN && target.role === ROLES.SUPER_ADMIN) return 'Only a Super Admin can manage a Super Admin account';
  if (actor.role === ROLES.REGISTRAR && PROTECTED_FROM_REGISTRAR.includes(target.role)) return 'Registrars cannot manage leadership accounts';
  return null;
}
const blockStatus = (message) => (message === 'User not found' ? 404 : 403);

function setRole(userId, role, assignedBy) {
  db.prepare('INSERT OR IGNORE INTO roles (code, name, description) VALUES (?, ?, ?)').run(role, ROLE_LABELS[role] || role, `Institutional role: ${ROLE_LABELS[role] || role}`);
  db.prepare('DELETE FROM account_roles WHERE account_id = ?').run(userId);
  const inserted = db.prepare('INSERT INTO account_roles (account_id, role_id, assigned_by) SELECT ?, id, ? FROM roles WHERE code = ?').run(userId, assignedBy, role);
  if (!inserted.changes) throw new Error(`Role ${role} could not be assigned`);
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
  const identity = db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(userId);
  if (!identity?.person_id) return;
  if ([ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.STAFF, ROLES.INSTRUCTOR, ROLES.TEACHER].includes(role)) {
    db.prepare("INSERT OR IGNORE INTO staff_profiles (person_id, job_title, employment_status) VALUES (?, ?, 'active')").run(identity.person_id, role);
  }
  if ([ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT].includes(role)) {
    db.prepare('INSERT OR IGNORE INTO student_profiles (person_id, status) VALUES (?, ?)').run(identity.person_id, role === ROLES.STUDENT ? 'active' : 'graduate');
  }
}

function setAccess(userId, { active, approval }, actorId) {
  db.prepare(`UPDATE users SET is_active = ?, approval_status = ?, approved_at = CASE WHEN ? = 'approved' THEN datetime('now') ELSE approved_at END, approved_by = CASE WHEN ? = 'approved' THEN ? ELSE approved_by END WHERE id = ?`)
    .run(active ? 1 : 0, approval, approval, approval, actorId, userId);
  const accountStatus = approval === 'pending' ? 'pending' : (active ? 'active' : 'suspended');
  db.prepare("UPDATE accounts SET status = ?, updated_at = datetime('now') WHERE id = ?").run(accountStatus, userId);
  if (!active) db.prepare("UPDATE account_sessions SET revoked_at = datetime('now') WHERE account_id = ? AND revoked_at IS NULL").run(userId);
}

// ---------------------------------------------------------------------------
// Directory
// ---------------------------------------------------------------------------
router.get('/', authenticate, authorize(...MANAGERS), (req, res) => {
  const users = db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE is_deleted = 0 ORDER BY CASE approval_status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC`).all();
  res.json({ users: users.map(formatUser), assignableRoles: ASSIGNABLE_BY[req.user.role] || [] });
});

router.get('/trash', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const users = db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE is_deleted = 1 ORDER BY deleted_at DESC, created_at DESC`).all();
  res.json({ users: users.map(formatUser) });
});

// Create a member directly (administrator is the approving authority).
router.post('/', authenticate, authorize(...MANAGERS), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const role = String(req.body?.role || ROLES.STAFF).trim();

  if (!name || !email || !password || !role) return res.status(400).json({ error: 'Name, email, password and role are required' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'A valid email address is required' });
  if (password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
  if (!Object.values(ROLES).includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (!(ASSIGNABLE_BY[req.user.role] || []).includes(role)) return res.status(403).json({ error: `Your role cannot create a ${ROLE_LABELS[role] || role} account` });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email) || db.prepare('SELECT id FROM accounts WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`;
  const passwordHash = bcrypt.hashSync(password, 12);
  const parts = name.split(/\s+/);
  const first = parts.shift() || name;
  const last = parts.join(' ') || null;

  db.exec('BEGIN');
  try {
    const userResult = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, avatar, is_active, is_deleted, approval_status, requested_role, approved_at, approved_by)
      VALUES (?, ?, ?, ?, ?, 1, 0, 'approved', ?, datetime('now'), ?)
    `).run(name, email, passwordHash, role, avatar, role, req.user.id);
    const userId = Number(userResult.lastInsertRowid);
    const person = db.prepare('INSERT INTO people (first_name, last_name, display_name, phone, avatar) VALUES (?, ?, ?, ?, ?)')
      .run(first, last, name, String(req.body?.phone || '').trim() || null, avatar);
    db.prepare("INSERT INTO accounts (id, person_id, email, status, email_verified_at) VALUES (?, ?, ?, 'active', NULL)").run(userId, Number(person.lastInsertRowid), email);
    setRole(userId, role, req.user.id);
    db.exec('COMMIT');
    audit({ actorAccountId: req.user.id, action: 'account.created_by_admin', entityType: 'account', entityId: userId, newValues: { role, email }, req });
    res.status(201).json({ user: formatUser(getUser(userId)), message: 'Member created successfully' });
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A member with that email already exists' });
    res.status(500).json({ error: 'Unable to create member' });
  }
});

// ---------------------------------------------------------------------------
// Role / access management
// ---------------------------------------------------------------------------
router.put('/:id/role', authenticate, authorize(...MANAGERS), (req, res) => {
  const role = String(req.body?.role || '');
  if (!Object.values(ROLES).includes(role)) return res.status(400).json({ error: 'Invalid role' });
  const target = getUser(req.params.id);
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(blockStatus(blocked)).json({ error: blocked });
  if (target.is_deleted) return res.status(409).json({ error: 'Restore this account from Trash before changing its role' });
  if (!(ASSIGNABLE_BY[req.user.role] || []).includes(role)) return res.status(403).json({ error: `Your role cannot assign ${ROLE_LABELS[role] || role}` });
  if (target.role === ROLES.SUPER_ADMIN && role !== ROLES.SUPER_ADMIN && activeSuperAdminCount() <= 1) {
    return res.status(409).json({ error: 'At least one active Super Admin must remain' });
  }
  if (target.role === role) return res.json({ user: formatUser(target), message: 'Role unchanged' });

  db.exec('BEGIN');
  try {
    setRole(target.id, role, req.user.id);
    // A pending account that is given a role is being approved.
    if (target.approval_status === 'pending') setAccess(target.id, { active: true, approval: 'approved' }, req.user.id);
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    return res.status(500).json({ error: 'Unable to change role' });
  }
  audit({ actorAccountId: req.user.id, action: 'account.role_changed', entityType: 'account', entityId: target.id, oldValues: { role: target.role }, newValues: { role }, req });
  res.json({ user: formatUser(getUser(target.id)) });
});

router.put('/:id/status', authenticate, authorize(...MANAGERS), (req, res) => {
  const target = getUser(req.params.id);
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(blockStatus(blocked)).json({ error: blocked });
  if (typeof req.body?.is_active === 'undefined') return res.status(400).json({ error: 'is_active is required' });
  const active = req.body.is_active === true || req.body.is_active === 1 || req.body.is_active === '1';
  if (!active && target.role === ROLES.SUPER_ADMIN && activeSuperAdminCount() <= 1) {
    return res.status(409).json({ error: 'At least one active Super Admin must remain' });
  }
  setAccess(target.id, { active, approval: target.approval_status === 'pending' && active ? 'approved' : target.approval_status }, req.user.id);
  audit({ actorAccountId: req.user.id, action: active ? 'account.activated' : 'account.suspended', entityType: 'account', entityId: target.id, oldValues: { is_active: target.is_active }, newValues: { is_active: active ? 1 : 0 }, req });
  res.json({ user: formatUser(getUser(target.id)) });
});

// Pending registrations: approve (optionally choosing the final role) or reject.
router.post('/:id/approve', authenticate, authorize(...MANAGERS), (req, res) => {
  const target = getUser(req.params.id);
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(blockStatus(blocked)).json({ error: blocked });
  if (target.approval_status !== 'pending') return res.status(409).json({ error: 'This account is not awaiting approval' });
  const role = String(req.body?.role || target.requested_role || ROLES.CUSTOMER);
  if (!(ASSIGNABLE_BY[req.user.role] || []).includes(role)) return res.status(403).json({ error: `Your role cannot assign ${ROLE_LABELS[role] || role}` });
  db.exec('BEGIN');
  try {
    setRole(target.id, role, req.user.id);
    setAccess(target.id, { active: true, approval: 'approved' }, req.user.id);
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    return res.status(500).json({ error: 'Unable to approve account' });
  }
  audit({ actorAccountId: req.user.id, action: 'account.approved', entityType: 'account', entityId: target.id, newValues: { role, requested: target.requested_role }, req });
  res.json({ user: formatUser(getUser(target.id)) });
});

router.post('/:id/reject', authenticate, authorize(...MANAGERS), (req, res) => {
  const target = getUser(req.params.id);
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(blockStatus(blocked)).json({ error: blocked });
  if (target.approval_status !== 'pending') return res.status(409).json({ error: 'This account is not awaiting approval' });
  setAccess(target.id, { active: false, approval: 'rejected' }, req.user.id);
  audit({ actorAccountId: req.user.id, action: 'account.rejected', entityType: 'account', entityId: target.id, newValues: { note: String(req.body?.note || '').slice(0, 300) || null }, req });
  res.json({ user: formatUser(getUser(target.id)) });
});

router.post('/:id/reset-password', authenticate, authorize(...MANAGERS), (req, res) => {
  const targetId = Number(req.params.id);
  const temporaryPassword = String(req.body?.temporary_password || '');
  if (!Number.isInteger(targetId) || targetId < 1) return res.status(400).json({ error: 'Invalid user id' });
  if (temporaryPassword.length < 10) return res.status(400).json({ error: 'Temporary password must be at least 10 characters' });
  const target = getUser(targetId);
  if (!target || target.is_deleted) return res.status(404).json({ error: 'Active account not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Use My Profile to change your own password' });
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(403).json({ error: blocked });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(temporaryPassword, 12), targetId);
  db.prepare("UPDATE account_sessions SET revoked_at = datetime('now') WHERE account_id = ? AND revoked_at IS NULL").run(targetId);
  audit({ actorAccountId: req.user.id, action: 'account.password_reset_by_admin', entityType: 'account', entityId: targetId, req });
  res.json({ success: true, message: 'Temporary password set. Share it securely with the account holder.' });
});

// ---------------------------------------------------------------------------
// Trash (soft delete) and retention
// ---------------------------------------------------------------------------
router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const target = getUser(req.params.id);
  const blocked = cannotManage(req, target);
  if (blocked) return res.status(blockStatus(blocked)).json({ error: blocked });
  if (target.role === ROLES.SUPER_ADMIN && activeSuperAdminCount() <= 1) return res.status(409).json({ error: 'At least one active Super Admin must remain' });
  db.prepare("UPDATE users SET is_deleted = 1, is_active = 0, deleted_at = datetime('now') WHERE id = ?").run(target.id);
  db.prepare("UPDATE accounts SET status = 'deactivated', updated_at = datetime('now') WHERE id = ?").run(target.id);
  db.prepare("UPDATE account_sessions SET revoked_at = datetime('now') WHERE account_id = ? AND revoked_at IS NULL").run(target.id);
  audit({ actorAccountId: req.user.id, action: 'account.moved_to_trash', entityType: 'account', entityId: target.id, oldValues: { email: target.email, role: target.role }, req });
  res.json({ message: 'User moved to trash successfully' });
});

router.put('/:id/restore', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const target = getUser(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (!target.is_deleted) return res.status(409).json({ error: 'This account is not in Trash' });
  // A restored account comes back suspended; an administrator re-activates it deliberately.
  db.prepare('UPDATE users SET is_deleted = 0, deleted_at = NULL, is_active = 0 WHERE id = ?').run(target.id);
  db.prepare("UPDATE accounts SET status = 'suspended', updated_at = datetime('now') WHERE id = ?").run(target.id);
  audit({ actorAccountId: req.user.id, action: 'account.restored', entityType: 'account', entityId: target.id, req });
  res.json({ user: formatUser(getUser(target.id)), message: 'Account restored in a suspended state. Activate it when ready.' });
});

router.delete('/:id/permanent', authenticate, authorize(ROLES.SUPER_ADMIN), (req, res) => {
  const user = db.prepare('SELECT id, is_deleted, deleted_at, email FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!user.is_deleted) return res.status(409).json({ error: 'Only accounts already in Trash can be permanently deleted' });
  if (!user.deleted_at) return res.status(409).json({ error: 'Deletion date is not recorded; keep the account in Trash until its retention date is established' });
  const eligible = db.prepare("SELECT 1 WHERE datetime(?) <= datetime('now', '-30 days')").get(user.deleted_at);
  if (!eligible) return res.status(409).json({ error: 'This account must remain in Trash for 30 days before permanent deletion' });
  try {
    db.exec('BEGIN');
    const account = db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(user.id);
    db.prepare('DELETE FROM users WHERE id = ? AND is_deleted = 1').run(user.id);
    // Remove the identity rows too, otherwise the e-mail address can never be registered again.
    db.prepare('DELETE FROM accounts WHERE id = ?').run(user.id);
    if (account?.person_id) db.prepare('DELETE FROM people WHERE id = ?').run(account.person_id);
    db.exec('COMMIT');
    audit({ actorAccountId: req.user.id, action: 'account.permanently_deleted', entityType: 'account', entityId: user.id, oldValues: { email: user.email }, req });
    res.json({ message: 'Account permanently deleted' });
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    res.status(409).json({ error: 'The account cannot be permanently deleted because other records still depend on it. Preserve the record and review retention rules first.' });
  }
});

// ---------------------------------------------------------------------------
// Parent / guardian links
// ---------------------------------------------------------------------------
router.get('/relationships', authenticate, authorize(...MANAGERS), (_req, res) => {
  const links = db.prepare(`
    SELECT pr.id, pr.relationship_type, pr.status, pr.created_at,
           pa.id AS parent_account_id, pp.display_name AS parent_name, pa.email AS parent_email,
           sa.id AS student_account_id, sp.display_name AS student_name, sa.email AS student_email
    FROM person_relationships pr
    JOIN accounts pa ON pa.person_id = pr.person_id JOIN people pp ON pp.id = pr.person_id
    JOIN accounts sa ON sa.person_id = pr.related_person_id JOIN people sp ON sp.id = pr.related_person_id
    ORDER BY pr.created_at DESC
  `).all();
  res.json({ links });
});

router.post('/relationships', authenticate, authorize(...MANAGERS), (req, res) => {
  const parentId = Number(req.body?.parent_account_id), studentId = Number(req.body?.student_account_id);
  const type = ['parent', 'guardian'].includes(req.body?.relationship_type) ? req.body.relationship_type : 'parent';
  const parent = db.prepare('SELECT a.person_id, u.role FROM accounts a JOIN users u ON u.id = a.id WHERE a.id = ?').get(parentId);
  const student = db.prepare('SELECT a.person_id, u.role FROM accounts a JOIN users u ON u.id = a.id WHERE a.id = ?').get(studentId);
  if (!parent || parent.role !== ROLES.PARENT) return res.status(400).json({ error: 'Choose an account with the Parent / Guardian role' });
  if (!student || ![ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT].includes(student.role)) return res.status(400).json({ error: 'Choose a student or graduate account' });
  try {
    db.prepare('INSERT INTO person_relationships (person_id, related_person_id, relationship_type) VALUES (?, ?, ?)').run(parent.person_id, student.person_id, type);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'This link already exists' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'relationship.created', entityType: 'person_relationship', newValues: { parentId, studentId, type }, req });
  res.status(201).json({ message: 'Parent linked to student' });
});

router.delete('/relationships/:id', authenticate, authorize(...MANAGERS), (req, res) => {
  const result = db.prepare('DELETE FROM person_relationships WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Link not found' });
  audit({ actorAccountId: req.user.id, action: 'relationship.removed', entityType: 'person_relationship', entityId: req.params.id, req });
  res.json({ message: 'Link removed' });
});

// Wards of the signed-in parent: used by the parent portal.
router.get('/my-wards', authenticate, authorize(ROLES.PARENT), (req, res) => {
  const wards = db.prepare(`
    SELECT sa.id AS account_id, sp.display_name AS name, st.id AS student_profile_id
    FROM accounts pa
    JOIN person_relationships pr ON pr.person_id = pa.person_id AND pr.status = 'active'
    JOIN accounts sa ON sa.person_id = pr.related_person_id
    JOIN people sp ON sp.id = sa.person_id
    LEFT JOIN student_profiles st ON st.person_id = sa.person_id
    WHERE pa.id = ?
  `).all(req.user.id);
  res.json({ wards });
});

// Legacy table kept only so old records remain readable; the structured report card is the source of truth.
router.get('/report-cards', authenticate, (req, res) => {
  const studentId = MANAGERS.includes(req.user.role) && req.query.student_id ? req.query.student_id : req.user.id;
  res.json({ reports: db.prepare('SELECT * FROM report_cards WHERE student_id = ? ORDER BY created_at DESC').all(studentId) });
});

export default router;
