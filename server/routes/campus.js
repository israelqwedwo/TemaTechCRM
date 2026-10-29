import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';
import { enrollApplicant, activePeriod, parseRules, gradeForScore } from '../academicHelpers.js';
import {
  notify, classAudience, classRoster, guardianAccountIds, parseCsv, isEmail, createResetToken, queueEmail,
  makeBackup, listBackups, backupDir, deliverOutbox, emailConfigured,
} from '../campus.js';

const router = Router();
const OFFICE = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const TEACHERS = [ROLES.INSTRUCTOR, ROLES.TEACHER];
const STUDENTS = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const assignmentRow = (id) => db.prepare(`
  SELECT cta.*, ac.code AS course_code, ac.name AS course_name, ac.program_id, per.name AS period_name, p.display_name AS teacher_name
  FROM course_teaching_assignments cta
  JOIN academic_courses ac ON ac.id = cta.course_id
  JOIN academic_periods per ON per.id = cta.academic_period_id
  JOIN accounts a ON a.id = cta.instructor_account_id JOIN people p ON p.id = a.person_id
  WHERE cta.id = ?`).get(id);

function ownClass(req, res) {
  const a = assignmentRow(Number(req.params.id));
  if (!a) { res.status(404).json({ error: 'Class not found' }); return null; }
  if (TEACHERS.includes(req.user.role) && Number(a.instructor_account_id) !== Number(req.user.id)) { res.status(403).json({ error: 'This class is not assigned to you' }); return null; }
  if (!TEACHERS.includes(req.user.role) && !OFFICE.includes(req.user.role)) { res.status(403).json({ error: 'Not allowed' }); return null; }
  return a;
}
const today = () => new Date().toISOString().slice(0, 10);
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(d));

// ================= attendance =================
router.get('/attendance/class/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const a = ownClass(req, res); if (!a) return;
  const date = isDate(req.query.date) ? req.query.date : today();
  const roster = classRoster(a.id);
  const day = db.prepare('SELECT course_enrollment_id, status, note FROM attendance WHERE teaching_assignment_id = ? AND date = ?').all(a.id, date);
  const dayMap = new Map(day.map((d) => [d.course_enrollment_id, d]));
  const sums = db.prepare(`SELECT course_enrollment_id,
      SUM(status IN ('present','late')) AS attended, SUM(status != 'excused') AS counted, SUM(status = 'absent') AS absences
      FROM attendance WHERE teaching_assignment_id = ? GROUP BY course_enrollment_id`).all(a.id);
  const sumMap = new Map(sums.map((s) => [s.course_enrollment_id, s]));
  res.json({
    assignment: { id: a.id, course_name: a.course_name, course_code: a.course_code, period_name: a.period_name },
    date, marked: day.length > 0,
    students: roster.map((r) => {
      const s = sumMap.get(r.course_enrollment_id);
      return { course_enrollment_id: r.course_enrollment_id, name: r.name, student_number: r.student_number,
        status: dayMap.get(r.course_enrollment_id)?.status || null, note: dayMap.get(r.course_enrollment_id)?.note || '',
        attendance_pct: s && s.counted ? Math.round((s.attended / s.counted) * 100) : null, absences: s?.absences || 0 };
    }),
    recent_dates: db.prepare('SELECT DISTINCT date FROM attendance WHERE teaching_assignment_id = ? ORDER BY date DESC LIMIT 8').all(a.id).map((r) => r.date),
  });
});

