import { Router } from 'express';
import db from '../db.js';
import { authenticate, can, PERMISSIONS } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText } from '../sanitize.js';
import { notify } from '../campus.js';
import { publicFormRateLimit } from '../middleware/security.js';

const router = Router();

const REQUEST_TRANSITIONS = {
  submitted: new Set(['quoted', 'cancelled']),
  quoted: new Set(['submitted', 'cancelled']),
  cancelled: new Set(),
  contracted: new Set(['cancelled']),
  completed: new Set(),
};

const CONTRACT_TRANSITIONS = {
  awaiting_payment: new Set(['paid', 'cancelled']),
  paid: new Set(['assigned', 'cancelled']),
  assigned: new Set(['in_progress', 'cancelled']),
  in_progress: new Set(['inspection_pending']),
  inspection_pending: new Set(['completed', 'in_progress']),
  completed: new Set(),
  cancelled: new Set(),
};

function getRequest(id) {
  return db.prepare(`
    SELECT r.*, s.code AS service_code, s.name AS service_name, s.department
    FROM service_requests r
    JOIN service_catalog s ON s.id = r.service_id
    WHERE r.id = ?
  `).get(id);
}

router.get('/catalog', (_req, res) => {
  const services = db.prepare(`SELECT * FROM service_catalog WHERE status = 'active' ORDER BY name`).all();
  res.json({ services });
});

router.get('/requests/my', authenticate, (req, res) => {
  const requests = db.prepare(`
    SELECT r.*, s.name AS service_name, s.code AS service_code,
           q.id AS quote_id, q.amount AS quote_amount, q.status AS quote_status,
           c.id AS contract_id, c.status AS contract_status
    FROM service_requests r
    JOIN service_catalog s ON s.id = r.service_id
    LEFT JOIN service_quotes q ON q.request_id = r.id AND q.id = (SELECT MAX(id) FROM service_quotes q2 WHERE q2.request_id = r.id)
    LEFT JOIN service_contracts c ON c.request_id = r.id
    WHERE r.customer_account_id = ?
    ORDER BY r.created_at DESC, r.id DESC
  `).all(req.user.id);
  res.json({ requests });
});

