import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { notify } from '../campus.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';
import { enrollApplicant } from '../academicHelpers.js';

const router = Router();
const REGISTRAR_ROLES = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
export const ADMISSION_STATUSES = ['Pending Review', 'Interview Scheduled', 'Approved', 'Rejected'];
const FINAL = ['Approved', 'Rejected'];
const APPLICANT_ROLES = [ROLES.CUSTOMER, ROLES.SUBSCRIBER, ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];

const selectApplication = `
  SELECT aa.*, ap.code AS program_code, ap.name AS program_name
  FROM admissions_applications aa LEFT JOIN academic_programs ap ON ap.id = aa.program_id
`;

router.get('/', authenticate, authorize(...REGISTRAR_ROLES), (_req, res) => {
  const applications = db.prepare(`
    SELECT aa.*, ap.code AS program_code, ap.name AS program_name, p.display_name AS applicant_display_name
    FROM admissions_applications aa
    LEFT JOIN academic_programs ap ON ap.id = aa.program_id
    LEFT JOIN people p ON p.id = aa.applicant_person_id
    ORDER BY CASE aa.status WHEN 'Pending Review' THEN 0 WHEN 'Interview Scheduled' THEN 1 ELSE 2 END, aa.date DESC, aa.id DESC
  `).all();
  res.json({ applications, statuses: ADMISSION_STATUSES });
});

router.get('/my', authenticate, (req, res) => {
  const application = db.prepare(`${selectApplication} WHERE aa.applicant_person_id = ? OR lower(aa.email) = lower(?) ORDER BY aa.id DESC LIMIT 1`).get(req.user.personId, req.user.email);
  res.json({ application: application || null });
});

// Submit an application for a published programme.
router.post('/', authenticate, authorize(...APPLICANT_ROLES), (req, res) => {
  const programId = Number(req.body?.program_id);
  const document = cleanText(req.body?.document, 500);
  const program = db.prepare("SELECT id, name FROM academic_programs WHERE id = ? AND status = 'active'").get(programId);
  if (!program) return res.status(400).json({ error: 'Choose a programme from the list' });
  if (!document) return res.status(400).json({ error: 'Describe or link the supporting documents (for example certificate reference or a link to your results)' });

  const existing = db.prepare("SELECT id, status FROM admissions_applications WHERE (applicant_person_id = ? OR lower(email) = lower(?)) AND status != 'Rejected'").get(req.user.personId, req.user.email);
  if (existing) return res.status(409).json({ error: `You already have an application (${existing.status}).` });

  const result = db.prepare(`
    INSERT INTO admissions_applications (name, course, email, status, document, applicant_person_id, program_id)
    VALUES (?, ?, ?, 'Pending Review', ?, ?, ?)
  `).run(req.user.name, program.name, req.user.email, document, req.user.personId || null, program.id);
  audit({ actorAccountId: req.user.id, action: 'admission.submitted', entityType: 'admission_application', entityId: result.lastInsertRowid, newValues: { programId: program.id }, req });
  res.status(201).json({ application: db.prepare(`${selectApplication} WHERE aa.id = ?`).get(result.lastInsertRowid) });
});

// Move an application through review. Approval creates the student identity and enrolment.
router.put('/:id/status', authenticate, authorize(...REGISTRAR_ROLES), (req, res) => {
  const status = String(req.body?.status || '').trim();
  const decisionNote = cleanText(req.body?.decision_note, 500) || null;
  if (!ADMISSION_STATUSES.includes(status)) return res.status(400).json({ error: `Status must be one of: ${ADMISSION_STATUSES.join(', ')}` });
  const application = db.prepare('SELECT * FROM admissions_applications WHERE id = ?').get(req.params.id);
  if (!application) return res.status(404).json({ error: 'Application not found' });
  if (FINAL.includes(application.status)) return res.status(409).json({ error: `This application is already ${application.status}. Final decisions cannot be changed.` });
  if (status === 'Rejected' && !decisionNote) return res.status(400).json({ error: 'Please give a short reason when rejecting an application' });

  let outcome = null;
  db.exec('BEGIN');
  try {
    db.prepare("UPDATE admissions_applications SET status = ?, decision_note = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?").run(status, decisionNote, req.user.id, application.id);
    if (status === 'Approved') {
      outcome = enrollApplicant({ ...application, status }, req.user.id);
      // The applicant becomes a Student so the student portal opens on their next sign-in.
      const applicantUser = db.prepare('SELECT u.id, u.role FROM users u JOIN accounts a ON a.id = u.id WHERE a.person_id = ?').get(application.applicant_person_id);
      if (applicantUser && [ROLES.CUSTOMER, ROLES.SUBSCRIBER].includes(applicantUser.role)) {
        db.prepare("UPDATE users SET role = 'Student' WHERE id = ?").run(applicantUser.id);
        db.prepare('DELETE FROM account_roles WHERE account_id = ?').run(applicantUser.id);
        db.prepare("INSERT INTO account_roles (account_id, role_id, assigned_by) SELECT ?, id, ? FROM roles WHERE code = 'Student'").run(applicantUser.id, req.user.id);
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    console.error(error);
    return res.status(500).json({ error: 'Unable to update admission status' });
  }
  try {
    const applicant = db.prepare('SELECT id FROM accounts WHERE person_id = ?').get(application.applicant_person_id);
    if (applicant && status === 'Approved') notify([applicant.id], { kind: 'admission', title: 'Admission approved — welcome to TTI!', body: `Your application for ${application.course} was approved. Sign in again to open your student portal.`, link: '/dashboard' });
    else if (applicant && status === 'Rejected') notify([applicant.id], { kind: 'admission', title: 'Update on your application', body: `Your application for ${application.course} was not successful. Reason: ${decisionNote}`, link: '/dashboard' });
    else if (applicant && status === 'Interview Scheduled') notify([applicant.id], { kind: 'admission', title: 'Interview scheduled', body: `The admissions office will contact you about an interview for ${application.course}.`, link: '/dashboard' });
  } catch (e) { console.error('Notify failed:', e.message); }
  audit({ actorAccountId: req.user.id, action: 'admission.status_changed', entityType: 'admission_application', entityId: application.id, oldValues: { status: application.status }, newValues: { status, decisionNote, enrollmentId: outcome?.enrollmentId || null }, req });
  res.json({
    application: db.prepare(`${selectApplication} WHERE aa.id = ?`).get(application.id),
    enrollment: outcome?.enrollmentId ? db.prepare('SELECT * FROM student_enrollments WHERE id = ?').get(outcome.enrollmentId) : null,
    warning: status === 'Approved' && !outcome?.enrollmentId ? `${outcome?.reason || 'Not enrolled yet'}. The student will be enrolled automatically when an academic period is activated.` : null,
  });
});

export default router;
