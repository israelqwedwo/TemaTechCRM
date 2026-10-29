import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import db from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Tables for attendance, timetable, notices, notifications, e-mail outbox and password resets.
db.exec(`
  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teaching_assignment_id INTEGER NOT NULL,
    course_enrollment_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
    note TEXT,
    marked_by INTEGER,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE (teaching_assignment_id, course_enrollment_id, date),
    FOREIGN KEY (teaching_assignment_id) REFERENCES course_teaching_assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (course_enrollment_id) REFERENCES course_enrollments(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS timetable_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teaching_assignment_id INTEGER NOT NULL,
    weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT,
    FOREIGN KEY (teaching_assignment_id) REFERENCES course_teaching_assignments(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teaching_assignment_id INTEGER,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    author_account_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (teaching_assignment_id) REFERENCES course_teaching_assignments(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    kind TEXT NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    body TEXT,
    link TEXT,
    read_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_account ON notifications(account_id, read_at, id);
  CREATE TABLE IF NOT EXISTS outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_addr TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    error TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    sent_at TEXT
  );
  CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (v) => EMAIL_RE.test(String(v || ''));

/** Queue an e-mail. It is delivered when SMTP is configured; otherwise it waits in the outbox. */
export function queueEmail(to, subject, body) {
  if (!isEmail(to) || /@sample\.tti\.edu\.gh$/i.test(to)) return;
  db.prepare('INSERT INTO outbox (to_addr, subject, body) VALUES (?, ?, ?)').run(to, String(subject).slice(0, 200), String(body).slice(0, 4000));
}

/** In-app notification (and a matching e-mail) for each account. */
export function notify(accountIds, { title, body = '', link = null, kind = 'info', email = true }) {
  const ids = [...new Set((accountIds || []).map(Number).filter(Boolean))];
  if (!ids.length) return 0;
  const ins = db.prepare('INSERT INTO notifications (account_id, kind, title, body, link) VALUES (?, ?, ?, ?, ?)');
  const get = db.prepare('SELECT email FROM accounts WHERE id = ?');
  for (const id of ids) {
    ins.run(id, kind, String(title).slice(0, 160), String(body).slice(0, 600), link);
    if (email) { const a = get.get(id); if (a?.email) queueEmail(a.email, title, `${body}\n\n— Tema Technical Institute portal`); }
  }
  return ids.length;
}

const STUDENT_ACCOUNTS_SQL = `
  SELECT DISTINCT a.id, sp.person_id AS person_id
  FROM course_teaching_assignments cta
  JOIN academic_courses ac ON ac.id = cta.course_id
  JOIN course_enrollments ce ON ce.course_id = cta.course_id
  JOIN student_enrollments se ON se.id = ce.student_enrollment_id AND se.academic_period_id = cta.academic_period_id AND se.program_id = ac.program_id AND se.status = 'active'
  JOIN student_profiles sp ON sp.id = se.student_profile_id
  JOIN accounts a ON a.person_id = sp.person_id
  WHERE cta.id = ?`;

export function guardianAccountIds(personIds) {
  if (!personIds.length) return [];
  const q = db.prepare("SELECT g.id FROM person_relationships pr JOIN accounts g ON g.person_id = pr.person_id WHERE pr.related_person_id = ? AND pr.status = 'active'");
  return personIds.flatMap((p) => q.all(p).map((r) => r.id));
}

/** Students of a class and their guardians. */
export function classAudience(assignmentId) {
  const students = db.prepare(STUDENT_ACCOUNTS_SQL).all(assignmentId);
  return { students: students.map((s) => s.id), guardians: guardianAccountIds(students.map((s) => s.person_id)) };
}

export function classRoster(assignmentId) {
  return db.prepare(`
    SELECT ce.id AS course_enrollment_id, se.student_number, p.display_name AS name, sp.person_id
    FROM course_teaching_assignments cta
    JOIN academic_courses ac ON ac.id = cta.course_id
    JOIN course_enrollments ce ON ce.course_id = cta.course_id
    JOIN student_enrollments se ON se.id = ce.student_enrollment_id AND se.academic_period_id = cta.academic_period_id AND se.program_id = ac.program_id AND se.status = 'active'
    JOIN student_profiles sp ON sp.id = se.student_profile_id
    JOIN people p ON p.id = sp.person_id
    WHERE cta.id = ? ORDER BY p.display_name`).all(assignmentId);
}

// ---------- password reset tokens ----------
export function createResetToken(accountId, minutes = 60) {
  const token = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  db.prepare("INSERT INTO password_resets (account_id, token_hash, expires_at) VALUES (?, ?, datetime('now', ?))").run(accountId, hash, `+${minutes} minutes`);
  return token;
}
export function findResetToken(token) {
  const hash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
  return db.prepare("SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')").get(hash);
}

// ---------- e-mail delivery (optional) ----------
let transport = null;
async function getTransport() {
  if (transport !== null) return transport || null;
  if (!process.env.SMTP_URL) { transport = false; return null; }
  try { const nm = await import('nodemailer'); transport = nm.default.createTransport(process.env.SMTP_URL); } catch { transport = false; }
  return transport || null;
}
export async function deliverOutbox() {
  const t = await getTransport();
  if (!t) return 0;
  const rows = db.prepare("SELECT * FROM outbox WHERE status = 'queued' ORDER BY id LIMIT 20").all();
  let sent = 0;
  for (const m of rows) {
    try {
      await t.sendMail({ from: process.env.MAIL_FROM || 'Tema Technical Institute <no-reply@tti.edu.gh>', to: m.to_addr, subject: m.subject, text: m.body });
      db.prepare("UPDATE outbox SET status='sent', sent_at=datetime('now') WHERE id=?").run(m.id); sent++;
    } catch (e) { db.prepare("UPDATE outbox SET status='failed', error=? WHERE id=?").run(String(e.message).slice(0, 300), m.id); }
  }
  return sent;
}
export const emailConfigured = () => Boolean(process.env.SMTP_URL);

// ---------- backups ----------
export const backupDir = path.join(__dirname, 'backups');
export function makeBackup(label = 'auto') {
  fs.mkdirSync(backupDir, { recursive: true });
  const name = `tti-${label}-${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
  const file = path.join(backupDir, name);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  const all = fs.readdirSync(backupDir).filter((f) => f.endsWith('.db')).sort();
  while (all.length > 14) fs.rmSync(path.join(backupDir, all.shift()), { force: true });
  return { name, file, size: fs.statSync(file).size };
}
export function listBackups() {
  if (!fs.existsSync(backupDir)) return [];
  return fs.readdirSync(backupDir).filter((f) => f.endsWith('.db')).sort().reverse().map((f) => ({ name: f, size: fs.statSync(path.join(backupDir, f)).size, created: fs.statSync(path.join(backupDir, f)).mtime }));
}
export function startBackgroundJobs() {
  if (process.env.NODE_ENV === 'test') return;
  const day = 24 * 60 * 60 * 1000;
  const tick = () => { try { const last = listBackups()[0]; if (!last || Date.now() - new Date(last.created).getTime() > day) makeBackup('auto'); } catch (e) { console.error('Backup failed:', e.message); } };
  setTimeout(tick, 5000).unref(); setInterval(tick, 60 * 60 * 1000).unref();
  setInterval(() => { deliverOutbox().catch(() => {}); }, 60 * 1000).unref();
}

// ---------- tiny CSV reader ----------
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',' || c === ';' || c === '\t') { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell.trim()); if (row.some((x) => x !== '')) rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell.trim()); if (row.some((x) => x !== '')) rows.push(row);
  return rows;
}