router.post('/requests', authenticate, (req, res) => {
  const serviceId = Number(req.body?.service_id);
  const description = String(req.body?.description || '').trim();
  const requestedDate = String(req.body?.requested_date || '').trim() || null;
  const location = String(req.body?.location || '').trim() || null;
  const attachmentFileId = req.body?.attachment_file_id == null ? null : Number(req.body.attachment_file_id);

  if (!Number.isInteger(serviceId) || serviceId <= 0 || !description) {
    return res.status(400).json({ error: 'service_id and description are required' });
  }
  if (description.length > 5000 || (location && location.length > 500)) {
    return res.status(400).json({ error: 'Request details are too long' });
  }

  const service = db.prepare(`SELECT id FROM service_catalog WHERE id = ? AND status = 'active'`).get(serviceId);
  if (!service) return res.status(400).json({ error: 'Service is not available' });

  if (attachmentFileId != null) {
    const file = db.prepare('SELECT id FROM files WHERE id = ? AND owner_id = ?').get(attachmentFileId, req.user.id);
    if (!file) return res.status(400).json({ error: 'Attachment not found or not owned by the current account' });
  }

  const result = db.prepare(`
    INSERT INTO service_requests (customer_account_id, service_id, requested_date, location, description, attachment_file_id, contact_name, contact_phone, contact_email)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user.id, serviceId, requestedDate, location, description, attachmentFileId, cleanText(req.body?.name, 100) || req.user.name, cleanText(req.body?.phone, 40) || null, req.user.email);
  const request = getRequest(result.lastInsertRowid);
  audit({ actorAccountId: req.user.id, action: 'service_request.created', entityType: 'service_request', entityId: request.id, newValues: { serviceId, requestedDate, location, status: request.status }, req });
  res.status(201).json({ request });
});

const BOARD_SQL = `
  SELECT r.id, r.status, r.description, r.location, r.requested_date, r.created_at, r.staff_note, r.customer_account_id,
         s.name AS service_name, s.code AS service_code,
         COALESCE(r.contact_name, p.display_name) AS contact_name,
         COALESCE(r.contact_phone, '') AS contact_phone,
         COALESCE(r.contact_email, a.email) AS contact_email,
         q.id AS quote_id, q.amount AS quote_amount, q.status AS quote_status, q.notes AS quote_notes,
         c.id AS contract_id, c.status AS contract_status, c.assigned_team, c.scheduled_date,
         (SELECT note FROM service_updates u WHERE u.contract_id = c.id ORDER BY u.id DESC LIMIT 1) AS last_update,
         (SELECT progress_percent FROM service_updates u WHERE u.contract_id = c.id ORDER BY u.id DESC LIMIT 1) AS progress,
         (SELECT outcome FROM service_inspections i WHERE i.contract_id = c.id) AS inspection_outcome
  FROM service_requests r
  JOIN service_catalog s ON s.id = r.service_id
  LEFT JOIN accounts a ON a.id = r.customer_account_id
  LEFT JOIN people p ON p.id = a.person_id
  LEFT JOIN service_quotes q ON q.request_id = r.id AND q.id = (SELECT MAX(id) FROM service_quotes q2 WHERE q2.request_id = r.id)
  LEFT JOIN service_contracts c ON c.request_id = r.id`;

router.get('/requests', authenticate, can(PERMISSIONS.SERVICES_READ), (_req, res) => {
  res.json({ requests: db.prepare(`${BOARD_SQL} ORDER BY r.created_at DESC, r.id DESC LIMIT 500`).all() });
});

// Who can be sent to a job: students and graduates (with their trade) and instructors who supervise.
router.get('/artisans', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (_req, res) => {
  const artisans = db.prepare(`
    SELECT sp.id AS student_profile_id, p.display_name AS name, sp.student_number, pf.trade
    FROM student_profiles sp JOIN people p ON p.id = sp.person_id
    LEFT JOIN accounts a ON a.person_id = p.id LEFT JOIN portfolios pf ON pf.user_id = a.id
    WHERE sp.status != 'withdrawn' ORDER BY p.display_name LIMIT 500`).all();
  const supervisors = db.prepare(`
    SELECT a.id AS account_id, p.display_name AS name FROM accounts a JOIN people p ON p.id = a.person_id
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE r.code IN ('Instructor','Teacher') AND a.status = 'active' ORDER BY p.display_name`).all();
  res.json({ artisans, supervisors });
});

// Anyone can ask for an artisan, no account needed. Staff are told straight away.
function createRequest({ serviceId, description, location, requestedDate, name, phone, email, accountId }, req) {
  const info = db.prepare(`INSERT INTO service_requests (customer_account_id, service_id, requested_date, location, description, contact_name, contact_phone, contact_email)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(accountId, serviceId, requestedDate, location, description, name, phone, email);
  const id = Number(info.lastInsertRowid);
  audit({ actorAccountId: accountId, action: 'service_request.created', entityType: 'service_request', entityId: id, newValues: { serviceId, via: accountId ? 'account' : 'web form' }, req });
  const staff = db.prepare(`SELECT DISTINCT a.id FROM accounts a JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE a.status = 'active' AND r.code IN ('super_admin','Principal','Staff')`).all().map((x) => x.id);
  const svc = db.prepare('SELECT name FROM service_catalog WHERE id = ?').get(serviceId);
  notify(staff, { kind: 'request', title: `New request: ${svc?.name || 'artisan'}`, body: `${name || 'A client'}${location ? ` · ${location}` : ''}. Call ${phone || 'them'} to agree the job.`, link: '/dashboard?tab=hire', email: false });
  return id;
}
function readEnquiry(b = {}) {
  const serviceId = Number(b.service_id);
  const description = cleanText(b.description, 2000), location = cleanText(b.location, 200) || null;
  const name = cleanText(b.name, 100), phone = cleanText(b.phone, 40), email = cleanText(b.email, 120) || null;
  const requestedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b.requested_date || '')) ? b.requested_date : null;
  if (!Number.isInteger(serviceId) || !db.prepare("SELECT 1 FROM service_catalog WHERE id = ? AND status = 'active'").get(serviceId)) return { error: 'Choose the kind of artisan you need' };
  if (description.length < 10) return { error: 'Tell us a little about the work, at least one sentence' };
  if (!name) return { error: 'Add your name' };
  if (!/[0-9]{9,}/.test(phone.replace(/[\s+()-]/g, ''))) return { error: 'Add a phone number we can call (with WhatsApp if possible)' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'That email address does not look right' };
  return { serviceId, description, location, requestedDate, name, phone, email };
}
router.post('/enquiry', publicFormRateLimit, (req, res) => {
  if (req.body?.website) return res.status(201).json({ reference: 'TTI-0' }); // honeypot: bots fill this in
  const d = readEnquiry(req.body); if (d.error) return res.status(400).json({ error: d.error });
  const id = createRequest({ ...d, accountId: null }, req);
  res.status(201).json({ reference: `TTI-${id}` });
});

