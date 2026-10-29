import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText, cleanLink } from '../sanitize.js';

const router = Router();
const APPLICANT_ROLES = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];
const APPLICATION_STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];
const JOB_TYPES = ['Full-Time', 'Part-Time', 'Contract', 'Internship', 'Apprenticeship'];

const canManageAll = (req) => [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL].includes(req.user.role);
const ownsJob = (req, job) => canManageAll(req) || (req.user.role === ROLES.EMPLOYER && Number(job.owner_account_id) === Number(req.user.id));
const formatJob = (j) => ({ ...j, requirements: j.requirements ? j.requirements.split(', ') : [] });

function readJob(body, existing = null) {
  const pick = (key, max) => (body[key] === undefined ? existing?.[key] : cleanText(body[key], max));
  const job = {
    title: pick('title', 150), company: pick('company', 150), location: pick('location', 150),
    salary: pick('salary', 100), type: pick('type', 40), description: pick('description', 5000),
  };
  const requirementsRaw = body.requirements === undefined ? existing?.requirements ?? '' : body.requirements;
  job.requirements = (Array.isArray(requirementsRaw) ? requirementsRaw : String(requirementsRaw).split(','))
    .map((r) => cleanText(r, 120)).filter(Boolean).join(', ');
  const closing = body.closing_date === undefined ? existing?.closing_date ?? null : (String(body.closing_date).trim() || null);
  if (closing && !/^\d{4}-\d{2}-\d{2}$/.test(closing)) return { error: 'Closing date must be a valid date' };
  job.closing_date = closing;
  for (const key of ['title', 'company', 'location', 'salary', 'type', 'description']) {
    if (!job[key]) return { error: 'Title, company, location, salary, type and description are required' };
  }
  if (!JOB_TYPES.includes(job.type)) return { error: 'Invalid job type' };
  return { job };
}

const openFilter = "status = 'open' AND (closing_date IS NULL OR closing_date >= date('now'))";

// Public board: only open jobs.
router.get('/', (_req, res) => {
  const jobs = db.prepare(`SELECT * FROM job_posts WHERE ${openFilter} ORDER BY posted_date DESC, id DESC`).all();
  res.json({ jobs: jobs.map(formatJob) });
});

// A recruiter's own postings, with applicant counts.
router.get('/mine', authenticate, authorize(ROLES.EMPLOYER, ROLES.SUPER_ADMIN, ROLES.PRINCIPAL), (req, res) => {
  const all = canManageAll(req) && req.query.all === '1';
  const sql = `SELECT j.*, (SELECT COUNT(*) FROM job_applications a WHERE a.job_id = j.id) AS application_count FROM job_posts j ${all ? '' : 'WHERE j.owner_account_id = ?'} ORDER BY j.posted_date DESC, j.id DESC`;
  const jobs = all ? db.prepare(sql).all() : db.prepare(sql).all(req.user.id);
  res.json({ jobs: jobs.map(formatJob) });
});

router.get('/my-applications', authenticate, authorize(...APPLICANT_ROLES), (req, res) => {
  const applications = db.prepare(`
    SELECT a.id, a.job_id, a.status, a.applied_date, j.title, j.company, j.status AS job_status
    FROM job_applications a JOIN job_posts j ON j.id = a.job_id WHERE a.student_id = ? ORDER BY a.id DESC
  `).all(req.user.id);
  res.json({ applications });
});

router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const parsed = readJob(req.body || {});
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const j = parsed.job;
  const result = db.prepare(`
    INSERT INTO job_posts (title, company, location, salary, type, description, requirements, owner_account_id, closing_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
  `).run(j.title, j.company, j.location, j.salary, j.type, j.description, j.requirements, req.user.id, j.closing_date);
  audit({ actorAccountId: req.user.id, action: 'job.created', entityType: 'job_post', entityId: result.lastInsertRowid, newValues: { title: j.title }, req });
  res.status(201).json({ job: formatJob(db.prepare('SELECT * FROM job_posts WHERE id = ?').get(result.lastInsertRowid)) });
});

router.post('/:id/apply', authenticate, authorize(...APPLICANT_ROLES), (req, res) => {
  const job = db.prepare(`SELECT id FROM job_posts WHERE id = ? AND ${openFilter}`).get(req.params.id);
  if (!job) return res.status(404).json({ error: 'This job opening is no longer available' });
  const resume = cleanLink(req.body?.resume_url);
  if (resume === null) return res.status(400).json({ error: 'Resume must be an https link or a file name' });
  try {
    db.prepare('INSERT INTO job_applications (job_id, student_id, student_name, resume_url) VALUES (?, ?, ?, ?)').run(job.id, req.user.id, req.user.name, resume);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'You have already applied for this job' });
    throw error;
  }
  audit({ actorAccountId: req.user.id, action: 'job.applied', entityType: 'job_post', entityId: job.id, req });
  res.status(201).json({ message: 'Application submitted successfully' });
});

