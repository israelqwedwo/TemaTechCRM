import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';

// Programmes only: what the public website lists and what admissions applications point at.
// (Registers, marks, report cards and classes live in a separate school system.)
const router = Router();
const REGISTRAR_ROLES = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
router.get('/programs', (_req, res) => {
  const programs = db.prepare("SELECT * FROM academic_programs WHERE status = 'active' ORDER BY name").all();
  const courses = db.prepare("SELECT * FROM academic_courses WHERE status = 'active' ORDER BY level, code").all();
  res.json({ programs: programs.map(p => ({ ...p, courses: courses.filter(c => c.program_id === p.id) })) });
});

router.post('/programs', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const name = String(req.body?.name || '').trim();
  const category = String(req.body?.category || '').trim() || null;
  const durationYears = Number(req.body?.duration_years);
  const credential = String(req.body?.credential || '').trim() || null;
  if (!code || !name) return res.status(400).json({ error: 'Programme code and name are required' });
  if (!Number.isInteger(durationYears) || durationYears < 1 || durationYears > 8) return res.status(400).json({ error: 'Duration must be a whole number from 1 to 8 years' });
  try {
    const result = db.prepare("INSERT INTO academic_programs (code, name, category, duration_years, credential, status) VALUES (?, ?, ?, ?, ?, 'active')").run(code, name, category, durationYears, credential);
    audit({ actorAccountId: req.user.id, action: 'academic.program.created', entityType: 'academic_program', entityId: result.lastInsertRowid, newValues: { code, name, category, durationYears, credential }, req });
    res.status(201).json({ program: db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(result.lastInsertRowid) });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A programme with that code or name already exists' });
    res.status(500).json({ error: 'Unable to create programme' });
  }
});

router.get('/programs/:id', (req, res) => {
  const program = db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(req.params.id);
  if (!program) return res.status(404).json({ error: 'Program not found' });
  const courses = db.prepare("SELECT * FROM academic_courses WHERE program_id = ? AND status = 'active' ORDER BY level, code").all(req.params.id);
  res.json({ program, courses });
});


// Edit / archive programmes and courses (nothing is hard-deleted because results may depend on them).
router.put('/programs/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Programme not found' });
  const b = req.body || {};
  const name = b.name === undefined ? existing.name : cleanText(b.name, 150);
  const code = b.code === undefined ? existing.code : cleanText(b.code, 30).toUpperCase();
  const duration = b.duration_years === undefined ? existing.duration_years : Number(b.duration_years);
  const status = b.status ?? existing.status;
  if (!name || !code) return res.status(400).json({ error: 'Programme code and name are required' });
  if (!Number.isInteger(duration) || duration < 1 || duration > 8) return res.status(400).json({ error: 'Duration must be a whole number from 1 to 8 years' });
  if (!['active', 'archived'].includes(status)) return res.status(400).json({ error: 'Status must be active or archived' });
  try {
    db.prepare("UPDATE academic_programs SET code = ?, name = ?, category = ?, duration_years = ?, credential = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(code, name, b.category === undefined ? existing.category : (cleanText(b.category, 100) || null), duration, b.credential === undefined ? existing.credential : (cleanText(b.credential, 150) || null), status, existing.id);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A programme with that code or name already exists' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'academic.program.updated', entityType: 'academic_program', entityId: existing.id, oldValues: { name: existing.name, status: existing.status }, newValues: { name, status }, req });
  res.json({ program: db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(existing.id) });
});

export default router
