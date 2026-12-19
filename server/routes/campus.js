import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';
import {
  notify, classAudience, classRoster, guardianAccountIds, parseCsv, isEmail, createResetToken, queueEmail,
  makeBackup, listBackups, backupDir, deliverOutbox, emailConfigured,
} from '../campus.js';

const router = Router();
const OFFICE = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const TEACHERS = [ROLES.INSTRUCTOR, ROLES.TEACHER];
const STUDENTS = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];

// ================= announcements =================
router.get('/announcements', authenticate, (req, res) => {
  let rows;
  const base = `SELECT n.id, n.title, n.body, n.created_at, n.teaching_assignment_id, ac.name AS course_name, p.display_name AS author
    FROM announcements n LEFT JOIN course_teaching_assignments cta ON cta.id = n.teaching_assignment_id LEFT JOIN academic_courses ac ON ac.id = cta.course_id
    JOIN accounts au ON au.id = n.author_account_id JOIN people p ON p.id = au.person_id`;
  if (OFFICE.includes(req.user.role)) rows = db.prepare(`${base} ORDER BY n.id DESC LIMIT 30`).all();
  else if (TEACHERS.includes(req.user.role)) rows = db.prepare(`${base} WHERE n.teaching_assignment_id IS NULL OR cta.instructor_account_id = ? ORDER BY n.id DESC LIMIT 30`).all(req.user.id);
  else {
    const me = db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(req.user.id);
    const persons = [me.person_id, ...db.prepare("SELECT related_person_id AS id FROM person_relationships WHERE person_id = ? AND status = 'active'").all(me.person_id).map((r) => r.id)];
    const ph = persons.map(() => '?').join(',');
    rows = db.prepare(`${base} WHERE n.teaching_assignment_id IS NULL OR EXISTS (
        SELECT 1 FROM course_enrollments ce JOIN student_enrollments se ON se.id = ce.student_enrollment_id JOIN student_profiles sp ON sp.id = se.student_profile_id
        WHERE ce.course_id = cta.course_id AND se.academic_period_id = cta.academic_period_id AND sp.person_id IN (${ph})) ORDER BY n.id DESC LIMIT 30`).all(...persons);
  }
  res.json({ announcements: rows });
});
router.post('/announcements', authenticate, authorize(...OFFICE), (req, res) => {
  const title = cleanText(req.body?.title, 120), body = cleanText(req.body?.body, 1200);
  if (!title || !body) return res.status(400).json({ error: 'Add a title and a message' });
  const classId = null;
  if (!OFFICE.includes(req.user.role)) return res.status(403).json({ error: 'Only the school office can post notices' });
  const recipients = db.prepare("SELECT id FROM accounts WHERE status = 'active' AND id != ?").all(req.user.id).map((r) => r.id);
  const r = db.prepare('INSERT INTO announcements (teaching_assignment_id, title, body, author_account_id) VALUES (?, ?, ?, ?)').run(classId, title, body, req.user.id);
  notify(recipients, { kind: 'notice', title, body: body.slice(0, 200), link: '/dashboard', email: Boolean(classId) });
  audit({ actorAccountId: req.user.id, action: 'announcement.posted', entityType: 'announcement', entityId: r.lastInsertRowid, newValues: { classId, recipients: recipients.length }, req });
  res.status(201).json({ id: Number(r.lastInsertRowid), notified: recipients.length });
});
router.delete('/announcements/:id', authenticate, authorize(...OFFICE), (req, res) => {
  const n = db.prepare('SELECT * FROM announcements WHERE id = ?').get(req.params.id);
  if (!n) return res.status(404).json({ error: 'Notice not found' });
  if (!OFFICE.includes(req.user.role) && Number(n.author_account_id) !== Number(req.user.id)) return res.status(403).json({ error: 'You can only remove your own notices' });
  db.prepare('DELETE FROM announcements WHERE id = ?').run(n.id);
  res.json({ success: true });
});

// ================= notifications =================
router.get('/notifications', authenticate, (req, res) => {
  const items = db.prepare('SELECT id, kind, title, body, link, read_at, created_at FROM notifications WHERE account_id = ? ORDER BY id DESC LIMIT 30').all(req.user.id);
  res.json({ items, unread: db.prepare('SELECT COUNT(*) c FROM notifications WHERE account_id = ? AND read_at IS NULL').get(req.user.id).c });
});
router.post('/notifications/read', authenticate, (req, res) => {
  if (req.body?.all) db.prepare("UPDATE notifications SET read_at = datetime('now') WHERE account_id = ? AND read_at IS NULL").run(req.user.id);
  else for (const id of (Array.isArray(req.body?.ids) ? req.body.ids : []).slice(0, 100)) db.prepare("UPDATE notifications SET read_at = datetime('now') WHERE id = ? AND account_id = ?").run(Number(id), req.user.id);
  res.json({ success: true });
});

// ================= safety: backups, outbox, reset links (Super Admin) =================
const ADMIN = [ROLES.SUPER_ADMIN];
router.get('/admin/overview', authenticate, authorize(...ADMIN), (_req, res) => {
  res.json({
    backups: listBackups(), email_configured: emailConfigured(),
    outbox: db.prepare('SELECT id, to_addr, subject, status, error, created_at FROM outbox ORDER BY id DESC LIMIT 40').all(),
    queued: db.prepare("SELECT COUNT(*) c FROM outbox WHERE status = 'queued'").get().c,
  });
});
router.post('/admin/backup', authenticate, authorize(...ADMIN), (req, res) => {
  try { const b = makeBackup('manual'); audit({ actorAccountId: req.user.id, action: 'backup.created', entityType: 'backup', entityId: b.name, req }); res.status(201).json({ name: b.name, size: b.size }); }
  catch (e) { res.status(500).json({ error: 'Backup failed: ' + e.message }); }
});
router.get('/admin/backup/:name', authenticate, authorize(...ADMIN), (req, res) => {
  const name = path.basename(String(req.params.name));
  const file = path.join(backupDir, name);
  if (!/^tti-[a-z]+-[\w-]+\.db$/.test(name) || !fs.existsSync(file)) return res.status(404).json({ error: 'Backup not found' });
  audit({ actorAccountId: req.user.id, action: 'backup.downloaded', entityType: 'backup', entityId: name, req });
  res.download(file, name);
});
router.post('/admin/send-emails', authenticate, authorize(...ADMIN), async (_req, res) => {
  if (!emailConfigured()) return res.status(409).json({ error: 'Email sending is not set up on this server yet. Messages stay in the list below until an email service is connected.' });
  res.json({ sent: await deliverOutbox() });
});
router.post('/admin/reset-link', authenticate, authorize(...OFFICE), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const acc = db.prepare("SELECT a.id, p.display_name AS name FROM accounts a JOIN people p ON p.id = a.person_id WHERE a.email = ? AND a.status = 'active'").get(email);
  if (!acc) return res.status(404).json({ error: 'No active account has that email' });
  const link = `${process.env.APP_URL || `${req.protocol}://${req.get('host')}`}/reset?token=${createResetToken(acc.id, 60 * 24)}`;
  audit({ actorAccountId: req.user.id, action: 'auth.reset_link_created', entityType: 'account', entityId: acc.id, req });
  res.json({ name: acc.name, link, valid_for: '24 hours' });
});

export default router;