router.post('/requests/:id/note', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const note = cleanText(req.body?.note, 1000);
  const r = db.prepare('SELECT id FROM service_requests WHERE id = ?').get(req.params.id);
  if (!r) return res.status(404).json({ error: 'Request not found' });
  db.prepare("UPDATE service_requests SET staff_note = ?, updated_at = datetime('now') WHERE id = ?").run(note || null, r.id);
  res.json({ success: true });
});

router.post('/requests/:id/cancel', authenticate, (req, res) => {
  const r = getRequest(req.params.id);
  if (!r) return res.status(404).json({ error: 'Request not found' });
  const isOwner = r.customer_account_id && r.customer_account_id === req.user.id;
  const manager = db.prepare(`SELECT 1 FROM account_roles ar JOIN roles ro ON ro.id = ar.role_id JOIN role_permissions rp ON rp.role_id = ro.id JOIN permissions pe ON pe.id = rp.permission_id WHERE ar.account_id = ? AND pe.code = 'services.manage'`).get(req.user.id);
  if (!isOwner && !manager) return res.status(403).json({ error: 'Access denied' });
  if (!REQUEST_TRANSITIONS[r.status]?.has('cancelled')) return res.status(409).json({ error: 'This request can no longer be cancelled' });
  const c = db.prepare('SELECT status FROM service_contracts WHERE request_id = ?').get(r.id);
  if (c && !['awaiting_payment', 'cancelled'].includes(c.status)) return res.status(409).json({ error: 'Work has already started or been paid for. Talk to the school office.' });
  db.prepare("UPDATE service_requests SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(r.id);
  db.prepare("UPDATE service_contracts SET status = 'cancelled', updated_at = datetime('now') WHERE request_id = ? AND status = 'awaiting_payment'").run(r.id);
  audit({ actorAccountId: req.user.id, action: 'service_request.cancelled', entityType: 'service_request', entityId: r.id, req });
  res.json({ success: true });
});

router.get('/requests/:id', authenticate, (req, res) => {
  const request = getRequest(req.params.id);
  if (!request) return res.status(404).json({ error: 'Service request not found' });
  const isOwner = request.customer_account_id === req.user.id;
  const staff = db.prepare(`SELECT 1 FROM account_roles ar JOIN roles r ON r.id = ar.role_id WHERE ar.account_id = ? AND r.code IN ('super_admin','Principal','Staff','Instructor')`).get(req.user.id);
  if (!isOwner && !staff) return res.status(403).json({ error: 'Access denied' });

  const quotes = db.prepare('SELECT * FROM service_quotes WHERE request_id = ? ORDER BY id DESC').all(request.id);
  const contract = db.prepare('SELECT * FROM service_contracts WHERE request_id = ?').get(request.id) || null;
  const updates = contract ? db.prepare('SELECT * FROM service_updates WHERE contract_id = ? ORDER BY created_at DESC, id DESC').all(contract.id) : [];
  const inspection = contract ? db.prepare('SELECT * FROM service_inspections WHERE contract_id = ?').get(contract.id) || null : null;
  res.json({ request, quotes, contract, updates, inspection });
});

router.post('/requests/:id/quotes', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const request = getRequest(req.params.id);
  const amount = Number(req.body?.amount);
  const validityUntil = String(req.body?.validity_until || '').trim() || null;
  const notes = String(req.body?.notes || '').trim() || null;
  if (!request) return res.status(404).json({ error: 'Service request not found' });
  if (!Number.isSafeInteger(amount) || amount <= 0) return res.status(400).json({ error: 'Quote amount must be a positive whole number' });
  if (amount > 1000000000) return res.status(400).json({ error: 'Quote amount is outside the permitted range' });
  if (!['submitted', 'quoted'].includes(request.status)) return res.status(409).json({ error: `Request cannot be quoted from status ${request.status}` });

  const tx = db.transaction(() => {
    const result = db.prepare(`INSERT INTO service_quotes (request_id, amount, validity_until, notes, status, created_by) VALUES (?, ?, ?, ?, 'sent', ?)`).run(request.id, amount, validityUntil, notes, req.user.id);
    db.prepare(`UPDATE service_requests SET status = 'quoted', updated_at = datetime('now') WHERE id = ?`).run(request.id);
    return result.lastInsertRowid;
  });
  const quoteId = tx();
  audit({ actorAccountId: req.user.id, action: 'service_quote.created', entityType: 'service_quote', entityId: quoteId, newValues: { requestId: request.id, amount, status: 'sent' }, req });
  res.status(201).json({ quote: db.prepare('SELECT * FROM service_quotes WHERE id = ?').get(quoteId), request: getRequest(request.id) });
});

