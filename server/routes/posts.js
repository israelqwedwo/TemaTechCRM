import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function formatPost(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    excerpt: row.excerpt,
    status: row.status,
    author_id: row.author_id,
    author_name: row.author_name,
    category_id: row.category_id,
    category_name: row.category_name,
    category_slug: row.category_slug,
    featured_image: row.featured_image,
    created_at: row.created_at,
    updated_at: row.updated_at,
    published_at: row.published_at,
  };
}

const postSelect = `
  SELECT p.*, u.name as author_name, c.name as category_name, c.slug as category_slug
  FROM posts p
  LEFT JOIN users u ON p.author_id = u.id
  LEFT JOIN categories c ON p.category_id = c.id
`;

router.get('/public', (req, res) => {
  const posts = db.prepare(`${postSelect} WHERE p.status = 'published' ORDER BY p.published_at DESC`).all();
  res.json({ posts: posts.map(formatPost) });
});

router.get('/public/:slug', (req, res) => {
  const post = db.prepare(`${postSelect} WHERE p.slug = ? AND p.status = 'published'`).get(req.params.slug);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post: formatPost(post) });
});

router.get('/', authenticate, (req, res) => {
  const { role, id } = req.user;
  let posts;

  if ([ROLES.AUTHOR, ROLES.INSTRUCTOR].includes(role)) {
    posts = db.prepare(`${postSelect} WHERE p.author_id = ? ORDER BY p.updated_at DESC`).all(id);
  } else if ([ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.MODERATOR, ROLES.PRINCIPAL].includes(role)) {
    posts = db.prepare(`${postSelect} ORDER BY p.updated_at DESC`).all();
  } else {
    posts = db.prepare(`${postSelect} WHERE p.status = 'published' ORDER BY p.published_at DESC`).all();
  }

  res.json({ posts: posts.map(formatPost) });
});

router.get('/:id', authenticate, (req, res) => {
  const post = db.prepare(`${postSelect} WHERE p.id = ?`).get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  if ([ROLES.AUTHOR, ROLES.INSTRUCTOR].includes(req.user.role) && post.author_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json({ post: formatPost(post) });
});

router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EDITOR, ROLES.AUTHOR, ROLES.INSTRUCTOR), (req, res) => {
  const { title, content, excerpt, category_id, status = 'draft', featured_image } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  let finalStatus = status;
  if (req.user.role === ROLES.AUTHOR && status === 'published') {
    finalStatus = 'pending';
  }

  const slug = slugify(title) + '-' + Date.now();
  const publishedAt = finalStatus === 'published' ? new Date().toISOString() : null;

  const result = db.prepare(`
    INSERT INTO posts (title, slug, content, excerpt, status, author_id, category_id, published_at, featured_image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, slug, content, excerpt || '', finalStatus, req.user.id, category_id || null, publishedAt, featured_image || null);

  const post = db.prepare(`${postSelect} WHERE p.id = ?`).get(result.lastInsertRowid);
  res.status(201).json({ post: formatPost(post) });
});

router.put('/:id', authenticate, (req, res) => {
  const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Post not found' });

  const canEditAll = [ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL].includes(req.user.role);
  const isOwner = existing.author_id === req.user.id;

  if (!canEditAll && !isOwner) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { title, content, excerpt, category_id, status, featured_image } = req.body;
  let finalStatus = status ?? existing.status;

  if (req.user.role === ROLES.AUTHOR && finalStatus === 'published' && existing.status !== 'published') {
    finalStatus = 'pending';
  }

  const publishedAt = finalStatus === 'published' && !existing.published_at
    ? new Date().toISOString()
    : existing.published_at;

  db.prepare(`
    UPDATE posts SET title = ?, content = ?, excerpt = ?, category_id = ?, status = ?,
    published_at = ?, featured_image = ?, updated_at = datetime('now') WHERE id = ?
  `).run(
    title ?? existing.title,
    content ?? existing.content,
    excerpt ?? existing.excerpt,
    category_id ?? existing.category_id,
    finalStatus,
    publishedAt,
    featured_image ?? existing.featured_image,
    req.params.id
  );

  const post = db.prepare(`${postSelect} WHERE p.id = ?`).get(req.params.id);
  res.json({ post: formatPost(post) });
});

router.delete('/:id', authenticate, (req, res) => {
  const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Post not found' });

  const canDeleteAll = [ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.PRINCIPAL].includes(req.user.role);
  const isOwner = existing.author_id === req.user.id;

  if (!canDeleteAll && !isOwner) {
    return res.status(403).json({ error: 'Access denied' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ message: 'Post deleted' });
});

export default router;