router.put('/attendance/class/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const a = ownClass(req, res); if (!a) return;
  const date = String(req.body?.date || '');
  if (!isDate(date)) return res.status(400).json({ error: 'Choose a valid date' });
  if (date > new Date(Date.now() + 36e5 * 24).toISOString().slice(0, 10)) return res.status(400).json({ error: 'You cannot take attendance for a future date' });
  const marks = Array.isArray(req.body?.marks) ? req.body.marks : [];
  const roster = new Map(classRoster(a.id).map((r) => [r.course_enrollment_id, r]));
  const allowed = new Set(['present', 'absent', 'late', 'excused']);
  const before = new Map(db.prepare('SELECT course_enrollment_id, status FROM attendance WHERE teaching_assignment_id = ? AND date = ?').all(a.id, date).map((r) => [r.course_enrollment_id, r.status]));
  const newlyAbsent = [];
  db.exec('BEGIN');
  try {
    const up = db.prepare(`INSERT INTO attendance (teaching_assignment_id, course_enrollment_id, date, status, note, marked_by) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(teaching_assignment_id, course_enrollment_id, date) DO UPDATE SET status = excluded.status, note = excluded.note, marked_by = excluded.marked_by, updated_at = datetime('now')`);
    for (const m of marks) {
      const id = Number(m.course_enrollment_id);
      if (!roster.has(id) || !allowed.has(m.status)) continue;
      up.run(a.id, id, date, m.status, cleanText(m.note, 120) || null, req.user.id);
      if (m.status === 'absent' && before.get(id) !== 'absent') newlyAbsent.push(roster.get(id));
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* none */ } return res.status(500).json({ error: 'Could not save attendance' }); }
  for (const s of newlyAbsent) {
    const acc = db.prepare('SELECT id FROM accounts WHERE person_id = ?').get(s.person_id);
    const guardians = guardianAccountIds([s.person_id]);
    if (guardians.length) notify(guardians, { kind: 'attendance', title: `${s.name} was absent`, body: `${s.name} was marked absent in ${a.course_name} on ${date}.`, link: '/dashboard' });
    if (acc) notify([acc.id], { kind: 'attendance', title: `Marked absent in ${a.course_name}`, body: `You were marked absent on ${date}. Speak to your teacher if this is a mistake.`, link: '/dashboard', email: false });
  }
  audit({ actorAccountId: req.user.id, action: 'attendance.saved', entityType: 'teaching_assignment', entityId: a.id, newValues: { date, count: marks.length }, req });
  res.json({ saved: marks.length });
});

function attendanceForPerson(personId) {
  const rows = db.prepare(`
    SELECT ac.name AS course_name, ac.code AS course_code,
      SUM(att.status IN ('present','late')) AS attended, SUM(att.status != 'excused') AS counted,
      SUM(att.status = 'absent') AS absences, SUM(att.status = 'late') AS lates
    FROM attendance att
    JOIN course_enrollments ce ON ce.id = att.course_enrollment_id
    JOIN student_enrollments se ON se.id = ce.student_enrollment_id
    JOIN student_profiles sp ON sp.id = se.student_profile_id
    JOIN academic_courses ac ON ac.id = ce.course_id
    WHERE sp.person_id = ? GROUP BY ac.id ORDER BY ac.name`).all(personId);
  const recent = db.prepare(`
    SELECT att.date, att.status, att.note, ac.name AS course_name
    FROM attendance att JOIN course_enrollments ce ON ce.id = att.course_enrollment_id
    JOIN student_enrollments se ON se.id = ce.student_enrollment_id JOIN student_profiles sp ON sp.id = se.student_profile_id
    JOIN academic_courses ac ON ac.id = ce.course_id
    WHERE sp.person_id = ? AND att.status != 'present' ORDER BY att.date DESC LIMIT 8`).all(personId);
  const total = rows.reduce((t, r) => ({ a: t.a + (r.attended || 0), c: t.c + (r.counted || 0) }), { a: 0, c: 0 });
  return { overall_pct: total.c ? Math.round((total.a / total.c) * 100) : null,
    courses: rows.map((r) => ({ ...r, pct: r.counted ? Math.round((r.attended / r.counted) * 100) : null })), recent };
}
router.get('/attendance/me', authenticate, authorize(...STUDENTS), (req, res) => {
  const me = db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(req.user.id);
  res.json(attendanceForPerson(me.person_id));
});
function wardPerson(req) {
  return db.prepare(`SELECT sa.person_id, p.display_name AS name FROM accounts pa
    JOIN person_relationships pr ON pr.person_id = pa.person_id AND pr.status = 'active'
    JOIN accounts sa ON sa.person_id = pr.related_person_id AND sa.id = ? JOIN people p ON p.id = sa.person_id WHERE pa.id = ?`).get(Number(req.params.accountId), req.user.id);
}
router.get('/attendance/ward/:accountId', authenticate, authorize(ROLES.PARENT), (req, res) => {
  const w = wardPerson(req); if (!w) return res.status(403).json({ error: 'This student is not linked to your account' });
  res.json({ ward: { name: w.name }, ...attendanceForPerson(w.person_id) });
});

