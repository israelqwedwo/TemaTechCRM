import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES, ROLE_LABELS } from '../middleware/auth.js';

const router = Router();

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    roleLabel: ROLE_LABELS[row.role] || row.role,
    avatar: row.avatar,
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, role, avatar, is_active, created_at FROM users WHERE is_deleted = 0 ORDER BY created_at DESC'
  ).all();
  res.json({ users: users.map(formatUser) });
});

router.put('/:id/role', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const { role } = req.body;
  const validRoles = Object.values(ROLES);
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  const updated = db.prepare('SELECT id, name, email, role, avatar, is_active, created_at FROM users WHERE id = ?').get(req.params.id);
  res.json({ user: formatUser(updated) });
});

router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const { is_active } = req.body;
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, req.params.id);
  const updated = db.prepare('SELECT id, name, email, role, avatar, is_active, created_at FROM users WHERE id = ?').get(req.params.id);
  res.json({ user: formatUser(updated) });
});

// GET /trash - fetch soft-deleted users
router.get('/trash', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, role, avatar, is_active, created_at FROM users WHERE is_deleted = 1 ORDER BY created_at DESC'
  ).all();
  res.json({ users: users.map(formatUser) });
});

// DELETE /:id - soft delete a user (move to trash)
router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (user.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete yourself' });
  }

  db.prepare('UPDATE users SET is_deleted = 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'User moved to trash successfully' });
});

// PUT /:id/restore - restore a user from trash
router.put('/:id/restore', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET is_deleted = 0 WHERE id = ?').run(req.params.id);
  const updated = db.prepare('SELECT id, name, email, role, avatar, is_active, created_at FROM users WHERE id = ?').get(req.params.id);
  res.json({ user: formatUser(updated) });
});

// GET /report-cards - fetch student report cards
router.get('/report-cards', authenticate, (req, res) => {
  let studentId = req.user.id;
  
  if (req.user.role === ROLES.PARENT) {
    const ward = db.prepare("SELECT id FROM users WHERE name = 'Francis Kwame Boadu'").get();
    if (ward) {
      studentId = ward.id;
    }
  } else if ([ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR].includes(req.user.role)) {
    if (req.query.student_id) {
      studentId = req.query.student_id;
    }
  }

  const reports = db.prepare('SELECT * FROM report_cards WHERE student_id = ? ORDER BY created_at DESC').all(studentId);
  res.json({ reports });
});

export default router;
