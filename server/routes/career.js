import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';

const router = Router();
const verifierRoles = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.INSTRUCTOR];

function portfolioForUser(userId) {
  return db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get(userId);
}

function hydratePortfolio(p) {
  if (!p) return null;
  const projects = db.prepare(`
    SELECT pp.*, COALESCE(pv.status, 'unverified') AS verification_status,
           pv.verified_at, pv.note AS verification_note
    FROM portfolio_projects pp
    LEFT JOIN project_verifications pv ON pv.project_id = pp.id
    WHERE pp.portfolio_id = ? ORDER BY pp.id DESC
  `).all(p.id);
  const skills = db.prepare(`
    SELECT s.id, s.name, s.category, ps.proficiency, ps.verification_status, ps.verified_at
    FROM portfolio_skills ps JOIN skills s ON s.id = ps.skill_id
    WHERE ps.portfolio_id = ? ORDER BY s.name
  `).all(p.id);
  const certifications = db.prepare(`
    SELECT pc.id, c.name, c.issuing_body, c.category, pc.credential_reference,
           pc.issued_date, pc.expiry_date, pc.verification_status, pc.verified_at
    FROM portfolio_certifications pc JOIN certifications c ON c.id = pc.certification_id
    WHERE pc.portfolio_id = ? ORDER BY pc.id DESC
  `).all(p.id);
  const verification = db.prepare('SELECT status, verified_at, note FROM portfolio_verifications WHERE portfolio_id = ?').get(p.id);
  return {
    ...p,
    skills: skills.length ? skills : (p.skills ? p.skills.split(', ').map(name => ({ name, verification_status: 'unverified' })) : []),
    certifications: certifications.length ? certifications : (p.certifications ? p.certifications.split(', ').map(name => ({ name, verification_status: 'unverified' })) : []),
    projects,
    verification: verification || { status: 'unverified', verified_at: null, note: null }
  };
}

router.get('/skills', (_req, res) => {
  res.json({ skills: db.prepare("SELECT * FROM skills WHERE status = 'active' ORDER BY category, name").all() });
});

router.get('/certifications', (_req, res) => {
  res.json({ certifications: db.prepare("SELECT * FROM certifications WHERE status = 'active' ORDER BY name").all() });
});

router.get('/my', authenticate, (req, res) => {
  const p = portfolioForUser(req.user.id);
  res.json({ portfolio: hydratePortfolio(p) });
});

router.post('/my/skills', authenticate, (req, res) => {
  const p = portfolioForUser(req.user.id);
  if (!p) return res.status(400).json({ error: 'Create a portfolio first' });
  const { skill_id, proficiency } = req.body;
  const skill = db.prepare('SELECT id FROM skills WHERE id = ? AND status = ?').get(skill_id, 'active');
  if (!skill) return res.status(400).json({ error: 'Invalid skill' });
  db.prepare(`INSERT INTO portfolio_skills (portfolio_id, skill_id, proficiency) VALUES (?, ?, ?)
              ON CONFLICT(portfolio_id, skill_id) DO UPDATE SET proficiency = excluded.proficiency, verification_status = 'unverified', verified_by = NULL, verified_at = NULL`).run(p.id, skill_id, proficiency || null);
  res.status(201).json({ portfolio: hydratePortfolio(p) });
});

router.delete('/my/skills/:skillId', authenticate, (req, res) => {
  const p = portfolioForUser(req.user.id);
  if (!p) return res.status(404).json({ error: 'Portfolio not found' });
  db.prepare('DELETE FROM portfolio_skills WHERE portfolio_id = ? AND skill_id = ?').run(p.id, req.params.skillId);
  res.json({ portfolio: hydratePortfolio(p) });
});

router.post('/my/certifications', authenticate, (req, res) => {
  const p = portfolioForUser(req.user.id);
  if (!p) return res.status(400).json({ error: 'Create a portfolio first' });
  const { name, issuing_body, credential_reference, issued_date, expiry_date } = req.body;
  if (!name) return res.status(400).json({ error: 'Certification name is required' });
  let cert = db.prepare('SELECT id FROM certifications WHERE lower(name) = lower(?) AND COALESCE(lower(issuing_body), \'\') = COALESCE(lower(?), \'\')').get(name, issuing_body || null);
  if (!cert) {
    const result = db.prepare('INSERT INTO certifications (name, issuing_body) VALUES (?, ?)').run(name.trim(), issuing_body || null);
    cert = { id: Number(result.lastInsertRowid) };
  }
  db.prepare(`INSERT INTO portfolio_certifications (portfolio_id, certification_id, credential_reference, issued_date, expiry_date)
              VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(portfolio_id, certification_id, credential_reference) DO UPDATE SET issued_date = excluded.issued_date, expiry_date = excluded.expiry_date, verification_status = 'unverified', verified_by = NULL, verified_at = NULL`).run(p.id, cert.id, credential_reference || null, issued_date || null, expiry_date || null);
  res.status(201).json({ portfolio: hydratePortfolio(p) });
});

