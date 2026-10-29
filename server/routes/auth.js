import { STICKER_GROUPS, STICKER_SET, PHOTO_ROLES } from '../avatars.js';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticate, signToken, revokeToken, ROLES, ROLE_LABELS } from '../middleware/auth.js';
import { loginRateLimit, registerRateLimit } from '../middleware/security.js';
import { isEmail, queueEmail, createResetToken, findResetToken, deliverOutbox } from '../campus.js';
import { audit, securityEvent } from '../audit.js';

const router = Router();

function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, email: row.email, role: row.role,
    roleLabel: ROLE_LABELS[row.role] || row.role, avatar: row.avatar, created_at: row.created_at, approvalStatus: row.approval_status, requestedRole: row.requested_role, canBlog: !!row.can_blog,
  };
}

router.post('/register', registerRateLimit, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const requestedRole = String(req.body?.requested_role || ROLES.CUSTOMER).trim();
  const allowedRequestedRoles = [ROLES.CUSTOMER, ROLES.STUDENT, ROLES.PARENT, ROLES.EMPLOYER];
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });
  if (!allowedRequestedRoles.includes(requestedRole)) return res.status(400).json({ error: 'Invalid requested account type' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'A valid email address is required' });
  if (password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email) || db.prepare('SELECT id FROM accounts WHERE email = ?').get(email)) return res.status(409).json({ error: 'Email already registered' });

  const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`;
  const passwordHash = bcrypt.hashSync(password, 12);
  db.exec('BEGIN');
  try {
    const result = db.prepare("INSERT INTO users (name, email, password_hash, role, avatar, is_active, is_deleted, approval_status, requested_role) VALUES (?, ?, ?, ?, ?, 0, 0, 'pending', ?)").run(name, email, passwordHash, ROLES.CUSTOMER, avatar, requestedRole);
    const userId = Number(result.lastInsertRowid);
    const parts = name.split(/\s+/);
    const first = parts.shift() || name;
    const last = parts.join(' ') || null;
    const person = db.prepare('INSERT INTO people (first_name, last_name, display_name, avatar) VALUES (?, ?, ?, ?)').run(first, last, name, avatar);
    db.prepare(`INSERT INTO accounts (id, person_id, email, status, email_verified_at) VALUES (?, ?, ?, 'pending', NULL)`).run(userId, person.lastInsertRowid, email);
    db.prepare(`INSERT OR IGNORE INTO account_roles (account_id, role_id) SELECT ?, id FROM roles WHERE code = ?`).run(userId, ROLES.CUSTOMER);
    db.exec('COMMIT');

    const user = db.prepare('SELECT id, name, email, role, avatar, created_at, approval_status, requested_role, can_blog FROM users WHERE id = ?').get(userId);
    audit({ actorAccountId: user.id, action: 'account.registered', entityType: 'account', entityId: user.id, newValues: { role: user.role, requestedRole }, req });
    res.status(201).json({ user: formatUser(user), pendingApproval: true, message: 'Account created and submitted for approval. You will be able to sign in after TTI approves your account.' });
  } catch (error) {
    db.exec('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', loginRateLimit, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_deleted = 0').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    securityEvent({ eventType: 'login_failed', req, metadata: { email } });
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.approval_status === 'pending') return res.status(403).json({ error: 'Your account is pending TTI approval. Please wait for an administrator to approve your access.' });
  if (user.approval_status === 'rejected') return res.status(403).json({ error: 'Your registration was not approved. Please contact TTI administration.' });
  if (!user.is_active) return res.status(403).json({ error: 'Your account is currently suspended. Please contact TTI administration.' });

  const token = signToken(user);
  db.prepare("UPDATE accounts SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(user.id);
  const session = db.prepare('SELECT token_id FROM account_sessions WHERE account_id = ? ORDER BY id DESC LIMIT 1').get(user.id);
  if (session) db.prepare('UPDATE account_sessions SET ip_address = ?, user_agent = ? WHERE token_id = ?').run(req.ip, req.get('user-agent') || null, session.token_id);
  audit({ actorAccountId: user.id, action: 'auth.login', entityType: 'account', entityId: user.id, req });
  securityEvent({ accountId: user.id, eventType: 'login_success', req });
  res.json({ user: formatUser(user), token });
});

router.post('/logout', authenticate, (req, res) => {
  revokeToken(req.user.jti);
  audit({ actorAccountId: req.user.id, action: 'auth.logout', entityType: 'account', entityId: req.user.id, req });
  res.json({ success: true });
});




router.get('/profile', authenticate, (req, res) => {
  const row = db.prepare(`
    SELECT a.id, a.email, a.status, p.first_name, p.middle_name, p.last_name,
           p.display_name, p.phone, p.avatar, u.role, u.created_at
    FROM accounts a
    JOIN people p ON p.id = a.person_id
    JOIN users u ON u.id = a.id
    WHERE a.id = ? AND u.is_deleted = 0
  `).get(req.user.id);
  if (!row) return res.status(404).json({ error: 'Profile not found' });
  res.json({ profile: { ...row, roleLabel: ROLE_LABELS[row.role] || row.role }, stickerGroups: STICKER_GROUPS, canUploadPhoto: PHOTO_ROLES.includes(row.role) });
});

router.put('/profile', authenticate, (req, res) => {
  const displayName = String(req.body?.name ?? '').trim();
  const phone = String(req.body?.phone ?? '').trim();
  const avatar = String(req.body?.avatar ?? '').trim();
  if (!displayName) return res.status(400).json({ error: 'Name is required' });
  if (displayName.length > 120) return res.status(400).json({ error: 'Name is too long' });
  if (phone.length > 40) return res.status(400).json({ error: 'Phone number is too long' });

  const current = db.prepare(`SELECT a.person_id, u.name, u.avatar FROM accounts a JOIN users u ON u.id = a.id WHERE a.id = ?`).get(req.user.id);
  if (!current) return res.status(404).json({ error: 'Profile not found' });
  if (avatar && avatar !== current.avatar && !STICKER_SET.has(avatar)) {
    const uploaded = /^\/uploads\/([a-f0-9-]+\.(?:jpg|png|webp|gif))$/i.exec(avatar);
    const ownsFile = uploaded && db.prepare('SELECT 1 FROM files WHERE storage_name = ? AND owner_id = ?').get(uploaded[1], req.user.id);
    if (!uploaded || !ownsFile) return res.status(400).json({ error: 'Please pick one of the stickers' });
    if (!PHOTO_ROLES.includes(req.user.role)) return res.status(403).json({ error: 'Students can choose a sticker as their profile picture. Photos are for staff, teachers, graduates and employers.' });
  }
  const nextAvatar = avatar || current.avatar;
  db.exec('BEGIN');
  try {
    const parts = displayName.split(/\s+/);
    const first = parts.shift() || displayName;
    const last = parts.join(' ') || null;
    db.prepare(`UPDATE people SET first_name = ?, last_name = ?, display_name = ?, phone = ?, avatar = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(first, last, displayName, phone || null, nextAvatar, current.person_id);
    db.prepare(`UPDATE users SET name = ?, avatar = ? WHERE id = ?`).run(displayName, nextAvatar, req.user.id);
    db.prepare('UPDATE portfolios SET avatar = ?, name = ? WHERE user_id = ?').run(nextAvatar, displayName, req.user.id);
    db.exec('COMMIT');
    audit({ actorAccountId: req.user.id, action: 'profile.updated', entityType: 'account', entityId: req.user.id, oldValues: { name: current.name, avatar: current.avatar }, newValues: { name: displayName, phone: phone || null, avatar: nextAvatar }, req });
    const updated = db.prepare(`SELECT id, name, email, role, avatar, created_at, approval_status, requested_role, can_blog FROM users WHERE id = ?`).get(req.user.id);
    res.json({ user: formatUser(updated), message: 'Profile updated successfully' });
  } catch (error) {
    db.exec('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Unable to update profile' });
  }
});

