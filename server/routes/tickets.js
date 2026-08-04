import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get all tickets (for Staff, Super Admin, Principal)
router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF), (req, res) => {
  const tickets = db.prepare('SELECT * FROM tickets ORDER BY date DESC').all();
  res.json({ tickets });
});

// Create a new support ticket
router.post('/', authenticate, (req, res) => {
  const { issue, category, priority = 'Medium' } = req.body;
  if (!issue || !category) {
    return res.status(400).json({ error: 'Issue and category are required' });
  }

  db.prepare(`
    INSERT INTO tickets (name, issue, category, status, priority)
    VALUES (?, ?, ?, 'Open', ?)
  `).run(req.user.name, issue, category, priority);

  const tickets = db.prepare('SELECT * FROM tickets ORDER BY id DESC LIMIT 1').all();
  res.status(201).json({ ticket: tickets[0] });
});

// Update ticket status
router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF), (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  db.prepare('UPDATE tickets SET status = ? WHERE id = ?').run(status, req.params.id);
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  res.json({ ticket });
});

export default router;
