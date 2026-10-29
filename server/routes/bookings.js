import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';

const router = Router();

router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF, ROLES.INSTRUCTOR), (req, res) => {
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY date DESC').all();
  res.json({ bookings });
});

router.get('/my', authenticate, (req, res) => {
  const bookings = db.prepare('SELECT * FROM bookings WHERE customer_id = ? ORDER BY date DESC').all(req.user.id);
  res.json({ bookings });
});

// Customers submit a service request; they do not set the commercial price.
// The amount remains 0 until an authorized TTI staff member establishes a quote.
router.post('/', authenticate, (req, res) => {
  const service = String(req.body?.service || '').trim();
  const date = String(req.body?.date || '').trim();
  if (!service || !date) return res.status(400).json({ error: 'Service and date are required' });
  if (service.length > 200 || date.length > 40) return res.status(400).json({ error: 'Invalid service request' });

  const result = db.prepare(`
    INSERT INTO bookings (customer_id, customer_name, service, date, status, amount, team_assigned)
    VALUES (?, ?, ?, ?, 'Pending Quote', 0, 'Pending Selection')
  `).run(req.user.id, req.user.name, service, date);
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
  audit({ actorAccountId: req.user.id, action: 'booking.requested', entityType: 'booking', entityId: booking.id, newValues: { service, date, status: booking.status }, req });
  res.status(201).json({ booking });
});

router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF, ROLES.INSTRUCTOR), (req, res) => {
  const { status, team_assigned, amount } = req.body;
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Booking not found' });
  const nextAmount = amount === undefined ? existing.amount : Number(amount);
  if (!Number.isSafeInteger(nextAmount) || nextAmount < 0) return res.status(400).json({ error: 'Amount must be a non-negative whole number' });
  if (status === undefined && team_assigned === undefined && amount === undefined) return res.status(400).json({ error: 'No changes supplied' });

  db.prepare('UPDATE bookings SET status = ?, team_assigned = ?, amount = ? WHERE id = ?').run(status ?? existing.status, team_assigned ?? existing.team_assigned, nextAmount, req.params.id);
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  audit({ actorAccountId: req.user.id, action: 'booking.updated', entityType: 'booking', entityId: booking.id, oldValues: { status: existing.status, team_assigned: existing.team_assigned, amount: existing.amount }, newValues: { status: booking.status, team_assigned: booking.team_assigned, amount: booking.amount }, req });
  res.json({ booking });
});

export default router;
