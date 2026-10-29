import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanHtml, cleanText, cleanImageUrl } from '../sanitize.js';

const router = Router();

const ELEVATED = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EDITOR];          // may publish directly
const REVIEWERS = [...ELEVATED, ROLES.MODERATOR];                              // may approve pending posts
const WRITER_ROLES = [ROLES.AUTHOR, ROLES.INSTRUCTOR, ROLES.TEACHER];         // write by role; anyone else needs can_blog
const STATUSES = ['draft', 'pending', 'published'];

const canWrite = (u) => ELEVATED.includes(u.role) || WRITER_ROLES.includes(u.role) || u.canBlog;
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60) || 'post';

const postSelect = `
  SELECT p.*, u.name as author_name, c.name as category_name, c.slug as category_slug
  FROM posts p
  LEFT JOIN users u ON p.author_id = u.id
  LEFT JOIN categories c ON p.category_id = c.id
`;

function formatPost(row) {
  const { id, title, slug, content, excerpt, status, author_id, author_name, category_id, category_name, category_slug, featured_image, created_at, updated_at, published_at } = row;
  return { id, title, slug, content, excerpt, status, author_id, author_name, category_id, category_name, category_slug, featured_image, created_at, updated_at, published_at };
}

router.get('/public', (_req, res) => {
  res.json({ posts: db.prepare(`${postSelect} WHERE p.status = 'published' ORDER BY p.published_at DESC`).all().map(formatPost) });
});

router.get('/public/:slug', (req, res) => {
  const post = db.prepare(`${postSelect} WHERE p.slug = ? AND p.status = 'published'`).get(req.params.slug);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post: formatPost(post) });
});

// --- Blog writing access (replaces "change my role to author") --------------------------------
router.get('/access/mine', authenticate, (req, res) => {
  const request = db.prepare('SELECT id, status, reason, decision_note, created_at FROM blog_access_requests WHERE account_id = ? ORDER BY id DESC LIMIT 1').get(req.user.id);
  res.json({ canBlog: canWrite(req.user), request: request || null });
});

router.post('/access', authenticate, (req, res) => {
  if (canWrite(req.user)) return res.status(409).json({ error: 'You already have blog writing access' });
  const open = db.prepare("SELECT id FROM blog_access_requests WHERE account_id = ? AND status = 'pending'").get(req.user.id);
  if (open) return res.status(409).json({ error: 'You already have a request awaiting review' });
  const reason = cleanText(req.body?.reason, 500);
  const result = db.prepare('INSERT INTO blog_access_requests (account_id, reason) VALUES (?, ?)').run(req.user.id, reason || null);
  audit({ actorAccountId: req.user.id, action: 'blog.access_requested', entityType: 'blog_access_request', entityId: result.lastInsertRowid, req });
  res.status(201).json({ message: 'Request submitted. You will be able to write posts once TTI approves it.' });
});

router.get('/access', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.EDITOR), (_req, res) => {
  const requests = db.prepare(`
    SELECT r.id, r.status, r.reason, r.created_at, r.decision_note, u.id AS account_id, u.name, u.email, u.role
    FROM blog_access_requests r JOIN users u ON u.id = r.account_id
    ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 200
  `).all();
  res.json({ requests });
});

router.post('/access/:id/decide', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.EDITOR), (req, res) => {
  const decision = req.body?.decision;
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Decision must be approved or rejected' });
  const request = db.prepare('SELECT * FROM blog_access_requests WHERE id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Request not found' });
  if (request.status !== 'pending') return res.status(409).json({ error: 'This request has already been decided' });
  db.prepare("UPDATE blog_access_requests SET status = ?, decided_by = ?, decided_at = datetime('now'), decision_note = ? WHERE id = ?")
    .run(decision, req.user.id, cleanText(req.body?.note, 300) || null, request.id);
  if (decision === 'approved') db.prepare('UPDATE users SET can_blog = 1 WHERE id = ?').run(request.account_id);
  audit({ actorAccountId: req.user.id, action: `blog.access_${decision}`, entityType: 'blog_access_request', entityId: request.id, newValues: { accountId: request.account_id }, req });
  res.json({ message: `Request ${decision}` });
});

router.put('/access/revoke/:accountId', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EDITOR), (req, res) => {
  db.prepare('UPDATE users SET can_blog = 0 WHERE id = ?').run(req.params.accountId);
  audit({ actorAccountId: req.user.id, action: 'blog.access_revoked', entityType: 'account', entityId: req.params.accountId, req });
  res.json({ message: 'Blog access removed' });
});

// --- Posts -----------------------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { role, id } = req.user;
  let posts;
  if (REVIEWERS.includes(role)) posts = db.prepare(`${postSelect} ORDER BY p.updated_at DESC`).all();
  else if (canWrite(req.user)) posts = db.prepare(`${postSelect} WHERE p.author_id = ? ORDER BY p.updated_at DESC`).all(id);
  else posts = db.prepare(`${postSelect} WHERE p.status = 'published' ORDER BY p.published_at DESC`).all();
  res.json({ posts: posts.map(formatPost) });
});

