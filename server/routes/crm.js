import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get all leads (for Staff, Super Admin, Principal)
router.get('/leads', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF), (req, res) => {
  const leads = db.prepare('SELECT * FROM crm_leads ORDER BY created_at DESC').all();
  res.json({ leads });
});

// Create a new lead (public request or contact form)
router.post('/leads', (req, res) => {
  const { name, company, email, phone, source, status = 'New' } = req.body;
  if (!name || !company || !email || !phone || !source) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  db.prepare(`
    INSERT INTO crm_leads (name, company, email, phone, source, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, company, email, phone, source, status);

  const leads = db.prepare('SELECT * FROM crm_leads ORDER BY id DESC LIMIT 1').all();
  res.status(201).json({ lead: leads[0] });
});

// Update lead status
router.put('/leads/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF), (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  db.prepare('UPDATE crm_leads SET status = ? WHERE id = ?').run(status, req.params.id);
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id = ?').get(req.params.id);
  res.json({ lead });
});

export default router;