router.post('/quotes/:id/decision', authenticate, (req, res) => {
  const decision = String(req.body?.decision || '').toLowerCase();
  if (!['approve', 'reject'].includes(decision)) return res.status(400).json({ error: 'Decision must be approve or reject' });
  const quote = db.prepare(`SELECT q.*, r.customer_account_id, r.status AS request_status FROM service_quotes q JOIN service_requests r ON r.id = q.request_id WHERE q.id = ?`).get(req.params.id);
  if (!quote) return res.status(404).json({ error: 'Quote not found' });
  const isOwner = quote.customer_account_id && quote.customer_account_id === req.user.id;
  const manager = !isOwner && db.prepare(`SELECT 1 FROM account_roles ar JOIN roles ro ON ro.id = ar.role_id JOIN role_permissions rp ON rp.role_id = ro.id JOIN permissions pe ON pe.id = rp.permission_id WHERE ar.account_id = ? AND pe.code = 'services.manage'`).get(req.user.id);
  if (!isOwner && !manager) return res.status(403).json({ error: 'Only the client or the school office can decide on this quote' });
  if (manager && !req.body?.on_behalf) return res.status(400).json({ error: 'Confirm that the client gave you their answer' });
  if (quote.status !== 'sent') return res.status(409).json({ error: `Quote is already ${quote.status}` });
  if (quote.validity_until && new Date(quote.validity_until).getTime() < Date.now()) return res.status(409).json({ error: 'Quote has expired' });

  const now = new Date().toISOString();
  db.prepare(`UPDATE service_quotes SET status = ?, ${decision === 'approve' ? 'approved_at' : 'rejected_at'} = ?, updated_at = datetime('now') WHERE id = ?`).run(decision === 'approve' ? 'approved' : 'rejected', now, quote.id);
  db.prepare(`UPDATE service_requests SET status = ? , updated_at = datetime('now') WHERE id = ?`).run(decision === 'approve' ? 'contracted' : 'submitted', quote.request_id);
  audit({ actorAccountId: req.user.id, action: decision === 'approve' ? 'service_quote.approved' : 'service_quote.rejected', entityType: 'service_quote', entityId: quote.id, newValues: { status: decision === 'approve' ? 'approved' : 'rejected' }, req });
  res.json({ quote: db.prepare('SELECT * FROM service_quotes WHERE id = ?').get(quote.id) });
});

