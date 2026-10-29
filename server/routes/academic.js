import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { notify, classAudience } from '../campus.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';
import { nextStudentNumber, syncCourseEnrollments, parseRules, gradeForScore, buildReportCards, enrollApplicant } from '../academicHelpers.js';

const router = Router();
const REGISTRAR_ROLES = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const TEACHING_ROLES = [ROLES.INSTRUCTOR, ROLES.TEACHER];
const ACADEMIC_STAFF = [...REGISTRAR_ROLES, ...TEACHING_ROLES];

function ensureStudentProfile(userId) {
  const existing = db.prepare('SELECT * FROM student_profiles WHERE person_id = (SELECT person_id FROM accounts WHERE id = ?)').get(userId);
  if (existing) return existing;
  const account = db.prepare('SELECT person_id FROM accounts WHERE id = ?').get(userId);
  if (!account) return null;
  const result = db.prepare("INSERT INTO student_profiles (person_id, status) VALUES (?, 'active')").run(account.person_id);
  return db.prepare('SELECT * FROM student_profiles WHERE id = ?').get(result.lastInsertRowid);
}


function getAssignment(id) {
  return db.prepare(`
    SELECT cta.*, ac.code AS course_code, ac.name AS course_name, ac.program_id,
           ap.name AS program_name, per.name AS period_name,
           p.display_name AS instructor_name
    FROM course_teaching_assignments cta
    JOIN academic_courses ac ON ac.id = cta.course_id
    JOIN academic_programs ap ON ap.id = ac.program_id
    JOIN academic_periods per ON per.id = cta.academic_period_id
    JOIN accounts a ON a.id = cta.instructor_account_id
    JOIN people p ON p.id = a.person_id
    WHERE cta.id = ?
  `).get(id);
}

function ensureGradebookSet(assignmentId) {
  let row = db.prepare('SELECT * FROM gradebook_sets WHERE teaching_assignment_id = ?').get(assignmentId);
  if (!row) {
    const result = db.prepare('INSERT INTO gradebook_sets (teaching_assignment_id, status) VALUES (?, \'DRAFT\')').run(assignmentId);
    row = db.prepare('SELECT * FROM gradebook_sets WHERE id = ?').get(result.lastInsertRowid);
  }
  return row;
}

router.get('/programs', (_req, res) => {
  const programs = db.prepare("SELECT * FROM academic_programs WHERE status = 'active' ORDER BY name").all();
  const courses = db.prepare("SELECT * FROM academic_courses WHERE status = 'active' ORDER BY level, code").all();
  res.json({ programs: programs.map(p => ({ ...p, courses: courses.filter(c => c.program_id === p.id) })) });
});

router.post('/programs', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const name = String(req.body?.name || '').trim();
  const category = String(req.body?.category || '').trim() || null;
  const durationYears = Number(req.body?.duration_years);
  const credential = String(req.body?.credential || '').trim() || null;
  if (!code || !name) return res.status(400).json({ error: 'Programme code and name are required' });
  if (!Number.isInteger(durationYears) || durationYears < 1 || durationYears > 8) return res.status(400).json({ error: 'Duration must be a whole number from 1 to 8 years' });
  try {
    const result = db.prepare("INSERT INTO academic_programs (code, name, category, duration_years, credential, status) VALUES (?, ?, ?, ?, ?, 'active')").run(code, name, category, durationYears, credential);
    audit({ actorAccountId: req.user.id, action: 'academic.program.created', entityType: 'academic_program', entityId: result.lastInsertRowid, newValues: { code, name, category, durationYears, credential }, req });
    res.status(201).json({ program: db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(result.lastInsertRowid) });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A programme with that code or name already exists' });
    res.status(500).json({ error: 'Unable to create programme' });
  }
});

router.get('/programs/:id', (req, res) => {
  const program = db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(req.params.id);
  if (!program) return res.status(404).json({ error: 'Program not found' });
  const courses = db.prepare("SELECT * FROM academic_courses WHERE program_id = ? AND status = 'active' ORDER BY level, code").all(req.params.id);
  res.json({ program, courses });
});

router.post('/courses', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const programId = Number(req.body?.program_id);
  const code = String(req.body?.code || '').trim().toUpperCase();
  const name = String(req.body?.name || '').trim();
  const credits = Number(req.body?.credits ?? 0);
  const levelValue = req.body?.level === '' || req.body?.level == null ? null : Number(req.body.level);
  if (!programId || !code || !name) return res.status(400).json({ error: 'Programme, course code and course name are required' });
  if (!Number.isFinite(credits) || credits < 0 || !Number.isInteger(credits)) return res.status(400).json({ error: 'Credits must be a whole number of zero or more' });
  if (levelValue !== null && (!Number.isInteger(levelValue) || levelValue < 1 || levelValue > 6)) return res.status(400).json({ error: 'Level must be between 1 and 6' });
  const program = db.prepare("SELECT id FROM academic_programs WHERE id = ? AND status = 'active'").get(programId);
  if (!program) return res.status(404).json({ error: 'Active programme not found' });
  try {
    const result = db.prepare("INSERT INTO academic_courses (program_id, code, name, credits, level, status) VALUES (?, ?, ?, ?, ?, 'active')").run(programId, code, name, credits, levelValue);
    audit({ actorAccountId: req.user.id, action: 'academic.course.created', entityType: 'academic_course', entityId: result.lastInsertRowid, newValues: { programId, code, name, credits, level: levelValue }, req });
    res.status(201).json({ course: db.prepare('SELECT * FROM academic_courses WHERE id = ?').get(result.lastInsertRowid) });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'That course code already exists in this programme' });
    res.status(500).json({ error: 'Unable to create course' });
  }
});

router.get('/periods', authenticate, authorize(...ACADEMIC_STAFF), (_req, res) => {
  res.json({ periods: db.prepare('SELECT * FROM academic_periods ORDER BY start_date DESC').all() });
});

const PERIOD_STATUSES = ['planned', 'active', 'closed'];
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

// Approved applicants who could not be enrolled because no period was active are enrolled when one opens.
function enrolWaitingApplicants(actorId) {
  const waiting = db.prepare(`
    SELECT aa.* FROM admissions_applications aa
    WHERE aa.status = 'Approved' AND aa.program_id IS NOT NULL AND aa.applicant_person_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM student_profiles sp JOIN student_enrollments se ON se.student_profile_id = sp.id WHERE sp.person_id = aa.applicant_person_id)
  `).all();
  let count = 0;
  for (const application of waiting) if (enrollApplicant(application, actorId).enrollmentId) count += 1;
  return count;
}

