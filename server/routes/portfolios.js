import { Router } from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Get all public student portfolios
router.get('/public', (req, res) => {
  const portfolios = db.prepare('SELECT * FROM portfolios').all();
  const portfoliosWithProjects = portfolios.map((p) => {
    const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
    return {
      ...p,
      skills: p.skills ? p.skills.split(', ') : [],
      certifications: p.certifications ? p.certifications.split(', ') : [],
      projects
    };
  });
  res.json({ portfolios: portfoliosWithProjects });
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
router.put('/my', authenticate, (req, res) => {
  const { trade, bio, skills, certifications, phone, github, linkedin } = req.body;
  if (!trade) return res.status(400).json({ error: 'Trade is required' });

  const skillsStr = Array.isArray(skills) ? skills.join(', ') : (skills || '');
  const certsStr = Array.isArray(certifications) ? certifications.join(', ') : (certifications || '');

  const existing = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(req.user.name)}`;

  if (existing) {
    db.prepare(`
      UPDATE portfolios
      SET trade = ?, bio = ?, skills = ?, certifications = ?, phone = ?, github = ?, linkedin = ?
      WHERE user_id = ?
    `).run(trade, bio || '', skillsStr, certsStr, phone || '', github || '', linkedin || '', req.user.id);
  } else {
    db.prepare(`
      INSERT INTO portfolios (user_id, name, trade, avatar, bio, skills, certifications, email, phone, github, linkedin)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, req.user.name, trade, avatar, bio || '', skillsStr, certsStr, req.user.email, phone || '', github || '', linkedin || '');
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
router.post('/my/projects', authenticate, (req, res) => {
  const { title, description, image } = req.body;
  if (!title || !description || !image) {
    return res.status(400).json({ error: 'Title, description, and image are required' });
  }

  const p = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  if (!p) return res.status(400).json({ error: 'Please create a portfolio first' });

  db.prepare(`
    INSERT INTO portfolio_projects (portfolio_id, title, description, image)
    VALUES (?, ?, ?, ?)
  `).run(p.id, title, description, image);

  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.status(201).json({ projects });
});

// Delete project from own portfolio
router.delete('/my/projects/:id', authenticate, (req, res) => {
  const p = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(req.user.id);
  if (!p) return res.status(400).json({ error: 'Portfolio not found' });

  db.prepare('DELETE FROM portfolio_projects WHERE id = ? AND portfolio_id = ?').run(req.params.id, p.id);
  const projects = db.prepare('SELECT * FROM portfolio_projects WHERE portfolio_id = ?').all(p.id);
  res.json({ projects });
});

export default router;