router.post('/quotes/:id/contract', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const quote = db.prepare(`SELECT q.*, r.customer_account_id, r.requested_date FROM service_quotes q JOIN service_requests r ON r.id = q.request_id WHERE q.id = ?`).get(req.params.id);
  if (!quote) return res.status(404).json({ error: 'Quote not found' });
  if (quote.status !== 'approved') return res.status(409).json({ error: 'Only an approved quote can become a contract' });
  const existing = db.prepare('SELECT id FROM service_contracts WHERE quote_id = ?').get(quote.id);
  if (existing) return res.status(409).json({ error: 'A contract already exists for this quote' });

  const result = db.prepare(`INSERT INTO service_contracts (request_id, quote_id, customer_account_id, amount, scheduled_date) VALUES (?, ?, ?, ?, ?)`).run(quote.request_id, quote.id, quote.customer_account_id, quote.amount, quote.requested_date);
  const contract = db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(result.lastInsertRowid);
  audit({ actorAccountId: req.user.id, action: 'service_contract.created', entityType: 'service_contract', entityId: contract.id, newValues: { requestId: quote.request_id, quoteId: quote.id, amount: quote.amount, status: contract.status }, req });
  res.status(201).json({ contract });
});

router.post('/contracts/:id/payment-confirmed', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const contract = db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(req.params.id);
  if (!contract) return res.status(404).json({ error: 'Contract not found' });
  if (contract.status !== 'awaiting_payment') return res.status(409).json({ error: `Contract cannot be marked paid from ${contract.status}` });
  db.prepare(`UPDATE service_contracts SET status = 'paid', updated_at = datetime('now') WHERE id = ?`).run(contract.id);
  audit({ actorAccountId: req.user.id, action: 'service_contract.payment_confirmed', entityType: 'service_contract', entityId: contract.id, oldValues: { status: contract.status }, newValues: { status: 'paid' }, req });
  res.json({ contract: db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(contract.id) });
});

router.post('/contracts/:id/assign', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const contract = db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(req.params.id);
  const teamName = String(req.body?.team_name || '').trim();
  const instructorAccountId = req.body?.instructor_account_id == null ? null : Number(req.body.instructor_account_id);
  const studentProfileIds = Array.isArray(req.body?.student_profile_ids)
    ? [...new Set(req.body.student_profile_ids.map(Number).filter(Number.isInteger))]
    : [];
  if (!contract) return res.status(404).json({ error: 'Contract not found' });
  if (contract.status !== 'paid') return res.status(409).json({ error: 'Contract must be paid before assignment' });
  if (!teamName) return res.status(400).json({ error: 'team_name is required' });
  if (instructorAccountId != null && !Number.isInteger(instructorAccountId)) return res.status(400).json({ error: 'Invalid instructor account' });
  if (studentProfileIds.some((id) => !db.prepare("SELECT 1 FROM student_profiles WHERE id = ? AND status != 'withdrawn'").get(id))) {
    return res.status(400).json({ error: 'One or more student profiles are invalid' });
  }

  const tx = db.transaction(() => {
    const result = db.prepare(`INSERT INTO service_assignments (contract_id, instructor_account_id, team_name) VALUES (?, ?, ?)`).run(contract.id, instructorAccountId, teamName);
    for (const studentProfileId of studentProfileIds) {
      db.prepare(`INSERT OR IGNORE INTO service_assignment_students (assignment_id, student_profile_id) VALUES (?, ?)`).run(result.lastInsertRowid, studentProfileId);
    }
    db.prepare(`UPDATE service_contracts SET status = 'assigned', assigned_team = ?, updated_at = datetime('now') WHERE id = ?`).run(teamName, contract.id);
    return result.lastInsertRowid;
  });
  const assignmentId = tx();
  audit({ actorAccountId: req.user.id, action: 'service_contract.assigned', entityType: 'service_contract', entityId: contract.id, newValues: { teamName, instructorAccountId, studentProfileIds, status: 'assigned' }, req });
  res.status(201).json({
    assignment: db.prepare('SELECT * FROM service_assignments WHERE id = ?').get(assignmentId),
    students: db.prepare(`SELECT sas.student_profile_id, p.display_name AS student_name, sp.student_number
                         FROM service_assignment_students sas
                         JOIN student_profiles sp ON sp.id = sas.student_profile_id
                         JOIN people p ON p.id = sp.person_id
                         WHERE sas.assignment_id = ?`).all(assignmentId),
    contract: db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(contract.id)
  });
});