router.post('/periods', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const name = cleanText(req.body?.name, 100);
  const startDate = String(req.body?.start_date || '').trim();
  const endDate = String(req.body?.end_date || '').trim();
  const status = String(req.body?.status || 'planned').trim();
  if (!name || !startDate || !endDate) return res.status(400).json({ error: 'Name, start date and end date are required' });
  if (!isDate(startDate) || !isDate(endDate)) return res.status(400).json({ error: 'Dates must be valid (YYYY-MM-DD)' });
  if (endDate < startDate) return res.status(400).json({ error: 'End date cannot be before start date' });
  if (!PERIOD_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid period status' });
  const otherActive = status === 'active' ? db.prepare("SELECT name FROM academic_periods WHERE status = 'active'").get() : null;
  if (otherActive) return res.status(409).json({ error: `"${otherActive.name}" is already the active period. Close it first.` });
  try {
    const result = db.prepare('INSERT INTO academic_periods (name, start_date, end_date, status) VALUES (?, ?, ?, ?)').run(name, startDate, endDate, status);
    audit({ actorAccountId: req.user.id, action: 'academic.period.created', entityType: 'academic_period', entityId: result.lastInsertRowid, newValues: { name, status }, req });
    const enrolled = status === 'active' ? enrolWaitingApplicants(req.user.id) : 0;
    res.status(201).json({ period: db.prepare('SELECT * FROM academic_periods WHERE id = ?').get(result.lastInsertRowid), enrolledApplicants: enrolled });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'Academic period already exists' });
    res.status(500).json({ error: 'Unable to create academic period' });
  }
});

router.put('/periods/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_periods WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Academic period not found' });
  const name = req.body?.name === undefined ? existing.name : cleanText(req.body.name, 100);
  const startDate = req.body?.start_date ?? existing.start_date;
  const endDate = req.body?.end_date ?? existing.end_date;
  const status = req.body?.status ?? existing.status;
  if (!name || !isDate(startDate) || !isDate(endDate) || endDate < startDate) return res.status(400).json({ error: 'Name and a valid date range are required' });
  if (!PERIOD_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid period status' });
  if (status === 'active' && existing.status !== 'active') {
    const other = db.prepare("SELECT name FROM academic_periods WHERE status = 'active' AND id != ?").get(existing.id);
    if (other) return res.status(409).json({ error: `"${other.name}" is already the active period. Close it first.` });
  }
  try {
    db.prepare('UPDATE academic_periods SET name = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?').run(name, startDate, endDate, status, existing.id);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'Another period already uses this name' });
    throw error;
  }
  const enrolled = status === 'active' && existing.status !== 'active' ? enrolWaitingApplicants(req.user.id) : 0;
  audit({ actorAccountId: req.user.id, action: 'academic.period.updated', entityType: 'academic_period', entityId: existing.id, oldValues: { status: existing.status }, newValues: { name, status }, req });
  res.json({ period: db.prepare('SELECT * FROM academic_periods WHERE id = ?').get(existing.id), enrolledApplicants: enrolled });
});

// Edit / archive programmes and courses (nothing is hard-deleted because results may depend on them).
router.put('/programs/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Programme not found' });
  const b = req.body || {};
  const name = b.name === undefined ? existing.name : cleanText(b.name, 150);
  const code = b.code === undefined ? existing.code : cleanText(b.code, 30).toUpperCase();
  const duration = b.duration_years === undefined ? existing.duration_years : Number(b.duration_years);
  const status = b.status ?? existing.status;
  if (!name || !code) return res.status(400).json({ error: 'Programme code and name are required' });
  if (!Number.isInteger(duration) || duration < 1 || duration > 8) return res.status(400).json({ error: 'Duration must be a whole number from 1 to 8 years' });
  if (!['active', 'archived'].includes(status)) return res.status(400).json({ error: 'Status must be active or archived' });
  try {
    db.prepare("UPDATE academic_programs SET code = ?, name = ?, category = ?, duration_years = ?, credential = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
      .run(code, name, b.category === undefined ? existing.category : (cleanText(b.category, 100) || null), duration, b.credential === undefined ? existing.credential : (cleanText(b.credential, 150) || null), status, existing.id);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A programme with that code or name already exists' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'academic.program.updated', entityType: 'academic_program', entityId: existing.id, oldValues: { name: existing.name, status: existing.status }, newValues: { name, status }, req });
  res.json({ program: db.prepare('SELECT * FROM academic_programs WHERE id = ?').get(existing.id) });
});

router.put('/courses/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_courses WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  const b = req.body || {};
  const name = b.name === undefined ? existing.name : cleanText(b.name, 150);
  const code = b.code === undefined ? existing.code : cleanText(b.code, 30).toUpperCase();
  const credits = b.credits === undefined ? existing.credits : Number(b.credits);
  const level = b.level === undefined ? existing.level : (b.level === '' || b.level === null ? null : Number(b.level));
  const status = b.status ?? existing.status;
  if (!name || !code || !Number.isInteger(credits) || credits < 0) return res.status(400).json({ error: 'Course code, name and whole-number credits are required' });
  if (level !== null && (!Number.isInteger(level) || level < 1 || level > 6)) return res.status(400).json({ error: 'Level must be between 1 and 6' });
  if (!['active', 'archived'].includes(status)) return res.status(400).json({ error: 'Status must be active or archived' });
  try {
    db.prepare('UPDATE academic_courses SET code = ?, name = ?, credits = ?, level = ?, status = ? WHERE id = ?').run(code, name, credits, level, status, existing.id);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'That course code already exists in this programme' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'academic.course.updated', entityType: 'academic_course', entityId: existing.id, oldValues: { status: existing.status }, newValues: { name, status }, req });
  res.json({ course: db.prepare('SELECT * FROM academic_courses WHERE id = ?').get(existing.id) });
});

// Student directory for registrars (manual enrolment and parent linking).
router.get('/students', authenticate, authorize(...REGISTRAR_ROLES), (_req, res) => {
  const students = db.prepare(`
    SELECT sp.id AS student_profile_id, a.id AS account_id, p.display_name, a.email, sp.status,
           (SELECT se.student_number FROM student_enrollments se WHERE se.student_profile_id = sp.id ORDER BY se.id DESC LIMIT 1) AS student_number,
           (SELECT ap.name FROM student_enrollments se JOIN academic_programs ap ON ap.id = se.program_id WHERE se.student_profile_id = sp.id ORDER BY se.id DESC LIMIT 1) AS program_name
    FROM student_profiles sp JOIN people p ON p.id = sp.person_id LEFT JOIN accounts a ON a.person_id = p.id
    ORDER BY p.display_name
  `).all();
  res.json({ students });
});