// ================= timetable =================
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
router.get('/timetable/class/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const a = ownClass(req, res); if (!a) return;
  res.json({ slots: db.prepare('SELECT id, weekday, start_time, end_time, room FROM timetable_slots WHERE teaching_assignment_id = ? ORDER BY weekday, start_time').all(a.id) });
});
router.put('/timetable/class/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const a = ownClass(req, res); if (!a) return;
  const slots = Array.isArray(req.body?.slots) ? req.body.slots : [];
  if (slots.length > 20) return res.status(400).json({ error: 'A class can have at most 20 lessons a week' });
  const clean = [];
  for (const s of slots) {
    const weekday = Number(s.weekday);
    if (!(weekday >= 1 && weekday <= 7) || !TIME_RE.test(s.start_time) || !TIME_RE.test(s.end_time)) return res.status(400).json({ error: 'Each lesson needs a day, a start time and an end time' });
    if (s.start_time >= s.end_time) return res.status(400).json({ error: 'A lesson must end after it starts' });
    clean.push([weekday, s.start_time, s.end_time, cleanText(s.room, 40) || null]);
  }
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM timetable_slots WHERE teaching_assignment_id = ?').run(a.id);
    const ins = db.prepare('INSERT INTO timetable_slots (teaching_assignment_id, weekday, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)');
    clean.forEach((c) => ins.run(a.id, ...c));
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* none */ } return res.status(500).json({ error: 'Could not save the timetable' }); }
  audit({ actorAccountId: req.user.id, action: 'timetable.saved', entityType: 'teaching_assignment', entityId: a.id, newValues: { lessons: clean.length }, req });
  res.json({ saved: clean.length });
});

const slotSelect = `
  SELECT ts.id, ts.weekday, ts.start_time, ts.end_time, ts.room, ac.name AS course_name, ac.code AS course_code, p.display_name AS teacher_name, cta.id AS assignment_id
  FROM timetable_slots ts JOIN course_teaching_assignments cta ON cta.id = ts.teaching_assignment_id AND cta.status = 'active'
  JOIN academic_courses ac ON ac.id = cta.course_id JOIN accounts a ON a.id = cta.instructor_account_id JOIN people p ON p.id = a.person_id
  JOIN academic_periods per ON per.id = cta.academic_period_id AND per.status = 'active'`;