router.post('/contracts/:id/updates', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const contract = db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(req.params.id);
  const status = String(req.body?.status || '').trim();
  const note = String(req.body?.note || '').trim();
  const progress = req.body?.progress_percent == null ? null : Number(req.body.progress_percent);
  if (!contract) return res.status(404).json({ error: 'Contract not found' });
  if (!CONTRACT_TRANSITIONS[contract.status]?.has(status)) return res.status(409).json({ error: `Invalid contract transition: ${contract.status} -> ${status}` });
  if (!note || note.length > 3000) return res.status(400).json({ error: 'A progress note is required' });
  if (progress != null && (!Number.isInteger(progress) || progress < 0 || progress > 100)) return res.status(400).json({ error: 'progress_percent must be an integer from 0 to 100' });

  db.prepare(`INSERT INTO service_updates (contract_id, status, progress_percent, note, created_by) VALUES (?, ?, ?, ?, ?)`).run(contract.id, status, progress, note, req.user.id);
  const timestamps = status === 'in_progress' ? { started_at: "datetime('now')" } : status === 'completed' ? { completed_at: "datetime('now')" } : {};
  if (status === 'in_progress') db.prepare(`UPDATE service_contracts SET status = ?, started_at = COALESCE(started_at, datetime('now')), updated_at = datetime('now') WHERE id = ?`).run(status, contract.id);
  else if (status === 'completed') db.prepare(`UPDATE service_contracts SET status = ?, completed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(status, contract.id);
  else db.prepare(`UPDATE service_contracts SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, contract.id);
  audit({ actorAccountId: req.user.id, action: 'service_contract.updated', entityType: 'service_contract', entityId: contract.id, oldValues: { status: contract.status }, newValues: { status, progress }, req });
  res.status(201).json({ update: db.prepare('SELECT * FROM service_updates WHERE contract_id = ? ORDER BY id DESC LIMIT 1').get(contract.id), contract: db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(contract.id) });
});

router.post('/contracts/:id/inspection', authenticate, can(PERMISSIONS.SERVICES_MANAGE), (req, res) => {
  const contract = db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(req.params.id);
  const outcome = String(req.body?.outcome || '').toLowerCase();
  const notes = String(req.body?.notes || '').trim() || null;
  if (!contract) return res.status(404).json({ error: 'Contract not found' });
  if (contract.status !== 'inspection_pending') return res.status(409).json({ error: 'Contract is not awaiting inspection' });
  if (!['passed', 'failed'].includes(outcome)) return res.status(400).json({ error: 'Inspection outcome must be passed or failed' });
  const result = db.prepare(`INSERT INTO service_inspections (contract_id, outcome, notes, inspected_by) VALUES (?, ?, ?, ?)`).run(contract.id, outcome, notes, req.user.id);
  const nextStatus = outcome === 'passed' ? 'completed' : 'in_progress';
  db.prepare(`UPDATE service_contracts SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END, updated_at = datetime('now') WHERE id = ?`).run(nextStatus, nextStatus, contract.id);
  audit({ actorAccountId: req.user.id, action: 'service_contract.inspected', entityType: 'service_contract', entityId: contract.id, newValues: { outcome, status: nextStatus }, req });
  res.status(201).json({ inspection: db.prepare('SELECT * FROM service_inspections WHERE id = ?').get(result.lastInsertRowid), contract: db.prepare('SELECT * FROM service_contracts WHERE id = ?').get(contract.id) });
});

export default router;