router.get('/students/:studentId', authenticate, authorize(...ACADEMIC_STAFF, ROLES.STUDENT), (req, res) => {
  const studentId = Number(req.params.studentId);
  const student = db.prepare(`
    SELECT sp.*, p.display_name, p.first_name, p.middle_name, p.last_name, p.phone, a.email
    FROM student_profiles sp
    JOIN people p ON p.id = sp.person_id
    LEFT JOIN accounts a ON a.person_id = p.id
    WHERE sp.id = ?
  `).get(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (req.user.role === ROLES.STUDENT && Number(req.user.studentProfileId) !== studentId) return res.status(403).json({ error: 'Access denied' });
  if (TEACHING_ROLES.includes(req.user.role)) {
    const teachesStudent = db.prepare(`
      SELECT 1 FROM student_enrollments se
      JOIN course_enrollments ce ON ce.student_enrollment_id = se.id
      JOIN course_teaching_assignments cta ON cta.course_id = ce.course_id AND cta.academic_period_id = se.academic_period_id AND cta.status = 'active'
      WHERE se.student_profile_id = ? AND cta.instructor_account_id = ? LIMIT 1
    `).get(studentId, req.user.id);
    if (!teachesStudent) return res.status(403).json({ error: 'You can only view students enrolled in your classes' });
  }
  const enrollments = db.prepare(`
    SELECT se.*, ap.name AS program_name, ac.name AS academic_period_name
    FROM student_enrollments se
    JOIN academic_programs ap ON ap.id = se.program_id
    JOIN academic_periods ac ON ac.id = se.academic_period_id
    WHERE se.student_profile_id = ? ORDER BY se.created_at DESC
  `).all(studentId);
  res.json({ student, enrollments });
});

router.post('/enrollments', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const studentProfileId = Number(req.body?.student_profile_id);
  const programId = Number(req.body?.program_id);
  const periodId = Number(req.body?.academic_period_id);
  if (!studentProfileId || !programId || !periodId) return res.status(400).json({ error: 'Student, program and academic period are required' });
  const student = db.prepare('SELECT id FROM student_profiles WHERE id = ?').get(studentProfileId);
  const program = db.prepare("SELECT id FROM academic_programs WHERE id = ? AND status = 'active'").get(programId);
  const period = db.prepare("SELECT id FROM academic_periods WHERE id = ?").get(periodId);
  if (!student || !program || !period) return res.status(404).json({ error: 'Student, program or academic period not found' });
  const existing = db.prepare('SELECT id FROM student_enrollments WHERE student_profile_id = ? AND academic_period_id = ?').get(studentProfileId, periodId);
  if (existing) return res.status(409).json({ error: 'Student is already enrolled for this academic period' });
  const result = db.prepare(`INSERT INTO student_enrollments (student_profile_id, program_id, academic_period_id, student_number, status, admitted_at) VALUES (?, ?, ?, ?, 'active', datetime('now'))`).run(studentProfileId, programId, periodId, nextStudentNumber());
  db.prepare("UPDATE student_profiles SET status = 'active' WHERE id = ?").run(studentProfileId);
  db.prepare("INSERT INTO student_status_history (student_profile_id, status, reason, changed_by) VALUES (?, 'active', 'Enrollment created', ?)").run(studentProfileId, req.user.id);
  syncCourseEnrollments(programId, periodId);
  audit({ actorAccountId: req.user.id, action: 'academic.student.enrolled', entityType: 'student_enrollment', entityId: result.lastInsertRowid, newValues: { studentProfileId, programId, periodId }, req });
  res.status(201).json({ enrollment: db.prepare('SELECT * FROM student_enrollments WHERE id = ?').get(result.lastInsertRowid) });
});

router.get('/my', authenticate, authorize(ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT), (req, res) => {
  const profile = ensureStudentProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Student profile not found' });
  const enrollments = db.prepare(`
    SELECT se.*, ap.name AS program_name, ap.code AS program_code, ac.name AS academic_period_name
    FROM student_enrollments se
    JOIN academic_programs ap ON ap.id = se.program_id
    JOIN academic_periods ac ON ac.id = se.academic_period_id
    WHERE se.student_profile_id = ? ORDER BY se.created_at DESC
  `).all(profile.id);
  res.json({ student: profile, enrollments });
});


// --- Curriculum management -------------------------------------------------
router.get('/curriculum/course/:courseId', authenticate, authorize(...ACADEMIC_STAFF, ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT), (req, res) => {
  const courseId = Number(req.params.courseId);
  const course = db.prepare(`SELECT ac.*, ap.name AS program_name, ap.code AS program_code FROM academic_courses ac JOIN academic_programs ap ON ap.id = ac.program_id WHERE ac.id = ?`).get(courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const items = db.prepare("SELECT * FROM academic_curriculum_items WHERE course_id = ? AND status = 'active' ORDER BY sequence_no").all(courseId);
  res.json({ course, items });
});

router.get('/curriculum/my', authenticate, authorize(ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT), (req, res) => {
  const profile = ensureStudentProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Student profile not found' });
  const rows = db.prepare(`
    SELECT DISTINCT ac.id AS course_id, ac.code, ac.name, ac.credits, ac.level,
           ap.name AS program_name, ap.code AS program_code,
           se.academic_period_id, per.name AS period_name
    FROM student_enrollments se
    JOIN academic_courses ac ON ac.program_id = se.program_id AND ac.status = 'active'
    JOIN academic_programs ap ON ap.id = ac.program_id
    JOIN academic_periods per ON per.id = se.academic_period_id
    WHERE se.student_profile_id = ? AND se.status = 'active'
    ORDER BY per.start_date DESC, ac.level, ac.code
  `).all(profile.id);
  const items = db.prepare("SELECT * FROM academic_curriculum_items WHERE status = 'active' AND course_id IN (SELECT DISTINCT ac.id FROM student_enrollments se JOIN academic_courses ac ON ac.program_id = se.program_id WHERE se.student_profile_id = ?)").all(profile.id);
  res.json({ courses: rows, items });
});

router.post('/curriculum/items', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const courseId = Number(req.body?.course_id);
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  const sequenceNo = Number(req.body?.sequence_no || 1);
  if (!courseId || !title) return res.status(400).json({ error: 'Course and curriculum title are required' });
  try {
    const result = db.prepare(`INSERT INTO academic_curriculum_items (course_id, title, description, sequence_no, created_by_account_id) VALUES (?, ?, ?, ?, ?)`).run(courseId, title, description || null, sequenceNo, req.user.id);
    audit({ actorAccountId: req.user.id, action: 'academic.curriculum.created', entityType: 'academic_curriculum_item', entityId: result.lastInsertRowid, newValues: { courseId, title, sequenceNo }, req });
    res.status(201).json({ item: db.prepare('SELECT * FROM academic_curriculum_items WHERE id = ?').get(result.lastInsertRowid) });
  } catch (e) { res.status(409).json({ error: String(e.message).includes('UNIQUE') ? 'That sequence number is already used for this course' : 'Unable to add curriculum item' }); }
});

