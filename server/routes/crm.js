import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { publicFormRateLimit } from '../middleware/security.js';
import { cleanText } from '../sanitize.js';

const router = Router();

// Get all leads (for Staff, Super Admin, Principal)
router.get('/leads', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.STAFF), (req, res) => {
  const leads = db.prepare('SELECT * FROM crm_leads ORDER BY created_at DESC').all();
  res.json({ leads });
});

// Create a new lead (public request or contact form)
router.post('/leads', publicFormRateLimit, (req, res) => {
  const name = cleanText(req.body?.name, 120);
  const company = cleanText(req.body?.company, 160);
  const email = cleanText(req.body?.email, 160);
  const phone = cleanText(req.body?.phone, 40);
  const source = cleanText(req.body?.source, 80);
  const status = 'New'; // never client-controlled
  if (!name || !company || !email || !phone || !source) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'A valid email is required' });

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
  if (!['New', 'Contacted', 'Qualified', 'Converted', 'Lost'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

  db.prepare('UPDATE crm_leads SET status = ? WHERE id = ?').run(status, req.params.id);
  const lead = db.prepare('SELECT * FROM crm_leads WHERE id = ?').get(req.params.id);
  res.json({ lead });
});

export default router;