function studentSlots(personId) {
  return db.prepare(`${slotSelect}
    WHERE EXISTS (SELECT 1 FROM course_enrollments ce JOIN student_enrollments se ON se.id = ce.student_enrollment_id JOIN student_profiles sp ON sp.id = se.student_profile_id
                  WHERE ce.course_id = cta.course_id AND se.academic_period_id = cta.academic_period_id AND sp.person_id = ?)
    ORDER BY ts.weekday, ts.start_time`).all(personId);
}
router.get('/timetable/me', authenticate, (req, res) => {
  let slots = [];
  if (TEACHERS.includes(req.user.role)) slots = db.prepare(`${slotSelect} WHERE cta.instructor_account_id = ? ORDER BY ts.weekday, ts.start_time`).all(req.user.id);
  else if (OFFICE.includes(req.user.role)) slots = db.prepare(`${slotSelect} ORDER BY ts.weekday, ts.start_time`).all();
  else if (STUDENTS.includes(req.user.role)) slots = studentSlots(db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(req.user.id).person_id);
  else if (req.user.role === ROLES.PARENT && req.query.ward) { req.params.accountId = req.query.ward; const w = wardPerson(req); if (!w) return res.status(403).json({ error: 'This student is not linked to your account' }); slots = studentSlots(w.person_id); }
  res.json({ slots, days: DAYS });
});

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
router.post('/announcements', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const title = cleanText(req.body?.title, 120), body = cleanText(req.body?.body, 1200);
  if (!title || !body) return res.status(400).json({ error: 'Add a title and a message' });
  const classId = req.body?.teaching_assignment_id ? Number(req.body.teaching_assignment_id) : null;
  let recipients = [];
  if (classId) {
    req.params.id = classId; const a = ownClass(req, res); if (!a) return;
    const aud = classAudience(a.id); recipients = [...aud.students, ...aud.guardians];
  } else {
    if (!OFFICE.includes(req.user.role)) return res.status(403).json({ error: 'Only the school office can post to the whole school' });
    recipients = db.prepare("SELECT id FROM accounts WHERE status = 'active' AND id != ?").all(req.user.id).map((r) => r.id);
  }
  const r = db.prepare('INSERT INTO announcements (teaching_assignment_id, title, body, author_account_id) VALUES (?, ?, ?, ?)').run(classId, title, body, req.user.id);
  notify(recipients, { kind: 'notice', title, body: body.slice(0, 200), link: '/dashboard', email: Boolean(classId) });
  audit({ actorAccountId: req.user.id, action: 'announcement.posted', entityType: 'announcement', entityId: r.lastInsertRowid, newValues: { classId, recipients: recipients.length }, req });
  res.status(201).json({ id: Number(r.lastInsertRowid), notified: recipients.length });
});
router.delete('/announcements/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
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

// ================= bulk import =================
const MAX_ROWS = 2000;
const normalise = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function readCsv(req, res) {
  const rows = parseCsv(req.body?.csv);
  if (rows.length < 2) { res.status(400).json({ error: 'The file is empty. Use the template: a header row, then one row per student.' }); return null; }
  if (rows.length > MAX_ROWS + 1) { res.status(400).json({ error: `Please import at most ${MAX_ROWS} rows at a time.` }); return null; }
  return { header: rows[0].map(normalise), data: rows.slice(1) };
}

router.post('/import/students', authenticate, authorize(...OFFICE), (req, res) => {
  const csv = readCsv(req, res); if (!csv) return;
  const col = (names) => csv.header.findIndex((h) => names.includes(h));
  const iName = col(['name', 'fullname', 'studentname']), iEmail = col(['email', 'emailaddress']), iProg = col(['programme', 'program', 'programmecode', 'programcode', 'trade']);
  if (iName < 0 || iEmail < 0 || iProg < 0) return res.status(400).json({ error: 'The first row must have the columns: name, email, programme' });
  const progs = db.prepare("SELECT id, code, name FROM academic_programs WHERE status = 'active'").all();
  const seen = new Set();
  const report = csv.data.map((r, i) => {
    const name = cleanText(r[iName], 120), email = String(r[iEmail] || '').trim().toLowerCase(), key = normalise(r[iProg]);
    const prog = progs.find((p) => normalise(p.code) === key || normalise(p.name) === key);
    let error = null;
    if (!name) error = 'Name is missing';
    else if (!isEmail(email)) error = 'Email is not valid';
    else if (!prog) error = `Programme "${r[iProg] || ''}" was not found. Use the programme code, e.g. ${progs[0]?.code || 'WLD'}`;
    else if (seen.has(email)) error = 'This email appears twice in the file';
    else if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email) || db.prepare('SELECT 1 FROM accounts WHERE email = ?').get(email)) error = 'This email already has an account';
    seen.add(email);
    return { row: i + 2, name, email, programme: prog?.name || r[iProg] || '', program_id: prog?.id, error };
  });
  const ok = report.filter((r) => !r.error);
  if (!req.body?.commit) return res.json({ preview: true, total: report.length, valid: ok.length, rows: report.slice(0, 200).map(({ program_id, ...r }) => r), has_active_period: Boolean(activePeriod()) });
  if (!ok.length) return res.status(400).json({ error: 'There are no valid rows to import. Fix the errors and try again.' });
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const created = [];
  db.exec('BEGIN');
  try {
    for (const r of ok) {
      const hash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
      const u = db.prepare("INSERT INTO users (name, email, password_hash, role, avatar, is_active, approval_status) VALUES (?, ?, ?, 'Student', '🎓', 1, 'approved')").run(r.name, r.email, hash);
      const uid = Number(u.lastInsertRowid);
      const [first, ...rest] = r.name.split(/\s+/);
      const p = db.prepare('INSERT INTO people (first_name, last_name, display_name, avatar) VALUES (?, ?, ?, ?)').run(first, rest.join(' ') || null, r.name, '🎓');
      db.prepare("INSERT INTO accounts (id, person_id, email, status, email_verified_at) VALUES (?, ?, ?, 'active', datetime('now'))").run(uid, Number(p.lastInsertRowid), r.email);
      db.prepare("INSERT INTO account_roles (account_id, role_id, assigned_by) SELECT ?, id, ? FROM roles WHERE code = 'Student'").run(uid, req.user.id);
      const outcome = enrollApplicant({ applicant_person_id: Number(p.lastInsertRowid), program_id: r.program_id }, req.user.id);
      const token = createResetToken(uid, 60 * 24 * 14);
      const link = `${origin}/reset?token=${token}`;
      queueEmail(r.email, 'Your Tema Technical Institute portal account', `Hello ${r.name},\n\nYour student account is ready. Choose your password here (the link works for 14 days):\n${link}\n\nThen sign in with ${r.email}.`);
      created.push({ name: r.name, email: r.email, programme: r.programme, link, enrolled: Boolean(outcome?.enrollmentId) });
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* none */ } console.error(e); return res.status(500).json({ error: 'The import failed and nothing was saved' }); }
  audit({ actorAccountId: req.user.id, action: 'import.students', entityType: 'users', newValues: { created: created.length, skipped: report.length - ok.length }, req });
  res.status(201).json({ created: created.length, skipped: report.length - ok.length, accounts: created, enrolled: created.filter((c) => c.enrolled).length });
});

