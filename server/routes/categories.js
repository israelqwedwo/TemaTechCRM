import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';

const router = Router();
const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

router.get('/', (_req, res) => {
  res.json({ categories: db.prepare('SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count FROM categories c ORDER BY name').all() });
});

router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const name = cleanText(req.body?.name, 80);
  const slug = slugify(String(req.body?.slug || name));
  if (!name || !slug) return res.status(400).json({ error: 'Name is required' });
  if (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)) return res.status(409).json({ error: 'A category with this name already exists' });
  const result = db.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)').run(name, slug, cleanText(req.body?.description, 300));
  audit({ actorAccountId: req.user.id, action: 'category.created', entityType: 'category', entityId: result.lastInsertRowid, newValues: { name }, req });
  res.status(201).json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid) });
});

router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EDITOR), (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  db.prepare('UPDATE posts SET category_id = NULL WHERE category_id = ?').run(existing.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(existing.id);
  audit({ actorAccountId: req.user.id, action: 'category.deleted', entityType: 'category', entityId: existing.id, oldValues: { name: existing.name }, req });
  res.json({ message: 'Category deleted' });
});

export default router;