router.get('/:id', authenticate, (req, res) => {
  const post = db.prepare(`${postSelect} WHERE p.id = ?`).get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const privileged = REVIEWERS.includes(req.user.role) || post.author_id === req.user.id;
  if (!privileged && post.status !== 'published') return res.status(404).json({ error: 'Post not found' });
  res.json({ post: formatPost(post) });
});

function readPostBody(body, existing = null) {
  const title = body.title === undefined ? existing?.title : cleanText(body.title, 200);
  const content = body.content === undefined ? existing?.content : cleanHtml(body.content);
  if (!title || !content) return { error: 'Title and content are required' };
  const image = body.featured_image === undefined ? existing?.featured_image ?? null : cleanImageUrl(body.featured_image);
  if (image === undefined) return { error: 'Featured image must be an uploaded image or an https link' };
  const categoryId = body.category_id === undefined ? existing?.category_id ?? null : (body.category_id || null);
  if (categoryId && !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) return { error: 'Category not found' };
  const status = body.status === undefined ? (existing?.status || 'draft') : body.status;
  if (!STATUSES.includes(status)) return { error: 'Invalid status' };
  const excerpt = body.excerpt === undefined ? existing?.excerpt || '' : cleanText(body.excerpt, 400);
  return { title, content, image, categoryId, status, excerpt };
}

router.post('/', authenticate, (req, res) => {
  if (!canWrite(req.user)) return res.status(403).json({ error: 'You do not have blog writing access. Request it from your dashboard.' });
  const data = readPostBody(req.body || {});
  if (data.error) return res.status(400).json({ error: data.error });
  const status = data.status === 'published' && !ELEVATED.includes(req.user.role) ? 'pending' : data.status;
  const slug = `${slugify(data.title)}-${Date.now().toString(36)}`;
  const publishedAt = status === 'published' ? new Date().toISOString() : null;
  const result = db.prepare(`
    INSERT INTO posts (title, slug, content, excerpt, status, author_id, category_id, published_at, featured_image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(data.title, slug, data.content, data.excerpt, status, req.user.id, data.categoryId, publishedAt, data.image);
  audit({ actorAccountId: req.user.id, action: 'post.created', entityType: 'post', entityId: result.lastInsertRowid, newValues: { status }, req });
  res.status(201).json({ post: formatPost(db.prepare(`${postSelect} WHERE p.id = ?`).get(result.lastInsertRowid)) });
});

router.put('/:id', authenticate, (req, res) => {
  const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Post not found' });
  const isOwner = existing.author_id === req.user.id && canWrite(req.user);
  if (!ELEVATED.includes(req.user.role) && !isOwner) return res.status(403).json({ error: 'Access denied' });
  const data = readPostBody(req.body || {}, existing);
  if (data.error) return res.status(400).json({ error: data.error });
  let status = data.status;
  if (status === 'published' && existing.status !== 'published' && !ELEVATED.includes(req.user.role)) status = 'pending';
  // Authors editing an already-published post send it back for review instead of changing live content.
  if (existing.status === 'published' && !ELEVATED.includes(req.user.role)) status = 'pending';
  const publishedAt = status === 'published' && !existing.published_at ? new Date().toISOString() : existing.published_at;
  db.prepare(`UPDATE posts SET title = ?, content = ?, excerpt = ?, category_id = ?, status = ?, published_at = ?, featured_image = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(data.title, data.content, data.excerpt, data.categoryId, status, publishedAt, data.image, existing.id);
  audit({ actorAccountId: req.user.id, action: 'post.updated', entityType: 'post', entityId: existing.id, oldValues: { status: existing.status }, newValues: { status }, req });
  res.json({ post: formatPost(db.prepare(`${postSelect} WHERE p.id = ?`).get(existing.id)) });
});

// Review queue: approve (publish) or send back to draft.
router.put('/:id/review', authenticate, authorize(...REVIEWERS), (req, res) => {
  const decision = req.body?.decision;
  if (!['publish', 'reject'].includes(decision)) return res.status(400).json({ error: 'Decision must be publish or reject' });
  const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Post not found' });
  const status = decision === 'publish' ? 'published' : 'draft';
  db.prepare("UPDATE posts SET status = ?, published_at = CASE WHEN ? = 'published' AND published_at IS NULL THEN datetime('now') ELSE published_at END, updated_at = datetime('now') WHERE id = ?").run(status, status, existing.id);
  audit({ actorAccountId: req.user.id, action: `post.${decision}`, entityType: 'post', entityId: existing.id, oldValues: { status: existing.status }, newValues: { status }, req });
  res.json({ post: formatPost(db.prepare(`${postSelect} WHERE p.id = ?`).get(existing.id)) });
});

router.delete('/:id', authenticate, (req, res) => {
  const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Post not found' });
  if (!ELEVATED.includes(req.user.role) && existing.author_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(existing.id);
  audit({ actorAccountId: req.user.id, action: 'post.deleted', entityType: 'post', entityId: existing.id, oldValues: { title: existing.title }, req });
  res.json({ message: 'Post deleted' });
});

export default router;