router.post('/import/marks/:id', authenticate, authorize(...TEACHERS, ...OFFICE), (req, res) => {
  const a = ownClass(req, res); if (!a) return;
  const gb = db.prepare('SELECT status FROM gradebook_sets WHERE teaching_assignment_id = ?').get(a.id);
  if (gb && gb.status !== 'DRAFT') return res.status(409).json({ error: 'Marks are locked because they were sent to the registry.' });
  const csv = readCsv(req, res); if (!csv) return;
  const iNo = csv.header.findIndex((h) => ['studentnumber', 'studentno', 'id', 'studentid', 'number'].includes(h));
  if (iNo < 0) return res.status(400).json({ error: 'The first column must be student_number' });
  const assessments = db.prepare('SELECT * FROM assessments WHERE course_id = ? AND academic_period_id = ?').all(a.course_id, a.academic_period_id);
  const cols = csv.header.map((h, i) => ({ i, a: assessments.find((x) => normalise(x.name) === h) })).filter((c) => c.a);
  if (!cols.length) return res.status(400).json({ error: `No column matches a test in this class. Your tests are: ${assessments.map((x) => x.name).join(', ') || '(none yet — add them first)'}` });
  const roster = new Map(classRoster(a.id).map((r) => [normalise(r.student_number), r]));
  const ruleRow = db.prepare("SELECT * FROM academic_grading_rules WHERE program_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").get(a.program_id);
  const rules = ruleRow ? parseRules(ruleRow) : null;
  const problems = [], writes = [];
  csv.data.forEach((r, ri) => {
    const s = roster.get(normalise(r[iNo]));
    if (!s) { problems.push(`Row ${ri + 2}: student number "${r[iNo]}" is not in this class`); return; }
    for (const c of cols) {
      const v = String(r[c.i] ?? '').trim(); if (v === '') continue;
      if (/^(a|abs|absent)$/i.test(v)) { writes.push({ ce: s.course_enrollment_id, as: c.a, score: 0, absent: 1, grade: null }); continue; }
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) { problems.push(`Row ${ri + 2}, ${c.a.name}: "${v}" is not a mark`); continue; }
      if (n > c.a.max_score) { problems.push(`Row ${ri + 2}, ${c.a.name}: ${n} is above the total of ${c.a.max_score}`); continue; }
      writes.push({ ce: s.course_enrollment_id, as: c.a, score: n, absent: 0, grade: rules ? gradeForScore((n / c.a.max_score) * 100, rules) : null });
    }
  });
  if (!req.body?.commit) return res.json({ preview: true, marks: writes.length, students: new Set(writes.map((w) => w.ce)).size, columns: cols.map((c) => c.a.name), problems: problems.slice(0, 30), problem_count: problems.length });
  if (problems.length) return res.status(400).json({ error: `${problems.length} problem(s) found. Nothing was saved. ${problems[0]}` });
  db.exec('BEGIN');
  try {
    for (const w of writes) {
      const old = db.prepare('SELECT id FROM assessment_results WHERE assessment_id = ? AND course_enrollment_id = ?').get(w.as.id, w.ce);
      if (old) db.prepare("UPDATE assessment_results SET score=?, grade=?, absent=?, entered_by=?, updated_at=datetime('now') WHERE id=?").run(w.score, w.grade, w.absent, req.user.id, old.id);
      else db.prepare('INSERT INTO assessment_results (assessment_id, course_enrollment_id, score, grade, absent, entered_by) VALUES (?, ?, ?, ?, ?, ?)').run(w.as.id, w.ce, w.score, w.grade, w.absent, req.user.id);
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* none */ } return res.status(500).json({ error: 'Could not save the marks' }); }
  audit({ actorAccountId: req.user.id, action: 'import.marks', entityType: 'teaching_assignment', entityId: a.id, newValues: { marks: writes.length }, req });
  res.json({ saved: writes.length });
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
