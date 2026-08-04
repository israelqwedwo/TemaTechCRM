import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';

const router = Router();

// Get all job posts
router.get('/', (req, res) => {
  const jobs = db.prepare('SELECT * FROM job_posts ORDER BY posted_date DESC').all();
  const formattedJobs = jobs.map(j => ({
    ...j,
    requirements: j.requirements ? j.requirements.split(', ') : []
  }));
  res.json({ jobs: formattedJobs });
});

// Create a new job opening
router.post('/', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const { title, company, location, salary, type, description, requirements } = req.body;
  if (!title || !company || !location || !salary || !type || !description) {
    return res.status(400).json({ error: 'Required fields are missing' });
  }

  const reqStr = Array.isArray(requirements) ? requirements.join(', ') : (requirements || '');

  db.prepare(`
    INSERT INTO job_posts (title, company, location, salary, type, description, requirements)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(title, company, location, salary, type, description, reqStr);

  const jobs = db.prepare('SELECT * FROM job_posts ORDER BY id DESC LIMIT 1').all();
  res.status(201).json({ job: { ...jobs[0], requirements: jobs[0].requirements ? jobs[0].requirements.split(', ') : [] } });
});

// Student apply for a job
router.post('/:id/apply', authenticate, (req, res) => {
  const { resume_url } = req.body;

  const job = db.prepare('SELECT id FROM job_posts WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job opening not found' });

  db.prepare(`
    INSERT INTO job_applications (job_id, student_id, student_name, resume_url)
    VALUES (?, ?, ?, ?)
  `).run(req.params.id, req.user.id, req.user.name, resume_url || '');

  res.status(201).json({ message: 'Application submitted successfully' });
});

// Get job applications for a job post (for employers)
router.get('/:id/applications', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const applications = db.prepare('SELECT * FROM job_applications WHERE job_id = ? ORDER BY applied_date DESC').all(req.params.id);
  res.json({ applications });
});

// Edit a job opening
router.put('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const existing = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });

  const { title, company, location, salary, type, description, requirements } = req.body;
  const reqStr = Array.isArray(requirements) ? requirements.join(', ') : (requirements ?? existing.requirements);

  db.prepare(`
    UPDATE job_posts SET title = ?, company = ?, location = ?, salary = ?, type = ?, description = ?, requirements = ? WHERE id = ?
  `).run(
    title ?? existing.title,
    company ?? existing.company,
    location ?? existing.location,
    salary ?? existing.salary,
    type ?? existing.type,
    description ?? existing.description,
    reqStr,
    req.params.id
  );

  const job = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  res.json({ job: { ...job, requirements: job.requirements ? job.requirements.split(', ') : [] } });
});

// Delete a job opening
router.delete('/:id', authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.EMPLOYER), (req, res) => {
  const existing = db.prepare('SELECT * FROM job_posts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });

  db.prepare('DELETE FROM job_posts WHERE id = ?').run(req.params.id);
  res.json({ message: 'Job opening deleted' });
});

export default router;