router.post('/:id/verify', authenticate, authorize(...verifierRoles), (req, res) => {
  const portfolio = db.prepare('SELECT id FROM portfolios WHERE id = ?').get(req.params.id);
  if (!portfolio) return res.status(404).json({ error: 'Portfolio not found' });
  const status = String(req.body?.status || '').toLowerCase();
  if (!['verified', 'rejected', 'unverified'].includes(status)) return res.status(400).json({ error: 'Invalid verification status' });
  db.prepare(`INSERT INTO portfolio_verifications (portfolio_id, status, verified_by, verified_at, note, updated_at)
              VALUES (?, ?, ?, CASE WHEN ? = 'verified' THEN datetime('now') ELSE NULL END, ?, datetime('now'))
              ON CONFLICT(portfolio_id) DO UPDATE SET status = excluded.status, verified_by = excluded.verified_by, verified_at = excluded.verified_at, note = excluded.note, updated_at = excluded.updated_at`).run(portfolio.id, status, req.user.id, status, req.body.note || null);
  audit(req, 'portfolio.verification_updated', 'portfolio', portfolio.id, null, { status, note: req.body.note || null });
  res.json({ portfolio: hydratePortfolio(portfolio) });
});

router.post('/projects/:id/verify', authenticate, authorize(...verifierRoles), (req, res) => {
  const project = db.prepare('SELECT id, portfolio_id FROM portfolio_projects WHERE id = ?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  const status = String(req.body?.status || '').toLowerCase();
  if (!['verified', 'rejected', 'unverified'].includes(status)) return res.status(400).json({ error: 'Invalid verification status' });
  db.prepare(`INSERT INTO project_verifications (project_id, status, verified_by, verified_at, note, updated_at)
              VALUES (?, ?, ?, CASE WHEN ? = 'verified' THEN datetime('now') ELSE NULL END, ?, datetime('now'))
              ON CONFLICT(project_id) DO UPDATE SET status = excluded.status, verified_by = excluded.verified_by, verified_at = excluded.verified_at, note = excluded.note, updated_at = excluded.updated_at`).run(project.id, status, req.user.id, status, req.body.note || null);
  audit(req, 'portfolio.project_verification_updated', 'portfolio_project', project.id, null, { status, note: req.body.note || null });
  res.json({ projectId: project.id, status });
});

router.get('/employers', authenticate, authorize(...verifierRoles, ROLES.EMPLOYER), (_req, res) => {
  const organizations = db.prepare(`SELECT o.id, o.name, o.type, o.email, o.phone, o.status FROM organizations o WHERE o.type IN ('employer','industry_partner') ORDER BY o.name`).all();
  res.json({ organizations });
});

router.get('/employment-outcomes/:studentProfileId', authenticate, authorize(...verifierRoles), (req, res) => {
  const outcomes = db.prepare(`SELECT eo.*, o.name AS organization_name FROM employment_outcomes eo LEFT JOIN organizations o ON o.id = eo.organization_id WHERE eo.student_profile_id = ? ORDER BY eo.start_date DESC, eo.id DESC`).all(req.params.studentProfileId);
  res.json({ outcomes });
});

router.post('/employment-outcomes', authenticate, authorize(...verifierRoles), (req, res) => {
  const { student_profile_id, organization_id, employment_type, job_title, start_date, end_date, status, note } = req.body;
  if (!student_profile_id || !job_title || !start_date) return res.status(400).json({ error: 'Student, job title and start date are required' });
  const result = db.prepare(`INSERT INTO employment_outcomes (student_profile_id, organization_id, employment_type, job_title, start_date, end_date, status, verified_by, verified_at, note)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)`).run(student_profile_id, organization_id || null, employment_type || 'employment', job_title, start_date, end_date || null, status || 'verified', req.user.id, note || null);
  audit(req, 'employment.outcome_created', 'employment_outcome', result.lastInsertRowid, null, req.body);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

export default router;
