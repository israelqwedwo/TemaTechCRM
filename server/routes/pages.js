import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanHtml, cleanText } from '../sanitize.js';

const router = Router();
const EDITORS = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EDITOR];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function formatPage(row) {
  return { id: row.id, title: row.title, slug: row.slug, content: row.content, status: row.status, author_id: row.author_id, author_name: row.author_name, created_at: row.created_at, updated_at: row.updated_at };
}
const pageSelect = 'SELECT pg.*, u.name as author_name FROM pages pg LEFT JOIN users u ON pg.author_id = u.id';

router.get('/public', (_req, res) => {
  res.json({ pages: db.prepare(`${pageSelect} WHERE pg.status = 'published' ORDER BY pg.title`).all().map(formatPage) });
});

router.get('/public/:slug', (req, res) => {
  const page = db.prepare(`${pageSelect} WHERE pg.slug = ? AND pg.status = 'published'`).get(req.params.slug);
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json({ page: formatPage(page) });
});

router.get('/', authenticate, authorize(...EDITORS), (_req, res) => {
  res.json({ pages: db.prepare(`${pageSelect} ORDER BY pg.updated_at DESC`).all().map(formatPage) });
});

function readPage(body, existing = null) {
  const title = body.title === undefined ? existing?.title : cleanText(body.title, 200);
  const content = body.content === undefined ? existing?.content : cleanHtml(body.content);
  const slug = String(body.slug === undefined ? existing?.slug : body.slug).trim().toLowerCase();
  const status = body.status === undefined ? (existing?.status || 'draft') : body.status;
  if (!title || !content || !slug) return { error: 'Title, content and slug are required' };
  if (!SLUG.test(slug)) return { error: 'Slug may contain only lowercase letters, numbers and hyphens' };
  if (!['draft', 'published'].includes(status)) return { error: 'Invalid status' };
  return { title, content, slug, status };
}

router.post('/', authenticate, authorize(...EDITORS), (req, res) => {
  const data = readPage(req.body || {});
  if (data.error) return res.status(400).json({ error: data.error });
  if (db.prepare('SELECT id FROM pages WHERE slug = ?').get(data.slug)) return res.status(409).json({ error: 'A page with this slug already exists' });
  const result = db.prepare('INSERT INTO pages (title, slug, content, status, author_id) VALUES (?, ?, ?, ?, ?)').run(data.title, data.slug, data.content, data.status, req.user.id);
  audit({ actorAccountId: req.user.id, action: 'page.created', entityType: 'page', entityId: result.lastInsertRowid, newValues: { slug: data.slug, status: data.status }, req });
  res.status(201).json({ page: formatPage(db.prepare(`${pageSelect} WHERE pg.id = ?`).get(result.lastInsertRowid)) });
});

router.put('/:id', authenticate, authorize(...EDITORS), (req, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Page not found' });
  const data = readPage(req.body || {}, existing);
  if (data.error) return res.status(400).json({ error: data.error });
  if (db.prepare('SELECT id FROM pages WHERE slug = ? AND id != ?').get(data.slug, existing.id)) return res.status(409).json({ error: 'A page with this slug already exists' });
  db.prepare("UPDATE pages SET title = ?, content = ?, slug = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(data.title, data.content, data.slug, data.status, existing.id);
  audit({ actorAccountId: req.user.id, action: 'page.updated', entityType: 'page', entityId: existing.id, oldValues: { slug: existing.slug, status: existing.status }, newValues: { slug: data.slug, status: data.status }, req });
  res.json({ page: formatPage(db.prepare(`${pageSelect} WHERE pg.id = ?`).get(existing.id)) });
});

router.delete('/:id', authenticate, authorize(...EDITORS), (req, res) => {
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Page not found' });
  db.prepare('DELETE FROM pages WHERE id = ?').run(existing.id);
  audit({ actorAccountId: req.user.id, action: 'page.deleted', entityType: 'page', entityId: existing.id, oldValues: { slug: existing.slug }, req });
  res.json({ message: 'Page deleted' });
});

export default router;
