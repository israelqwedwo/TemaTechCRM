import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get all bookings (for staff, instructors, super admins)
router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF, ROLES.INSTRUCTOR), (req, res) => {
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY date DESC').all();
  res.json({ bookings });
});

// Get customer's own bookings
router.get('/my', authenticate, (req, res) => {
  const bookings = db.prepare('SELECT * FROM bookings WHERE customer_id = ? ORDER BY date DESC').all(req.user.id);
  res.json({ bookings });
});

// Book a new service
router.post('/', authenticate, (req, res) => {
  const { service, date, amount } = req.body;
  if (!service || !date || !amount) {
    return res.status(400).json({ error: 'Service, date, and amount are required' });
  }

  db.prepare(`
    INSERT INTO bookings (customer_id, customer_name, service, date, status, amount, team_assigned)
    VALUES (?, ?, ?, ?, 'Pending Approval', ?, 'Pending Selection')
  `).run(req.user.id, req.user.name, service, date, amount);

  const bookings = db.prepare('SELECT * FROM bookings WHERE customer_id = ? ORDER BY id DESC LIMIT 1').all(req.user.id);
  res.status(201).json({ booking: bookings[0] });
});

// Update booking status or team assigned
router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF, ROLES.INSTRUCTOR), (req, res) => {
  const { status, team_assigned } = req.body;
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Booking not found' });

  db.prepare(`
    UPDATE bookings SET status = ?, team_assigned = ? WHERE id = ?
  `).run(status ?? existing.status, team_assigned ?? existing.team_assigned, req.params.id);

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  res.json({ booking });
});

export default router;