router.delete('/profile', authenticate, (req, res) => {
  const currentPassword = String(req.body?.current_password || '');
  if (!currentPassword) return res.status(400).json({ error: 'Enter your current password to deactivate this account' });
  const user = db.prepare('SELECT id, email, role, password_hash, name FROM users WHERE id = ? AND is_deleted = 0').get(req.user.id);
  if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) return res.status(401).json({ error: 'Current password is incorrect' });
  if ([ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(user.role)) {
    return res.status(403).json({ error: 'Institutional administrator accounts cannot be self-deleted. Ask another authorized administrator to manage this account.' });
  }
  db.exec('BEGIN');
  try {
    db.prepare("UPDATE users SET is_deleted = 1, is_active = 0, approval_status = 'rejected', deleted_at = datetime('now') WHERE id = ?").run(user.id);
    db.prepare("UPDATE accounts SET status = 'deactivated', updated_at = datetime('now') WHERE id = ?").run(user.id);
    db.prepare("UPDATE account_sessions SET revoked_at = datetime('now') WHERE account_id = ? AND revoked_at IS NULL").run(user.id);
    db.exec('COMMIT');
    audit({ actorAccountId: user.id, action: 'profile.self_deactivated', entityType: 'account', entityId: user.id, newValues: { email: user.email, role: user.role }, req });
    securityEvent({ accountId: user.id, eventType: 'account_self_deactivated', req });
    res.json({ success: true, message: 'Your account has been deactivated. You have been signed out.' });
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('Profile deactivation failed:', error.message);
    res.status(500).json({ error: 'Unable to deactivate this account' });
  }
});

