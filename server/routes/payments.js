import crypto from 'crypto';
import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';

const router = Router();

router.get('/my', authenticate, (req, res) => {
  const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, id DESC').all(req.user.id);
  res.json({ transactions });
});

router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const transactions = db.prepare('SELECT * FROM transactions ORDER BY date DESC, id DESC').all();
  res.json({ transactions });
});

// Creates a payment record in Pending state. A trusted payment-provider callback
// must be responsible for changing it to Success in a production integration.
router.post('/', authenticate, (req, res) => {
  const type = String(req.body?.type || '').trim();
  const amount = Number(req.body?.amount);
  if (!type || !Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({ error: 'A valid payment type and positive whole-number amount are required' });
  }
  if (amount > 1000000000) return res.status(400).json({ error: 'Amount is outside the permitted range' });

  const reference = `TTI-TX-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  db.prepare(`
    INSERT INTO transactions (reference, user_id, type, amount, status)
    VALUES (?, ?, ?, ?, 'Pending')
  `).run(reference, req.user.id, type, amount);

  const transaction = db.prepare('SELECT * FROM transactions WHERE reference = ?').get(reference);
  audit({ actorAccountId: req.user.id, action: 'payment.created', entityType: 'transaction', entityId: transaction.id, newValues: { amount, type, status: 'Pending' }, req });
  res.status(201).json({ transaction });
});

export default router;
