import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const logs = db.prepare(`
    SELECT a.*, u.name AS actor_name, u.email AS actor_email
    FROM audit_logs a
    LEFT JOIN users u ON u.id = a.actor_account_id
    ORDER BY a.created_at DESC, a.id DESC
    LIMIT ?
  `).all(limit);
  res.json({ logs });
});

router.get('/security-events', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const events = db.prepare(`
    SELECT s.*, u.name AS account_name, u.email AS account_email
    FROM security_events s
    LEFT JOIN users u ON u.id = s.account_id
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT ?
  `).all(limit);
  res.json({ events });
});

export default router;