router.get('/teachers', authenticate, authorize(...REGISTRAR_ROLES), (_req, res) => {
  const teachers = db.prepare(`
    SELECT a.id AS account_id, p.display_name, a.email, sf.id AS staff_profile_id
    FROM accounts a JOIN people p ON p.id = a.person_id
    JOIN staff_profiles sf ON sf.person_id = p.id
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE r.code IN ('Instructor','Teacher') AND a.status = 'active'
    ORDER BY p.display_name
  `).all();
  res.json({ teachers });
});

router.get('/assignments', authenticate, authorize(...ACADEMIC_STAFF), (req, res) => {
  const sql = TEACHING_ROLES.includes(req.user.role) ? `
    SELECT cta.id, cta.course_id, cta.academic_period_id, cta.instructor_account_id, cta.status,
           ac.code AS course_code, ac.name AS course_name, ap.name AS program_name, per.name AS period_name,
           COALESCE(gs.status, 'DRAFT') AS gradebook_status
    FROM course_teaching_assignments cta
    JOIN academic_courses ac ON ac.id = cta.course_id
    JOIN academic_programs ap ON ap.id = ac.program_id
    JOIN academic_periods per ON per.id = cta.academic_period_id
    LEFT JOIN gradebook_sets gs ON gs.teaching_assignment_id = cta.id
    WHERE cta.instructor_account_id = ? AND cta.status = 'active'
    ORDER BY per.start_date DESC, ac.code` : `
    SELECT cta.id, cta.course_id, cta.academic_period_id, cta.instructor_account_id, cta.status,
           ac.code AS course_code, ac.name AS course_name, ap.name AS program_name, per.name AS period_name,
           p.display_name AS instructor_name, COALESCE(gs.status, 'DRAFT') AS gradebook_status
    FROM course_teaching_assignments cta
    JOIN academic_courses ac ON ac.id = cta.course_id
    JOIN academic_programs ap ON ap.id = ac.program_id
    JOIN academic_periods per ON per.id = cta.academic_period_id
    JOIN accounts a ON a.id = cta.instructor_account_id JOIN people p ON p.id = a.person_id
    LEFT JOIN gradebook_sets gs ON gs.teaching_assignment_id = cta.id
    WHERE cta.status = 'active'
    ORDER BY per.start_date DESC, ac.code`;
  res.json({ assignments: TEACHING_ROLES.includes(req.user.role) ? db.prepare(sql).all(req.user.id) : db.prepare(sql).all() });
});

router.post('/assignments', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const courseId = Number(req.body?.course_id), periodId = Number(req.body?.academic_period_id), teacherId = Number(req.body?.instructor_account_id);
  if (!courseId || !periodId || !teacherId) return res.status(400).json({ error: 'Course, academic period and instructor are required' });
  const course = db.prepare('SELECT * FROM academic_courses WHERE id = ? AND status = \'active\'').get(courseId);
  const teacher = db.prepare(`SELECT a.id FROM accounts a JOIN account_roles ar ON ar.account_id=a.id JOIN roles r ON r.id=ar.role_id WHERE a.id=? AND a.status='active' AND r.code IN ('Instructor','Teacher')`).get(teacherId);
  const period = db.prepare('SELECT id FROM academic_periods WHERE id = ?').get(periodId);
  if (!course || !teacher || !period) return res.status(404).json({ error: 'Course, instructor or academic period not found' });
  try {
    const result = db.prepare(`INSERT INTO course_teaching_assignments (course_id, academic_period_id, instructor_account_id, created_by_account_id) VALUES (?, ?, ?, ?)`).run(courseId, periodId, teacherId, req.user.id);
    syncCourseEnrollments(course.program_id, periodId);
    audit({ actorAccountId: req.user.id, action: 'academic.teacher_assigned', entityType: 'course_teaching_assignment', entityId: result.lastInsertRowid, newValues: { courseId, periodId, teacherId }, req });
    res.status(201).json({ assignment: getAssignment(result.lastInsertRowid) });
  } catch (e) { res.status(409).json({ error: String(e.message).includes('UNIQUE') ? 'This teacher is already assigned to this course and period' : 'Unable to create teaching assignment' }); }
});

router.get('/gradebook/:assignmentId', authenticate, authorize(...ACADEMIC_STAFF), (req, res) => {
  const assignmentId = Number(req.params.assignmentId);
  const assignment = getAssignment(assignmentId);
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  if (TEACHING_ROLES.includes(req.user.role) && Number(assignment.instructor_account_id) !== Number(req.user.id)) return res.status(403).json({ error: 'This gradebook is not assigned to you' });
  const gradebook = ensureGradebookSet(assignmentId);
  const assessments = db.prepare('SELECT * FROM assessments WHERE course_id = ? AND academic_period_id = ? ORDER BY id').all(assignment.course_id, assignment.academic_period_id);
  const roster = db.prepare(`
    SELECT ce.id AS course_enrollment_id, sp.id AS student_profile_id, p.display_name, se.student_number,
           ce.status AS enrollment_status
    FROM course_enrollments ce
    JOIN student_enrollments se ON se.id = ce.student_enrollment_id
    JOIN student_profiles sp ON sp.id = se.student_profile_id
    JOIN people p ON p.id = sp.person_id
    WHERE ce.course_id = ? AND se.academic_period_id = ? AND se.program_id = ? AND se.status = 'active'
    ORDER BY p.display_name
  `).all(assignment.course_id, assignment.academic_period_id, assignment.program_id);
  const results = db.prepare(`
    SELECT ar.id, ar.assessment_id, ar.course_enrollment_id, ar.score, ar.grade, ar.comment, ar.absent, ar.entered_at, ar.updated_at
    FROM assessment_results ar JOIN assessments a ON a.id = ar.assessment_id
    WHERE a.course_id = ? AND a.academic_period_id = ?
  `).all(assignment.course_id, assignment.academic_period_id);
  const rule = db.prepare("SELECT * FROM academic_grading_rules WHERE program_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").get(assignment.program_id);
  res.json({ assignment, gradebook, assessments, roster, results, gradingRule: rule ? { ...rule, rules: parseRules(rule) } : null });
});

