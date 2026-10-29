import db from './db.js';

export function nextStudentNumber() {
  const year = new Date().getFullYear();
  const row = db.prepare("SELECT student_number FROM student_enrollments WHERE student_number LIKE ? ORDER BY id DESC LIMIT 1").get(`TTI-${year}-%`);
  const next = row ? Number(String(row.student_number).split('-').pop()) + 1 : 1;
  return `TTI-${year}-${String(next).padStart(5, '0')}`;
}

/** Make sure every active student in (programme, period) is on every active course of the programme. */
export function syncCourseEnrollments(programId, periodId) {
  const courses = db.prepare("SELECT id FROM academic_courses WHERE program_id = ? AND status = 'active'").all(programId);
  const enrollments = db.prepare("SELECT id FROM student_enrollments WHERE program_id = ? AND academic_period_id = ? AND status = 'active'").all(programId, periodId);
  const insert = db.prepare("INSERT OR IGNORE INTO course_enrollments (student_enrollment_id, course_id, status) VALUES (?, ?, 'enrolled')");
  for (const se of enrollments) for (const c of courses) insert.run(se.id, c.id);
}

export function activePeriod() {
  return db.prepare("SELECT * FROM academic_periods WHERE status = 'active' ORDER BY start_date DESC LIMIT 1").get();
}

/** Create (or return) the student profile, enrolment and course enrolments for an approved applicant. */
export function enrollApplicant(application, actorId) {
  if (!application.applicant_person_id || !application.program_id) return { profile: null, enrollmentId: null, reason: 'Application is not linked to a programme' };
  let profile = db.prepare('SELECT * FROM student_profiles WHERE person_id = ?').get(application.applicant_person_id);
  if (!profile) {
    const result = db.prepare("INSERT INTO student_profiles (person_id, status) VALUES (?, 'active')").run(application.applicant_person_id);
    profile = db.prepare('SELECT * FROM student_profiles WHERE id = ?').get(result.lastInsertRowid);
  } else {
    db.prepare("UPDATE student_profiles SET status = 'active' WHERE id = ?").run(profile.id);
  }
  const period = activePeriod();
  if (!period) return { profile, enrollmentId: null, reason: 'No academic period is active yet' };
  const existing = db.prepare('SELECT id FROM student_enrollments WHERE student_profile_id = ? AND academic_period_id = ?').get(profile.id, period.id);
  if (existing) return { profile, enrollmentId: existing.id };
  const enrollment = db.prepare("INSERT INTO student_enrollments (student_profile_id, program_id, academic_period_id, student_number, status, admitted_at) VALUES (?, ?, ?, ?, 'active', datetime('now'))")
    .run(profile.id, application.program_id, period.id, nextStudentNumber());
  db.prepare("INSERT INTO student_status_history (student_profile_id, status, reason, changed_by) VALUES (?, 'active', 'Admission approved and enrollment created', ?)").run(profile.id, actorId);
  syncCourseEnrollments(application.program_id, period.id);
  return { profile, enrollmentId: Number(enrollment.lastInsertRowid) };
}

export function gradeForScore(percent, rules) {
  if (!rules?.bands || !Array.isArray(rules.bands)) return null;
  const numeric = Number(percent);
  const band = rules.bands.find((b) => numeric >= Number(b.min) && numeric <= Number(b.max));
  return band?.grade || null;
}

export function parseRules(row) {
  if (!row) return null;
  try { return JSON.parse(row.rules_json); } catch { return null; }
}

/**
 * Published results for one student profile, grouped by enrolment. Nothing is shown until the
 * gradebook for that course/period is PUBLISHED. The overall grade comes only from the active
 * grading rule configured by TTI; if none exists the card shows scores without inventing grades.
 */
export function buildReportCards(profileId) {
  const enrollments = db.prepare(`
    SELECT se.id AS student_enrollment_id, se.student_number, se.academic_period_id, per.name AS period_name,
           per.start_date, per.end_date, ap.id AS program_id, ap.name AS program_name, ap.code AS program_code
    FROM student_enrollments se
    JOIN academic_periods per ON per.id = se.academic_period_id
    JOIN academic_programs ap ON ap.id = se.program_id
    WHERE se.student_profile_id = ? AND se.status IN ('active','completed')
    ORDER BY per.start_date DESC
  `).all(profileId);

  return enrollments.map((enrollment) => {
    const rule = parseRules(db.prepare("SELECT * FROM academic_grading_rules WHERE program_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1").get(enrollment.program_id));
    const rows = db.prepare(`
      SELECT ac.id AS course_id, ac.code, ac.name, ac.credits,
             a.id AS assessment_id, a.name AS assessment_name, a.assessment_type, a.max_score, a.weight,
             ar.score, ar.grade, ar.absent
      FROM course_enrollments ce
      JOIN academic_courses ac ON ac.id = ce.course_id
      JOIN assessments a ON a.course_id = ac.id AND a.academic_period_id = ? AND a.published_at IS NOT NULL
      JOIN assessment_results ar ON ar.assessment_id = a.id AND ar.course_enrollment_id = ce.id
      WHERE ce.student_enrollment_id = ?
        AND EXISTS (SELECT 1 FROM course_teaching_assignments cta JOIN gradebook_sets gs ON gs.teaching_assignment_id = cta.id
                    WHERE cta.course_id = ac.id AND cta.academic_period_id = ? AND gs.status = 'PUBLISHED')
      ORDER BY ac.code, a.id
    `).all(enrollment.academic_period_id, enrollment.student_enrollment_id, enrollment.academic_period_id);

    const byCourse = new Map();
    for (const r of rows) {
      if (!byCourse.has(r.course_id)) byCourse.set(r.course_id, { course_id: r.course_id, code: r.code, name: r.name, credits: r.credits, assessments: [], total_score: 0, weight_total: 0, raw_score: 0, raw_max: 0 });
      const course = byCourse.get(r.course_id);
      course.assessments.push({ name: r.assessment_name, type: r.assessment_type, score: r.score, max_score: r.max_score, weight: r.weight, grade: r.grade, absent: !!r.absent });
      course.total_score += r.max_score > 0 ? (r.score / r.max_score) * r.weight : 0;
      course.weight_total += r.weight;
      course.raw_score += r.score;
      course.raw_max += r.max_score;
    }
    const courses = [...byCourse.values()].map((c) => {
      const percent = c.weight_total > 0 ? (c.total_score / c.weight_total) * 100 : (c.raw_max > 0 ? (c.raw_score / c.raw_max) * 100 : null);
      return {
        course_id: c.course_id, code: c.code, name: c.name, credits: c.credits, assessments: c.assessments,
        total_score: Math.round(c.total_score * 100) / 100,
        weight_total: c.weight_total,
        percentage: percent == null ? null : Math.round(percent * 10) / 10,
        overall_grade: percent == null ? null : gradeForScore(percent, rule),
      };
    });
    return { ...enrollment, courses };
  }).filter((c) => c.courses.length);
}
