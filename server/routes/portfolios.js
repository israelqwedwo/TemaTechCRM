import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { cleanText, cleanLink, cleanImageUrl } from '../sanitize.js';

const OWNER_ROLES = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];
const DIRECTORY_ROLES = [ROLES.EMPLOYER, ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];

function withProjects(p, { contact }) {
  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  const verification = db.prepare('SELECT status FROM portfolio_verifications WHERE portfolio_id = ?').get(p.id);
  const base = { ...p, skills: p.skills ? p.skills.split(', ') : [], certifications: p.certifications ? p.certifications.split(', ') : [], projects, verification_status: verification?.status || 'unverified' };
  if (!contact) { delete base.email; delete base.phone; }
  return base;
}

const router = Router();

// Public showcase: no contact details, so nobody can scrape graduates' phone numbers.
router.get('/public', (_req, res) => {
  res.json({ portfolios: db.prepare('SELECT * FROM portfolios').all().map((p) => withProjects(p, { contact: false })) });
});

// Recruiters and administrators see contact details and verification status.
router.get('/directory', authenticate, authorize(...DIRECTORY_ROLES), (_req, res) => {
  res.json({ portfolios: db.prepare('SELECT * FROM portfolios').all().map((p) => withProjects(p, { contact: true })) });
});

// Get user's own portfolio
router.get('/my', authenticate, (req, res) => {
  const p = db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get(req.user.id);
  if (!p) return res.json({ portfolio: null });

  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.json({
    portfolio: {
      ...p,
      skills: p.skills ? p.skills.split(', ') : [],
      certifications: p.certifications ? p.certifications.split(', ') : [],
      projects
    }
  });
});

// Create or update user's own portfolio
router.put('/my', authenticate, authorize(...OWNER_ROLES), (req, res) => {
  const body = req.body || {};
  const trade = cleanText(body.trade, 100), bio = cleanText(body.bio, 1000);
  const phone = cleanText(body.phone, 40), github = cleanLink(body.github), linkedin = cleanLink(body.linkedin);
  if (!trade) return res.status(400).json({ error: 'Trade is required' });
  if (github === null || linkedin === null) return res.status(400).json({ error: 'Profile links must start with https://' });
  const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((x) => cleanText(x, 60)).filter(Boolean).join(', ');
  const skillsStr = list(body.skills);
  const certsStr = body.certifications === undefined ? undefined : list(body.certifications);

  const existing = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(req.user.name)}`;

  if (existing) {
    db.prepare(`
      UPDATE portfolios
      SET trade = ?, bio = ?, skills = ?, certifications = COALESCE(?, certifications), phone = ?, github = ?, linkedin = ?
      WHERE user_id = ?
    `).run(trade, bio, skillsStr, certsStr ?? null, phone, github, linkedin, req.user.id);
  } else {
    db.prepare(`
      INSERT INTO portfolios (user_id, name, trade, avatar, bio, skills, certifications, email, phone, github, linkedin)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, req.user.name, trade, avatar, bio, skillsStr, certsStr ?? '', req.user.email, phone, github, linkedin);
  }

  const p = db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get(req.user.id);
  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.json({
    portfolio: {
      ...p,
      skills: p.skills ? p.skills.split(', ') : [],
      certifications: p.certifications ? p.certifications.split(', ') : [],
      projects
    }
  });
});

// Add project to own portfolio
router.post('/my/projects', authenticate, authorize(...OWNER_ROLES), (req, res) => {
  const title = cleanText(req.body?.title, 120), description = cleanText(req.body?.description, 1000), image = cleanImageUrl(req.body?.image);
  if (image === undefined) return res.status(400).json({ error: 'Image must be an uploaded picture or an https link' });
  if (!title || !description) {
    return res.status(400).json({ error: 'Give your project a title and a short description' });
  }

  const p = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  if (!p) return res.status(400).json({ error: 'Please create a portfolio first' });

  db.prepare(`
    INSERT INTO portfolio_projects (portfolio_id, title, description, image)
    VALUES (?, ?, ?, ?)
  `).run(p.id, title, description, image || '/samples/hero-workshop.svg');

  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.status(201).json({ projects });
});

// Delete project from own portfolio
router.delete('/my/projects/:id', authenticate, authorize(...OWNER_ROLES), (req, res) => {
  const p = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  if (!p) return res.status(400).json({ error: 'Portfolio not found' });

  db.prepare('DELETE FROM portfolio_projects WHERE id = ? AND portfolio_id = ?').run(req.params.id, p.id);
  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.json({ projects });
});

export default router;