router.post('/gradebook/:assignmentId/assessments', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  if (TEACHING_ROLES.includes(req.user.role) && Number(assignment.instructor_account_id) !== Number(req.user.id)) return res.status(403).json({ error: 'This gradebook is not assigned to you' });
  const gradebook = ensureGradebookSet(assignment.id);
  if (gradebook.status !== 'DRAFT') return res.status(409).json({ error: 'Submitted gradebooks cannot be edited' });
  const name = String(req.body?.name || '').trim(), type = String(req.body?.assessment_type || 'assessment').trim();
  const max = Number(req.body?.max_score || 100), weight = Number(req.body?.weight || 0);
  if (!name || !(max > 0) || !Number.isFinite(weight) || weight < 0 || weight > 100) return res.status(400).json({ error: 'Assessment name, a positive max score and a weight between 0 and 100 are required' });
  const usedWeight = db.prepare('SELECT COALESCE(SUM(weight), 0) AS w FROM assessments WHERE course_id = ? AND academic_period_id = ?').get(assignment.course_id, assignment.academic_period_id).w;
  if (usedWeight + weight > 100) return res.status(400).json({ error: `Weights are percentages and cannot total more than 100. ${100 - usedWeight}% is still available for this course.` });
  try {
    const result = db.prepare(`INSERT INTO assessments (course_id, academic_period_id, name, assessment_type, max_score, weight, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(assignment.course_id, assignment.academic_period_id, name, type, max, weight, req.user.id);
    audit({ actorAccountId: req.user.id, action: 'academic.assessment.created', entityType: 'assessment', entityId: result.lastInsertRowid, newValues: { assignmentId: assignment.id, name, max, weight }, req });
    res.status(201).json({ assessment: db.prepare('SELECT * FROM assessments WHERE id=?').get(result.lastInsertRowid) });
  } catch (e) { res.status(409).json({ error: String(e.message).includes('UNIQUE') ? 'Assessment name already exists' : 'Unable to create assessment' }); }
});

router.put('/gradebook/:assignmentId/results', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  if (TEACHING_ROLES.includes(req.user.role) && Number(assignment.instructor_account_id) !== Number(req.user.id)) return res.status(403).json({ error: 'This gradebook is not assigned to you' });
  const gradebook = ensureGradebookSet(assignment.id);
  if (gradebook.status !== 'DRAFT') return res.status(409).json({ error: 'Submitted gradebooks cannot be edited' });
  const assessmentId = Number(req.body?.assessment_id), courseEnrollmentId = Number(req.body?.course_enrollment_id);
  const absent = req.body?.absent === true;
  const score = absent ? 0 : Number(req.body?.score);
  if (!assessmentId || !courseEnrollmentId || !Number.isFinite(score) || score < 0 || (!absent && (req.body?.score === '' || req.body?.score === null || req.body?.score === undefined))) return res.status(400).json({ error: 'Assessment, student and valid score are required' });
  const assessment = db.prepare('SELECT * FROM assessments WHERE id=? AND course_id=? AND academic_period_id=?').get(assessmentId, assignment.course_id, assignment.academic_period_id);
  const enrollment = db.prepare(`SELECT ce.id FROM course_enrollments ce JOIN student_enrollments se ON se.id=ce.student_enrollment_id WHERE ce.id=? AND ce.course_id=? AND se.academic_period_id=? AND se.program_id=?`).get(courseEnrollmentId, assignment.course_id, assignment.academic_period_id, assignment.program_id);
  if (!assessment || !enrollment) return res.status(404).json({ error: 'Assessment or student is not in this gradebook' });
  if (score > assessment.max_score) return res.status(400).json({ error: `Score cannot exceed ${assessment.max_score}` });
  const old = db.prepare('SELECT * FROM assessment_results WHERE assessment_id=? AND course_enrollment_id=?').get(assessmentId, courseEnrollmentId);
  const ruleRow = db.prepare("SELECT * FROM academic_grading_rules WHERE program_id=? AND status='active' ORDER BY id DESC LIMIT 1").get(assignment.program_id);
  const grade = ruleRow && !absent ? gradeForScore((score / assessment.max_score) * 100, parseRules(ruleRow)) : null;
  const comment = cleanText(req.body?.comment, 300) || null;
  if (old) db.prepare(`UPDATE assessment_results SET score=?, grade=?, comment=?, absent=?, entered_by=?, updated_at=datetime('now') WHERE id=?`).run(score, grade, comment, absent ? 1 : 0, req.user.id, old.id);
  else db.prepare(`INSERT INTO assessment_results (assessment_id, course_enrollment_id, score, grade, comment, absent, entered_by) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(assessmentId, courseEnrollmentId, score, grade, comment, absent ? 1 : 0, req.user.id);
  audit({ actorAccountId: req.user.id, action: old ? 'academic.grade.updated' : 'academic.grade.entered', entityType: 'assessment_result', entityId: old?.id || null, oldValues: old ? { score: old.score, grade: old.grade, comment: old.comment } : null, newValues: { score, grade, absent, comment, assessmentId, courseEnrollmentId }, req });
  res.json({ result: db.prepare('SELECT * FROM assessment_results WHERE assessment_id=? AND course_enrollment_id=?').get(assessmentId, courseEnrollmentId) });
});

// Shared guard for teacher/registrar gradebook edits (own class, draft only).
function editableGradebook(req, res) {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) { res.status(404).json({ error: 'Class not found' }); return null; }
  if (TEACHING_ROLES.includes(req.user.role) && Number(assignment.instructor_account_id) !== Number(req.user.id)) { res.status(403).json({ error: 'This class is not assigned to you' }); return null; }
  const gb = ensureGradebookSet(assignment.id);
  if (gb.status !== 'DRAFT') { res.status(409).json({ error: 'Marks have been sent to the registry and are locked. Ask the registry to reopen them if you need to change something.' }); return null; }
  return assignment;
}

