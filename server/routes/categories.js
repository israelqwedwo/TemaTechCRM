import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

router.get('/', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.json({ categories });
});

router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const { name, slug, description } = req.body;
  if (!name || !slug) {
    return res.status(400).json({ error: 'Name and slug are required' });
  }

  const result = db.prepare(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)'
  ).run(name, slug, description || '');

  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ category });
});

router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ message: 'Category deleted' });
});

export default router;
