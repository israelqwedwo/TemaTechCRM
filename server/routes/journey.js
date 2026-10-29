import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();
const staffRoles = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR, ROLES.INSTRUCTOR, ROLES.STAFF];

function getJourney(studentProfileId) {
  const student = db.prepare(`
    SELECT sp.*, p.first_name, p.middle_name, p.last_name, p.display_name, p.phone, a.email,
           se.id AS enrollment_id, se.student_number AS current_student_number, se.status AS enrollment_status,
           ap.id AS program_id, ap.code AS program_code, ap.name AS program_name, ap.category AS program_category,
           adp.id AS academic_period_id, adp.name AS academic_period_name, adp.start_date, adp.end_date
    FROM student_profiles sp
    JOIN people p ON p.id = sp.person_id
    LEFT JOIN accounts a ON a.person_id = p.id
    LEFT JOIN student_enrollments se ON se.student_profile_id = sp.id AND se.id = (
      SELECT se2.id FROM student_enrollments se2 WHERE se2.student_profile_id = sp.id ORDER BY se2.id DESC LIMIT 1
    )
    LEFT JOIN academic_programs ap ON ap.id = se.program_id
    LEFT JOIN academic_periods adp ON adp.id = se.academic_period_id
    WHERE sp.id = ?
  `).get(studentProfileId);
  if (!student) return null;

  const application = db.prepare(`
    SELECT id, course, status, date, decision_note, reviewed_at
    FROM admissions_applications
    WHERE applicant_person_id = ? OR lower(email) = lower(?)
    ORDER BY id DESC LIMIT 1
  `).get(student.person_id, student.email || '');

  const courses = student.enrollment_id ? db.prepare(`
    SELECT ce.id AS course_enrollment_id, ac.id AS course_id, ac.code, ac.name, ac.credits, ce.status
    FROM course_enrollments ce JOIN academic_courses ac ON ac.id = ce.course_id
    WHERE ce.student_enrollment_id = ? ORDER BY ac.level, ac.code
  `).all(student.enrollment_id) : [];

  const results = student.enrollment_id ? db.prepare(`
    SELECT ar.id, ar.score, ar.grade, ar.comment, a.name AS assessment_name, a.assessment_type,
           a.weight, a.max_score, ac.code AS course_code, ac.name AS course_name
    FROM assessment_results ar
    JOIN assessments a ON a.id = ar.assessment_id
    JOIN course_enrollments ce ON ce.id = ar.course_enrollment_id
    JOIN academic_courses ac ON ac.id = ce.course_id
    WHERE ce.student_enrollment_id = ?
    ORDER BY ac.code, a.id
  `).all(student.enrollment_id) : [];

  const account = db.prepare('SELECT id FROM accounts WHERE person_id = ?').get(student.person_id);
  const legacyUserId = account?.id || -1;
  const skills = db.prepare(`
    SELECT s.id, s.name, s.category, ps.proficiency, ps.verification_status, ps.verified_at
    FROM portfolios po JOIN portfolio_skills ps ON ps.portfolio_id = po.id
    JOIN skills s ON s.id = ps.skill_id
    WHERE po.user_id = ? ORDER BY s.category, s.name
  `).all(legacyUserId);

  const portfolio = db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get(legacyUserId) || null;
  const portfolioId = portfolio?.id || null;
  const projects = portfolioId ? db.prepare(`
    SELECT pp.id, pp.title, pp.description, pp.image, COALESCE(pv.status, 'unverified') AS verification_status,
           pv.verified_at, pv.note AS verification_note
    FROM portfolio_projects pp LEFT JOIN project_verifications pv ON pv.project_id = pp.id
    WHERE pp.portfolio_id = ? ORDER BY pp.id DESC
  `).all(portfolioId) : [];

  const tradeProjects = db.prepare(`
    SELECT sc.id AS contract_id, sc.status AS contract_status, sc.scheduled_date, sc.completed_at,
           sr.description, sr.location, svc.name AS service_name, svc.department,
           sa.id AS assignment_id, sa.team_name, sa.assigned_at,
           i.display_name AS instructor_name
    FROM service_assignment_students sas
    JOIN service_assignments sa ON sa.id = sas.assignment_id
    JOIN service_contracts sc ON sc.id = sa.contract_id
    JOIN service_requests sr ON sr.id = sc.request_id
    JOIN service_catalog svc ON svc.id = sr.service_id
    LEFT JOIN accounts ia ON ia.id = sa.instructor_account_id
    LEFT JOIN people i ON i.id = ia.person_id
    WHERE sas.student_profile_id = ?
    ORDER BY sa.assigned_at DESC, sc.id DESC
  `).all(studentProfileId);

  const employment = db.prepare(`
    SELECT eo.*, o.name AS organization_name
    FROM employment_outcomes eo LEFT JOIN organizations o ON o.id = eo.organization_id
    WHERE eo.student_profile_id = ? ORDER BY eo.start_date DESC, eo.id DESC
  `).all(studentProfileId);

  return {
    student,
    application,
    academic: { courses, results },
    career: { portfolio, skills, projects, employment },
    trade: { projects: tradeProjects }
  };
}

router.get('/my', authenticate, authorize(...[ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT]), (req, res) => {
  const linked = db.prepare(`SELECT sp.id FROM student_profiles sp JOIN people p ON p.id = sp.person_id JOIN accounts a ON a.person_id = p.id WHERE a.id = ? LIMIT 1`).get(req.user.id);
  if (!linked) return res.json({ journey: null, message: 'No student profile is linked to this account yet.' });
  const journey = getJourney(linked.id);
  if (!journey) return res.status(404).json({ error: 'Student profile not found' });
  res.json({ journey });
});

router.get('/students/:studentProfileId', authenticate, authorize(...staffRoles), (req, res) => {
  const journey = getJourney(Number(req.params.studentProfileId));
  if (!journey) return res.status(404).json({ error: 'Student profile not found' });
  res.json({ journey });
});

export default router;