router.put('/gradebook/:assignmentId/assessments/:assessmentId', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = editableGradebook(req, res); if (!assignment) return;
  const a = db.prepare('SELECT * FROM assessments WHERE id=? AND course_id=? AND academic_period_id=?').get(Number(req.params.assessmentId), assignment.course_id, assignment.academic_period_id);
  if (!a) return res.status(404).json({ error: 'Assessment not found' });
  const name = cleanText(req.body?.name ?? a.name, 100), type = cleanText(req.body?.assessment_type ?? a.assessment_type, 30) || 'assessment';
  const max = Number(req.body?.max_score ?? a.max_score), weight = Number(req.body?.weight ?? a.weight);
  if (!name || !(max > 0) || !Number.isFinite(weight) || weight < 0 || weight > 100) return res.status(400).json({ error: 'Give it a name, a total mark above 0 and a percentage between 0 and 100' });
  const others = db.prepare('SELECT COALESCE(SUM(weight),0) AS w FROM assessments WHERE course_id=? AND academic_period_id=? AND id<>?').get(assignment.course_id, assignment.academic_period_id, a.id).w;
  if (others + weight > 100) return res.status(400).json({ error: `Percentages cannot add up to more than 100. You can give this at most ${100 - others}%.` });
  const over = db.prepare('SELECT COUNT(*) AS n FROM assessment_results WHERE assessment_id=? AND score > ?').get(a.id, max).n;
  if (over) return res.status(400).json({ error: `${over} student(s) already have more than ${max}. Fix those marks first.` });
  try { db.prepare('UPDATE assessments SET name=?, assessment_type=?, max_score=?, weight=? WHERE id=?').run(name, type, max, weight, a.id); }
  catch (e) { return res.status(409).json({ error: 'You already have an assessment with that name' }); }
  audit({ actorAccountId: req.user.id, action: 'academic.assessment.updated', entityType: 'assessment', entityId: a.id, newValues: { name, max, weight }, req });
  res.json({ assessment: db.prepare('SELECT * FROM assessments WHERE id=?').get(a.id) });
});

router.delete('/gradebook/:assignmentId/assessments/:assessmentId', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = editableGradebook(req, res); if (!assignment) return;
  const a = db.prepare('SELECT * FROM assessments WHERE id=? AND course_id=? AND academic_period_id=?').get(Number(req.params.assessmentId), assignment.course_id, assignment.academic_period_id);
  if (!a) return res.status(404).json({ error: 'Assessment not found' });
  db.prepare('DELETE FROM assessment_results WHERE assessment_id=?').run(a.id);
  db.prepare('DELETE FROM assessments WHERE id=?').run(a.id);
  audit({ actorAccountId: req.user.id, action: 'academic.assessment.deleted', entityType: 'assessment', entityId: a.id, oldValues: { name: a.name }, req });
  res.json({ message: 'Removed' });
});

// Save a whole column of marks in one go: { assessment_id, marks: [{ course_enrollment_id, score | null, absent }] }
router.put('/gradebook/:assignmentId/results/bulk', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = editableGradebook(req, res); if (!assignment) return;
  const assessment = db.prepare('SELECT * FROM assessments WHERE id=? AND course_id=? AND academic_period_id=?').get(Number(req.body?.assessment_id), assignment.course_id, assignment.academic_period_id);
  if (!assessment) return res.status(404).json({ error: 'Assessment not found' });
  const marks = Array.isArray(req.body?.marks) ? req.body.marks : [];
  const ruleRow = db.prepare("SELECT * FROM academic_grading_rules WHERE program_id=? AND status='active' ORDER BY id DESC LIMIT 1").get(assignment.program_id);
  const rules = ruleRow ? parseRules(ruleRow) : null;
  const valid = new Set(db.prepare(`SELECT ce.id FROM course_enrollments ce JOIN student_enrollments se ON se.id=ce.student_enrollment_id WHERE ce.course_id=? AND se.academic_period_id=? AND se.program_id=?`).all(assignment.course_id, assignment.academic_period_id, assignment.program_id).map((r) => r.id));
  const errors = [];
  const clean = [];
  for (const m of marks) {
    const id = Number(m.course_enrollment_id);
    if (!valid.has(id)) continue;
    if (m.absent === true) { clean.push({ id, score: 0, absent: 1, grade: null }); continue; }
    if (m.score === null || m.score === undefined || m.score === '') continue; // left blank = not entered yet
    const score = Number(m.score);
    if (!Number.isFinite(score) || score < 0) { errors.push(`Row ${id}: marks must be a number`); continue; }
    if (score > assessment.max_score) { errors.push(`A mark is above the total of ${assessment.max_score}`); continue; }
    clean.push({ id, score, absent: 0, grade: rules ? gradeForScore((score / assessment.max_score) * 100, rules) : null });
  }
  if (errors.length) return res.status(400).json({ error: errors[0] });
  db.exec('BEGIN');
  try {
    for (const c of clean) {
      const old = db.prepare('SELECT id FROM assessment_results WHERE assessment_id=? AND course_enrollment_id=?').get(assessment.id, c.id);
      if (old) db.prepare("UPDATE assessment_results SET score=?, grade=?, absent=?, entered_by=?, updated_at=datetime('now') WHERE id=?").run(c.score, c.grade, c.absent, req.user.id, old.id);
      else db.prepare('INSERT INTO assessment_results (assessment_id, course_enrollment_id, score, grade, absent, entered_by) VALUES (?, ?, ?, ?, ?, ?)').run(assessment.id, c.id, c.score, c.grade, c.absent, req.user.id);
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* none */ } return res.status(500).json({ error: 'Could not save marks' }); }
  audit({ actorAccountId: req.user.id, action: 'academic.grades.bulk_saved', entityType: 'assessment', entityId: assessment.id, newValues: { count: clean.length }, req });
  res.json({ saved: clean.length });
});

router.post('/gradebook/:assignmentId/submit', authenticate, authorize(...TEACHING_ROLES, ...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  if (TEACHING_ROLES.includes(req.user.role) && Number(assignment.instructor_account_id) !== Number(req.user.id)) return res.status(403).json({ error: 'This gradebook is not assigned to you' });
  const gb = ensureGradebookSet(assignment.id);
  if (gb.status !== 'DRAFT') return res.status(409).json({ error: 'Gradebook is not in draft state' });
  const assessmentCount = db.prepare('SELECT COUNT(*) AS n FROM assessments WHERE course_id=? AND academic_period_id=?').get(assignment.course_id, assignment.academic_period_id).n;
  if (!assessmentCount) return res.status(400).json({ error: 'Add at least one assessment before submitting' });
  const weightTotal = db.prepare('SELECT COALESCE(SUM(weight), 0) AS w FROM assessments WHERE course_id=? AND academic_period_id=?').get(assignment.course_id, assignment.academic_period_id).w;
  if (weightTotal > 0 && Math.abs(weightTotal - 100) > 0.001) return res.status(400).json({ error: `Assessment weights total ${weightTotal}%. They must add up to exactly 100% (or all be left at 0 to use raw marks).` });
  const rosterCount = db.prepare(`SELECT COUNT(*) AS n FROM course_enrollments ce JOIN student_enrollments se ON se.id=ce.student_enrollment_id WHERE ce.course_id=? AND se.academic_period_id=? AND se.program_id=? AND se.status='active'`).get(assignment.course_id, assignment.academic_period_id, assignment.program_id).n;
  const enteredCount = db.prepare(`SELECT COUNT(*) AS n FROM assessment_results ar JOIN assessments a ON a.id=ar.assessment_id JOIN course_enrollments ce ON ce.id=ar.course_enrollment_id JOIN student_enrollments se ON se.id=ce.student_enrollment_id WHERE a.course_id=? AND a.academic_period_id=? AND se.program_id=? AND se.academic_period_id=? AND se.status='active'`).get(assignment.course_id, assignment.academic_period_id, assignment.program_id, assignment.academic_period_id).n;
  const requiredEntries = rosterCount * assessmentCount;
  if (requiredEntries && enteredCount < requiredEntries) return res.status(400).json({ error: `Gradebook is incomplete: ${requiredEntries - enteredCount} student assessment result(s) are still missing` });
  db.prepare("UPDATE gradebook_sets SET status='SUBMITTED', submitted_by_account_id=?, submitted_at=datetime('now'), updated_at=datetime('now') WHERE id=?").run(req.user.id, gb.id);
  audit({ actorAccountId: req.user.id, action: 'academic.gradebook.submitted', entityType: 'gradebook_set', entityId: gb.id, newValues: { status: 'SUBMITTED' }, req });
  res.json({ gradebook: db.prepare('SELECT * FROM gradebook_sets WHERE id=?').get(gb.id) });
});