router.get('/:id/applications', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const job = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job opening not found' });
  if (!ownsJob(req, job)) return res.status(403).json({ error: 'You can only view applications for your own job postings' });
  const applications = db.prepare(`
    SELECT a.id, a.student_id, a.student_name, a.resume_url, a.status, a.applied_date, a.note,
           u.email, pf.trade, pf.skills, pf.phone
    FROM job_applications a
    JOIN users u ON u.id = a.student_id
    LEFT JOIN portfolios pf ON pf.user_id = a.student_id
    WHERE a.job_id = ? ORDER BY a.id DESC
  `).all(job.id).map((a) => ({ ...a, skills: a.skills ? a.skills.split(', ') : [] }));
  res.json({ job: formatJob(job), applications });
});

router.put('/applications/:applicationId', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const row = db.prepare('SELECT a.*, j.owner_account_id FROM job_applications a JOIN job_posts j ON j.id = a.job_id WHERE a.id = ?').get(req.params.applicationId);
  if (!row) return res.status(404).json({ error: 'Application not found' });
  if (!ownsJob(req, row)) return res.status(403).json({ error: 'You can only manage applications for your own job postings' });
  const status = req.body?.status;
  if (!APPLICATION_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid application status' });
  db.prepare("UPDATE job_applications SET status = ?, note = ?, updated_at = datetime('now') WHERE id = ?").run(status, cleanText(req.body?.note, 300) || row.note, row.id);
  audit({ actorAccountId: req.user.id, action: 'job.application_status', entityType: 'job_application', entityId: row.id, oldValues: { status: row.status }, newValues: { status }, req });
  res.json({ message: 'Application updated' });
});

router.put('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const existing = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });
  if (!ownsJob(req, existing)) return res.status(403).json({ error: 'You can only manage your own job postings' });
  const parsed = readJob(req.body || {}, existing);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  const j = parsed.job;
  db.prepare('UPDATE job_posts SET title = ?, company = ?, location = ?, salary = ?, type = ?, description = ?, requirements = ?, closing_date = ? WHERE id = ?')
    .run(j.title, j.company, j.location, j.salary, j.type, j.description, j.requirements, j.closing_date, existing.id);
  audit({ actorAccountId: req.user.id, action: 'job.updated', entityType: 'job_post', entityId: existing.id, req });
  res.json({ job: formatJob(db.prepare('SELECT * FROM job_posts WHERE id = ?').get(existing.id)) });
});

// Close (position filled) or re-open without losing the applicant history.
router.put('/:id/status', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const existing = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });
  if (!ownsJob(req, existing)) return res.status(403).json({ error: 'You can only manage your own job postings' });
  const status = req.body?.status;
  if (!['open', 'closed'].includes(status)) return res.status(400).json({ error: 'Status must be open or closed' });
  db.prepare("UPDATE job_posts SET status = ?, closed_at = CASE WHEN ? = 'closed' THEN datetime('now') ELSE NULL END WHERE id = ?").run(status, status, existing.id);
  audit({ actorAccountId: req.user.id, action: `job.${status}`, entityType: 'job_post', entityId: existing.id, req });
  res.json({ job: formatJob(db.prepare('SELECT * FROM job_posts WHERE id = ?').get(existing.id)) });
});

router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const existing = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });
  if (!ownsJob(req, existing)) return res.status(403).json({ error: 'You can only manage your own job postings' });
  const applicants = db.prepare('SELECT COUNT(*) AS n FROM job_applications WHERE job_id = ?').get(existing.id).n;
  if (applicants > 0 && req.query.confirm !== 'yes') {
    return res.status(409).json({ error: `This job has ${applicants} application(s). Close it instead to keep the applicant history, or confirm deletion.`, applicants });
  }
  db.prepare('DELETE FROM job_posts WHERE id = ?').run(existing.id);
  audit({ actorAccountId: req.user.id, action: 'job.deleted', entityType: 'job_post', entityId: existing.id, oldValues: { title: existing.title, applicants }, req });
  res.json({ message: 'Job opening deleted' });
});

export default router;