router.put('/password', authenticate, (req, res) => {
  const currentPassword = String(req.body?.current_password || '');
  const newPassword = String(req.body?.new_password || '');
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Current password and new password are required' });
  if (newPassword.length < 10) return res.status(400).json({ error: 'New password must be at least 10 characters' });
  const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ? AND is_deleted = 0').get(req.user.id);
  if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) return res.status(401).json({ error: 'Current password is incorrect' });
  if (bcrypt.compareSync(newPassword, user.password_hash)) return res.status(400).json({ error: 'New password must be different from the current password' });
  const passwordHash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, req.user.id);
  db.prepare('UPDATE account_sessions SET revoked_at = datetime(\'now\') WHERE account_id = ? AND revoked_at IS NULL').run(req.user.id);
  audit({ actorAccountId: req.user.id, action: 'auth.password_changed', entityType: 'account', entityId: req.user.id, req });
  res.json({ success: true, forceRelogin: true, message: 'Password changed. Please sign in again.' });
});

router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, avatar, created_at, approval_status, requested_role, can_blog FROM users WHERE id = ? AND is_active = 1 AND is_deleted = 0').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: formatUser(user) });
});

// ---- Forgot / reset password (the link is e-mailed, or created by the school office) ----
router.post('/forgot', registerRateLimit, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const generic = { message: 'If that email belongs to an account, a reset link has been sent. It works for 1 hour.' };
  if (!isEmail(email)) return res.json(generic);
  const acc = db.prepare("SELECT a.id FROM accounts a JOIN users u ON u.id = a.id WHERE a.email = ? AND a.status = 'active' AND u.is_active = 1 AND u.is_deleted = 0").get(email);
  if (acc) {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    queueEmail(email, 'Reset your TTI portal password', `Someone asked to reset the password for this email.\n\nChoose a new password here (valid for 1 hour):\n${origin}/reset?token=${createResetToken(acc.id, 60)}\n\nIf this was not you, ignore this message.`);
    audit({ actorAccountId: acc.id, action: 'auth.reset_requested', entityType: 'account', entityId: acc.id, req });
    deliverOutbox().catch(() => {});
  }
  res.json(generic);
});

router.post('/reset', (req, res) => {
  const password = String(req.body?.password || '');
  if (password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
  const row = findResetToken(req.body?.token);
  if (!row) return res.status(400).json({ error: 'This link has expired or was already used. Ask for a new one.' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 12), row.account_id);
  db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE account_id = ? AND used_at IS NULL").run(row.account_id);
  db.prepare("UPDATE account_sessions SET revoked_at = datetime('now') WHERE account_id = ? AND revoked_at IS NULL").run(row.account_id);
  audit({ actorAccountId: row.account_id, action: 'auth.password_reset', entityType: 'account', entityId: row.account_id, req });
  res.json({ success: true, message: 'Your password has been changed. You can sign in now.' });
});

export default router;
