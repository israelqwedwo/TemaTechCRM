import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';

const router = Router();

function formatComment(row) {
  return {
    id: row.id,
    post_id: row.post_id,
    post_title: row.post_title,
    user_id: row.user_id,
    user_name: row.user_name,
    content: row.content,
    status: row.status,
    created_at: row.created_at,
  };
}

const commentSelect = `
  SELECT c.*, u.name as user_name, p.title as post_title
  FROM comments c
  LEFT JOIN users u ON c.user_id = u.id
  LEFT JOIN posts p ON c.post_id = p.id
`;

router.get('/post/:postId', (req, res) => {
  const comments = db.prepare(
    `${commentSelect} WHERE c.post_id = ? AND c.status = 'approved' ORDER BY c.created_at DESC`
  ).all(req.params.postId);
  res.json({ comments: comments.map(formatComment) });
});

router.get('/pending', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.MODERATOR, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const comments = db.prepare(
    `${commentSelect} WHERE c.status = 'pending' ORDER BY c.created_at DESC`
  ).all();
  res.json({ comments: comments.map(formatComment) });
});

router.get('/mine', authenticate, (req, res) => {
  const comments = db.prepare(
    `${commentSelect} WHERE c.user_id = ? ORDER BY c.created_at DESC`
  ).all(req.user.id);
  res.json({ comments: comments.map(formatComment) });
});

router.post('/', authenticate, (req, res) => {
  const post_id = req.body?.post_id;
  const content = cleanText(req.body?.content, 1000);
  if (!post_id || !content) {
    return res.status(400).json({ error: 'Post ID and content are required' });
  }

  const post = db.prepare("SELECT id FROM posts WHERE id = ? AND status = 'published'").get(post_id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const result = db.prepare(
    'INSERT INTO comments (post_id, user_id, content, status) VALUES (?, ?, ?, ?)'
  ).run(post_id, req.user.id, content, 'pending');

  const comment = db.prepare(`${commentSelect} WHERE c.id = ?`).get(result.lastInsertRowid);
  res.status(201).json({ comment: formatComment(comment) });
});

router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.MODERATOR, ROLES.EDITOR, ROLES.PRINCIPAL), (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  if (!db.prepare('SELECT id FROM comments WHERE id = ?').get(req.params.id)) return res.status(404).json({ error: 'Comment not found' });
  db.prepare('UPDATE comments SET status = ? WHERE id = ?').run(status, req.params.id);
  audit({ actorAccountId: req.user.id, action: `comment.${status}`, entityType: 'comment', entityId: req.params.id, req });
  const comment = db.prepare(`${commentSelect} WHERE c.id = ?`).get(req.params.id);
  res.json({ comment: formatComment(comment) });
});

export default router;
