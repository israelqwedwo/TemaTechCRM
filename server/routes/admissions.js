import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get all applications (for Registrar, Principal, Super Admin)
router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const applications = db.prepare('SELECT * FROM admissions_applications ORDER BY date DESC').all();
  res.json({ applications });
});

// Get user's own application
router.get('/my', authenticate, (req, res) => {
  const application = db.prepare('SELECT * FROM admissions_applications WHERE email = ?').get(req.user.email);
  res.json({ application: application || null });
});

// Submit a new application
router.post('/', authenticate, (req, res) => {
  const { course, document } = req.body;
  if (!course || !document) {
    return res.status(400).json({ error: 'Course and document are required' });
  }

  // Check if they already applied
  const existing = db.prepare('SELECT id FROM admissions_applications WHERE email = ?').get(req.user.email);
  if (existing) {
    return res.status(400).json({ error: 'You have already submitted an application' });
  }

  db.prepare(`
    INSERT INTO admissions_applications (name, course, email, status, document)
    VALUES (?, ?, ?, 'Pending Review', ?)
  `).run(req.user.name, course, req.user.email, document);

  const application = db.prepare('SELECT * FROM admissions_applications WHERE email = ?').get(req.user.email);
  res.status(201).json({ application });
});

// Update application status
router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR), (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  db.prepare('UPDATE admissions_applications SET status = ? WHERE id = ?').run(status, req.params.id);
  const application = db.prepare('SELECT * FROM admissions_applications WHERE id = ?').get(req.params.id);
  res.json({ application });
});

export default router;
