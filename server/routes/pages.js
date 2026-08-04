import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

function formatPage(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    status: row.status,
    author_id: row.author_id,
    author_name: row.author_name,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const pageSelect = `
  SELECT pg.*, u.name as author_name
  FROM pages pg
  LEFT JOIN users u ON pg.author_id = u.id
`;

router.get('/public', (req, res) => {
  const pages = db.prepare(`${pageSelect} WHERE pg.status = 'published' ORDER BY pg.title`).all();
  res.json({ pages: pages.map(formatPage) });
});

router.get('/public/:slug', (req, res) => {
  const page = db.prepare(`${pageSelect} WHERE pg.slug = ? AND pg.status = 'published'`).get(req.params.slug);
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json({ page: formatPage(page) });
});

router.get('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const pages = db.prepare(`${pageSelect} ORDER BY pg.updated_at DESC`).all();
  res.json({ pages: pages.map(formatPage) });
});

router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const { title, content, slug, status = 'draft' } = req.body;
  if (!title || !content || !slug) {
    return res.status(400).json({ error: 'Title, content, and slug are required' });
  }

  const result = db.prepare(
    'INSERT INTO pages (title, slug, content, status, author_id) VALUES (?, ?, ?, ?, ?)'
  ).run(title, slug, content, status, req.user.id);

  const page = db.prepare(`${pageSelect} WHERE pg.id = ?`).get(result.lastInsertRowid);
  res.status(201).json({ page: formatPage(page) });
});

router.put('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Page not found' });

  const { title, content, slug, status } = req.body;
  db.prepare(`
    UPDATE pages SET title = ?, content = ?, slug = ?, status = ?, updated_at = datetime('now') WHERE id = ?
  `).run(title ?? existing.title, content ?? existing.content, slug ?? existing.slug, status ?? existing.status, req.params.id);

  const page = db.prepare(`${pageSelect} WHERE pg.id = ?`).get(req.params.id);
  res.json({ page: formatPage(page) });
});

router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  db.prepare('DELETE FROM pages WHERE id = ?').run(req.params.id);
  res.json({ message: 'Page deleted' });
});

export default router;