router.post('/gradebook/:assignmentId/review', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  const gb = ensureGradebookSet(assignment.id);
  const decision = String(req.body?.decision || '').toUpperCase();
  if (!['APPROVED', 'DRAFT'].includes(decision)) return res.status(400).json({ error: 'Decision must be APPROVED or DRAFT' });
  if (gb.status !== 'SUBMITTED') return res.status(409).json({ error: 'Only submitted gradebooks can be reviewed' });
  db.prepare("UPDATE gradebook_sets SET status=?, reviewed_by_account_id=?, reviewed_at=datetime('now'), review_note=?, updated_at=datetime('now') WHERE id=?").run(decision, req.user.id, req.body?.review_note || null, gb.id);
  audit({ actorAccountId: req.user.id, action: `academic.gradebook.${decision.toLowerCase()}`, entityType: 'gradebook_set', entityId: gb.id, newValues: { status: decision, reviewNote: req.body?.review_note || null }, req });
  res.json({ gradebook: db.prepare('SELECT * FROM gradebook_sets WHERE id=?').get(gb.id) });
});

router.post('/gradebook/:assignmentId/reopen', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  const gb = ensureGradebookSet(assignment.id);
  if (gb.status === 'DRAFT') return res.status(409).json({ error: 'This gradebook is already open for editing' });
  const note = cleanText(req.body?.note, 500);
  if (!note) return res.status(400).json({ error: 'A reason is required to reopen a gradebook (it is recorded in the audit log)' });
  db.exec('BEGIN');
  try {
    db.prepare("UPDATE gradebook_sets SET status='DRAFT', review_note=?, reviewed_by_account_id=?, reviewed_at=datetime('now'), published_at=NULL, published_by_account_id=NULL, updated_at=datetime('now') WHERE id=?").run(note, req.user.id, gb.id);
    db.prepare('UPDATE assessments SET published_at=NULL WHERE course_id=? AND academic_period_id=?').run(assignment.course_id, assignment.academic_period_id);
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    return res.status(500).json({ error: 'Unable to reopen gradebook' });
  }
  audit({ actorAccountId: req.user.id, action: 'academic.gradebook.reopened', entityType: 'gradebook_set', entityId: gb.id, oldValues: { status: gb.status }, newValues: { status: 'DRAFT', note }, req });
  res.json({ gradebook: db.prepare('SELECT * FROM gradebook_sets WHERE id=?').get(gb.id) });
});

router.post('/gradebook/:assignmentId/publish', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.assignmentId));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  const gb = ensureGradebookSet(assignment.id);
  if (gb.status !== 'APPROVED') return res.status(409).json({ error: 'Only approved gradebooks can be published' });
  db.prepare("UPDATE gradebook_sets SET status='PUBLISHED', published_by_account_id=?, published_at=datetime('now'), updated_at=datetime('now') WHERE id=?").run(req.user.id, gb.id);
  db.prepare("UPDATE assessments SET published_at=datetime('now') WHERE course_id=? AND academic_period_id=?").run(assignment.course_id, assignment.academic_period_id);
  audit({ actorAccountId: req.user.id, action: 'academic.gradebook.published', entityType: 'gradebook_set', entityId: gb.id, newValues: { status: 'PUBLISHED' }, req });
  try {
    const aud = classAudience(assignment.id);
    notify(aud.students, { kind: 'results', title: `Results published: ${assignment.course_name}`, body: 'Your marks for this course are now available in My Results.', link: '/dashboard' });
    notify(aud.guardians, { kind: 'results', title: `Results published: ${assignment.course_name}`, body: 'New results are available in the Report Cards tab.', link: '/dashboard' });
    notify([assignment.instructor_account_id], { kind: 'results', title: `Published: ${assignment.course_name}`, body: 'The registry published your class results.', link: '/academic', email: false });
  } catch (e) { console.error('Notify failed:', e.message); }
  res.json({ gradebook: db.prepare('SELECT * FROM gradebook_sets WHERE id=?').get(gb.id) });
});

router.get('/grading-rules', authenticate, authorize(...REGISTRAR_ROLES), (_req, res) => {
  const rules = db.prepare(`SELECT agr.*, ap.name AS program_name, ap.code AS program_code FROM academic_grading_rules agr JOIN academic_programs ap ON ap.id=agr.program_id ORDER BY ap.name, agr.id DESC`).all().map(r => ({ ...r, rules: parseRules(r) }));
  res.json({ rules });
});

router.post('/grading-rules', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const programId = Number(req.body?.program_id), name = String(req.body?.name || '').trim(), rules = req.body?.rules;
  if (!programId || !name || !rules?.bands || !Array.isArray(rules.bands) || !rules.bands.length) return res.status(400).json({ error: 'Program, rule name and grading bands are required' });
  try {
    const result = db.prepare('INSERT INTO academic_grading_rules (program_id, name, rules_json, status, created_by_account_id) VALUES (?, ?, ?, ?, ?)').run(programId, name, JSON.stringify(rules), String(req.body?.status || 'draft'), req.user.id);
    audit({ actorAccountId: req.user.id, action: 'academic.grading_rule.created', entityType: 'academic_grading_rule', entityId: result.lastInsertRowid, newValues: { programId, name, status: req.body?.status || 'draft' }, req });
    res.status(201).json({ rule: db.prepare('SELECT * FROM academic_grading_rules WHERE id=?').get(result.lastInsertRowid) });
  } catch (e) { res.status(409).json({ error: String(e.message).includes('UNIQUE') ? 'A grading rule with this name already exists for the program' : 'Unable to create grading rule' }); }
});

