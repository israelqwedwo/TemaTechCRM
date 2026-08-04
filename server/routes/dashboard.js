import { Router } from 'express';
import db from '../db.js';
import { authenticate, ROLES } from '../middleware/auth.js';

const router = Router();

router.get('/public', (req, res) => {
  const settings = {};
  db.prepare('SELECT key, value FROM site_settings').all().forEach((s) => {
    settings[s.key] = s.value;
  });
  res.json({ settings });
});

router.get('/', authenticate, (req, res) => {
  const { role, id } = req.user;

  const stats = {
    users: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
    posts: db.prepare('SELECT COUNT(*) as count FROM posts').get().count,
    published_posts: db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'").get().count,
    draft_posts: db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'draft'").get().count,
    pending_posts: db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'pending'").get().count,
    pages: db.prepare('SELECT COUNT(*) as count FROM pages').get().count,
    categories: db.prepare('SELECT COUNT(*) as count FROM categories').get().count,
    pending_comments: db.prepare("SELECT COUNT(*) as count FROM comments WHERE status = 'pending'").get().count,
    approved_comments: db.prepare("SELECT COUNT(*) as count FROM comments WHERE status = 'approved'").get().count,
  };

  let roleStats = {};

  if (role === ROLES.AUTHOR) {
    roleStats = {
      my_posts: db.prepare('SELECT COUNT(*) as count FROM posts WHERE author_id = ?').get(id).count,
      my_drafts: db.prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND status = 'draft'").get(id).count,
      my_published: db.prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND status = 'published'").get(id).count,
      my_pending: db.prepare("SELECT COUNT(*) as count FROM posts WHERE author_id = ? AND status = 'pending'").get(id).count,
    };
  }

  if (role === ROLES.SUBSCRIBER) {
    roleStats = {
      my_comments: db.prepare('SELECT COUNT(*) as count FROM comments WHERE user_id = ?').get(id).count,
      available_posts: stats.published_posts,
    };
  }

  if (role === ROLES.MODERATOR) {
    roleStats = {
      pending_reviews: stats.pending_posts + stats.pending_comments,
    };
  }

  const recentPosts = db.prepare(`
    SELECT p.id, p.title, p.slug, p.status, p.updated_at, u.name as author_name
    FROM posts p LEFT JOIN users u ON p.author_id = u.id
    ORDER BY p.updated_at DESC LIMIT 5
  `).all();

  const recentComments = db.prepare(`
    SELECT c.id, c.content, c.status, c.created_at, u.name as user_name, p.title as post_title
    FROM comments c
    LEFT JOIN users u ON c.user_id = u.id
    LEFT JOIN posts p ON c.post_id = p.id
    ORDER BY c.created_at DESC LIMIT 5
  `).all();

  const settings = {};
  db.prepare('SELECT key, value FROM site_settings').all().forEach((s) => {
    settings[s.key] = s.value;
  });

  res.json({ stats: { ...stats, ...roleStats }, recentPosts, recentComments, settings });
});

router.put('/settings', authenticate, (req, res) => {
  if (![ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only super admins or principal can update settings' });
  }

  const { settings } = req.body;
  const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');

  for (const [key, value] of Object.entries(settings)) {
    upsert.run(key, value);
  }

  res.json({ message: 'Settings updated' });
});

export default router;
