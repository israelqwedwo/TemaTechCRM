import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get customer's own transaction ledger
router.get('/my', authenticate, (req, res) => {
  const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC').all(req.user.id);
  res.json({ transactions });
});

// Get all transactions (for Registrar, Principal, Super Admin)
router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const transactions = db.prepare('SELECT * FROM transactions ORDER BY date DESC').all();
  res.json({ transactions });
});

// Record a transaction payment (admissions fee, service deposit, tuition fee, etc.)
router.post('/', authenticate, (req, res) => {
  const { type, amount } = req.body;
  if (!type || !amount) {
    return res.status(400).json({ error: 'Type and amount are required' });
  }

  const reference = 'TTI-TX-' + Math.floor(100000 + Math.random() * 900000);

  db.prepare(`
    INSERT INTO transactions (reference, user_id, type, amount, status)
    VALUES (?, ?, ?, ?, 'Success')
  `).run(reference, req.user.id, type, amount);

  const transactions = db.prepare('SELECT * FROM transactions WHERE reference = ?').all(reference);
  res.status(201).json({ transaction: transactions[0] });
});

export default router;