function validBands(bands) {
  if (!Array.isArray(bands) || !bands.length) return 'Add at least one grade band';
  const cleaned = [];
  for (const band of bands) {
    const min = Number(band?.min), max = Number(band?.max), grade = cleanText(band?.grade, 10);
    if (!grade || !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max > 100 || min > max) return 'Each band needs a grade and a min/max between 0 and 100 (min not above max)';
    cleaned.push({ min, max, grade });
  }
  const sorted = [...cleaned].sort((x, y) => x.min - y.min);
  for (let i = 1; i < sorted.length; i += 1) if (sorted[i].min <= sorted[i - 1].max) return 'Grade bands overlap. Each percentage must belong to exactly one band';
  return { bands: sorted };
}

router.put('/grading-rules/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_grading_rules WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Grading rule not found' });
  const status = req.body?.status ?? existing.status;
  if (!['draft', 'active', 'retired'].includes(status)) return res.status(400).json({ error: 'Status must be draft, active or retired' });
  const name = req.body?.name === undefined ? existing.name : cleanText(req.body.name, 100);
  let rules = parseRules(existing);
  if (req.body?.rules?.bands) {
    const checked = validBands(req.body.rules.bands);
    if (typeof checked === 'string') return res.status(400).json({ error: checked });
    rules = { ...(rules || {}), bands: checked.bands };
  }
  if (status === 'active') {
    const check = validBands(rules?.bands);
    if (typeof check === 'string') return res.status(400).json({ error: check });
  }
  db.exec('BEGIN');
  try {
    if (status === 'active') db.prepare("UPDATE academic_grading_rules SET status='retired' WHERE program_id=? AND status='active' AND id != ?").run(existing.program_id, existing.id);
    db.prepare("UPDATE academic_grading_rules SET name=?, rules_json=?, status=?, updated_at=datetime('now') WHERE id=?").run(name, JSON.stringify(rules || {}), status, existing.id);
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'A grading rule with this name already exists for the programme' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'academic.grading_rule.updated', entityType: 'academic_grading_rule', entityId: existing.id, oldValues: { status: existing.status }, newValues: { status, name }, req });
  res.json({ rule: { ...db.prepare('SELECT * FROM academic_grading_rules WHERE id=?').get(existing.id), rules } });
});

router.put('/curriculum/items/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT * FROM academic_curriculum_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Curriculum item not found' });
  const title = req.body?.title === undefined ? existing.title : cleanText(req.body.title, 200);
  const description = req.body?.description === undefined ? existing.description : (cleanText(req.body.description, 1000) || null);
  const seq = req.body?.sequence_no === undefined ? existing.sequence_no : Number(req.body.sequence_no);
  if (!title || !Number.isInteger(seq) || seq < 1) return res.status(400).json({ error: 'Title and a positive sequence number are required' });
  try {
    db.prepare("UPDATE academic_curriculum_items SET title = ?, description = ?, sequence_no = ?, updated_at = datetime('now') WHERE id = ?").run(title, description, seq, existing.id);
  } catch { return res.status(409).json({ error: 'That sequence number is already used for this course' }); }
  audit({ actorAccountId: req.user.id, action: 'academic.curriculum.updated', entityType: 'academic_curriculum_item', entityId: existing.id, req });
  res.json({ item: db.prepare('SELECT * FROM academic_curriculum_items WHERE id = ?').get(existing.id) });
});

router.delete('/curriculum/items/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const existing = db.prepare('SELECT id, sequence_no FROM academic_curriculum_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Curriculum item not found' });
  // Move the archived row out of the (course, sequence) unique slot so the number can be reused.
  db.prepare("UPDATE academic_curriculum_items SET status = 'archived', sequence_no = -id WHERE id = ?").run(existing.id);
  audit({ actorAccountId: req.user.id, action: 'academic.curriculum.archived', entityType: 'academic_curriculum_item', entityId: existing.id, req });
  res.json({ message: 'Curriculum item removed' });
});

router.delete('/assignments/:id', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const assignment = getAssignment(Number(req.params.id));
  if (!assignment) return res.status(404).json({ error: 'Teaching assignment not found' });
  const gb = db.prepare('SELECT status FROM gradebook_sets WHERE teaching_assignment_id = ?').get(assignment.id);
  if (gb && gb.status !== 'DRAFT') return res.status(409).json({ error: 'This gradebook has already been submitted. Reopen it before changing the teacher.' });
  db.prepare("UPDATE course_teaching_assignments SET status = 'inactive' WHERE id = ?").run(assignment.id);
  audit({ actorAccountId: req.user.id, action: 'academic.teacher_unassigned', entityType: 'course_teaching_assignment', entityId: assignment.id, req });
  res.json({ message: 'Teacher unassigned' });
});

// --- Report cards -----------------------------------------------------------------------------
router.get('/report-card/my', authenticate, authorize(ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT), (req, res) => {
  const profile = ensureStudentProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Student profile not found' });
  res.json({ cards: buildReportCards(profile.id) });
});

// A parent/guardian sees published results only for wards linked to them by the registry.
router.get('/report-card/ward/:accountId', authenticate, authorize(ROLES.PARENT), (req, res) => {
  const ward = db.prepare(`
    SELECT sp.id AS student_profile_id, p.display_name
    FROM accounts pa
    JOIN person_relationships pr ON pr.person_id = pa.person_id AND pr.status = 'active'
    JOIN accounts sa ON sa.person_id = pr.related_person_id AND sa.id = ?
    JOIN people p ON p.id = sa.person_id
    JOIN student_profiles sp ON sp.person_id = sa.person_id
    WHERE pa.id = ?
  `).get(Number(req.params.accountId), req.user.id);
  if (!ward) return res.status(403).json({ error: 'This student is not linked to your account' });
  res.json({ ward: { name: ward.display_name }, cards: buildReportCards(ward.student_profile_id) });
});

// Registrar preview of exactly what a student will see.
router.get('/report-card/student/:studentProfileId', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const profile = db.prepare('SELECT sp.id, p.display_name FROM student_profiles sp JOIN people p ON p.id = sp.person_id WHERE sp.id = ?').get(Number(req.params.studentProfileId));
  if (!profile) return res.status(404).json({ error: 'Student not found' });
  res.json({ student: { name: profile.display_name }, cards: buildReportCards(profile.id) });
});

export default router;

