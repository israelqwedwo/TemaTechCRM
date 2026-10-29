import { Router } from 'express';
import db from '../db.js';
import { authenticate, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';

// Only these keys may be stored, so a typo cannot create junk keys and the public API stays predictable.
export const SETTING_FIELDS = {
  site_name: 120, site_tagline: 200, site_description: 600, posts_per_page: 3,
  contact_email: 120, contact_phone: 40, contact_address: 300, footer_note: 300, opening_hours: 200,
  hero_title: 120, hero_subtitle: 500, hero_image: 300, logo_url: 300,
  about_history: 2000, mission: 600, vision: 400, core_values: 300, awards: 800, principal_message: 1200,
  stat_students: 20, stat_staff: 20, stat_founded: 10, stat_departments: 10,
  social_facebook: 200, social_x: 200, social_tiktok: 200, social_instagram: 200, social_youtube: 200,
};
const IMAGE_KEYS = ['hero_image', 'logo_url'];
const SAFE_IMAGE = /^(\/(uploads|samples|brand)\/[A-Za-z0-9._-]+|https:\/\/[^\s"'<>]+)$/;
const SOCIAL_KEYS = Object.keys(SETTING_FIELDS).filter((k) => k.startsWith('social_'));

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

  const isStaffView = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.EDITOR, ROLES.MODERATOR, ROLES.AUTHOR].includes(role);
  if (!isStaffView) {
    const publicSettings = {};
    db.prepare('SELECT key, value FROM site_settings').all().forEach((row) => { publicSettings[row.key] = row.value; });
    return res.json({ stats: {}, recentPosts: [], recentComments: [], settings: publicSettings });
  }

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
  const incoming = req.body?.settings;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return res.status(400).json({ error: 'settings object is required' });
  const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const changed = {};
  for (const [key, raw] of Object.entries(incoming)) {
    if (!(key in SETTING_FIELDS)) continue;
    const multiline = ['about_history', 'awards', 'principal_message', 'mission', 'site_description', 'hero_subtitle', 'contact_address'].includes(key);
    const value = multiline ? String(raw ?? '').replace(/<[^>]*>/g, '').replace(/\r/g, '').trim().slice(0, SETTING_FIELDS[key]) : cleanText(raw, SETTING_FIELDS[key]);
    if (IMAGE_KEYS.includes(key) && value && !SAFE_IMAGE.test(value)) return res.status(400).json({ error: 'Images must be uploaded here or be an https link' });
    if (SOCIAL_KEYS.includes(key) && value && !/^https:\/\//.test(value)) return res.status(400).json({ error: 'Social links must start with https://' });
    if (key === 'posts_per_page' && !/^\d{1,2}$/.test(value)) return res.status(400).json({ error: 'Posts per page must be a number' });
    if (key === 'site_name' && !value) return res.status(400).json({ error: 'Site name cannot be empty' });
    upsert.run(key, value);
    changed[key] = value;
  }
  audit({ actorAccountId: req.user.id, action: 'settings.updated', entityType: 'settings', newValues: changed, req });
  res.json({ message: 'Settings updated', settings: changed });
});

export default router;
