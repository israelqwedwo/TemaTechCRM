import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import db from '../db.js';

const isProduction = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || (isProduction ? null : 'cms-local-development-secret');
const JWT_ISSUER = process.env.JWT_ISSUER || 'tti-portal';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'tti-web';

if (isProduction && (!JWT_SECRET || JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to a strong value (32+ characters) in production.');
}

function getRole(accountId) {
  return db.prepare(`
    SELECT r.code AS role
    FROM account_roles ar
    JOIN roles r ON r.id = ar.role_id
    WHERE ar.account_id = ?
    ORDER BY CASE WHEN r.code = 'super_admin' THEN 0 ELSE 1 END, r.id
    LIMIT 1
  `).get(accountId)?.role || 'subscriber';
}

function getIdentity(accountId) {
  return db.prepare(`
    SELECT a.id, a.email, a.status, a.person_id, p.display_name AS name, p.avatar,
           sp.id AS student_profile_id, sf.id AS staff_profile_id
    FROM accounts a
    JOIN people p ON p.id = a.person_id
    LEFT JOIN student_profiles sp ON sp.person_id = p.id
    LEFT JOIN staff_profiles sf ON sf.person_id = p.id
    WHERE a.id = ?
  `).get(accountId);
}

export function signToken(user) {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '30m';
  const identity = getIdentity(user.id);
  const role = getRole(user.id);
  const token = jwt.sign(
    { id: user.id, email: identity?.email || user.email, role, name: identity?.name || user.name },
    JWT_SECRET,
    { expiresIn, issuer: JWT_ISSUER, audience: JWT_AUDIENCE, jwtid: jti }
  );
  const decoded = jwt.decode(token);
  db.prepare(`
    INSERT INTO account_sessions (account_id, token_id, expires_at, ip_address, user_agent)
    VALUES (?, ?, datetime(?, 'unixepoch'), NULL, NULL)
  `).run(user.id, jti, decoded.exp);
  return token;
}

export function revokeToken(jti) {
  if (!jti) return;
  db.prepare('UPDATE account_sessions SET revoked_at = datetime(\'now\') WHERE token_id = ?').run(jti);
}

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE });
    const identity = getIdentity(payload.id);
    const session = db.prepare(`SELECT token_id FROM account_sessions WHERE account_id = ? AND token_id = ? AND revoked_at IS NULL AND expires_at > datetime('now')`).get(payload.id, payload.jti);
    if (!identity || identity.status !== 'active' || !session) return res.status(401).json({ error: 'Session is no longer valid' });
    const flags = db.prepare('SELECT can_blog FROM users WHERE id = ?').get(payload.id);
    req.user = { ...payload, role: getRole(payload.id), name: identity.name, email: identity.email, personId: identity.person_id, studentProfileId: identity.student_profile_id, staffProfileId: identity.staff_profile_id, canBlog: !!flags?.can_blog };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
    next();
  };
}

export const PERMISSIONS = Object.freeze({
  USERS_READ: 'users.read', USERS_MANAGE: 'users.manage', ADMISSIONS_READ: 'admissions.read',
  ADMISSIONS_REVIEW: 'admissions.review', PAYMENTS_READ: 'payments.read', PAYMENTS_CREATE: 'payments.create',
  BOOKINGS_READ: 'bookings.read', BOOKINGS_MANAGE: 'bookings.manage', SERVICES_READ: 'services.read', SERVICES_MANAGE: 'services.manage', PORTFOLIOS_VERIFY: 'portfolios.verify', AUDIT_READ: 'audit.read',
});

export function can(permission) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const allowed = db.prepare(`
      SELECT 1 FROM account_roles ar
      JOIN role_permissions rp ON rp.role_id = ar.role_id
      JOIN permissions p ON p.id = rp.permission_id
      WHERE ar.account_id = ? AND p.code = ? LIMIT 1
    `).get(req.user.id, permission);
    if (!allowed) return res.status(403).json({ error: 'Insufficient permissions' });
    next();
  };
}

export const ROLES = {
  SUPER_ADMIN: 'super_admin', EDITOR: 'editor', AUTHOR: 'author', MODERATOR: 'moderator', SUBSCRIBER: 'subscriber', CUSTOMER: 'Customer',
  PRINCIPAL: 'Principal', REGISTRAR: 'Registrar', STAFF: 'Staff', INSTRUCTOR: 'Instructor', TEACHER: 'Teacher', STUDENT: 'Student',
  GRADUATE: 'Graduate', PAST_STUDENT: 'PastStudent', PARENT: 'Parent', EMPLOYER: 'Employer',
};

export const ROLE_LABELS = {
  super_admin: 'Super Admin', editor: 'Editor', author: 'Author', moderator: 'Moderator', subscriber: 'Subscriber', Customer: 'Customer / Service User',
  Principal: 'Principal / Studies Director', Registrar: 'Registrar', Staff: 'Administrative Staff', Instructor: 'Workshop Instructor / Teacher', Teacher: 'Teacher / Instructor',
  Student: 'Student', Graduate: 'TTI Graduate', PastStudent: 'Past Student / Graduate', Parent: 'Parent / Guardian', Employer: 'Recruiter / Employer',
};
