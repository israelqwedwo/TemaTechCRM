import bcrypt from 'bcryptjs';
import db from './db.js';
import { loadSampleData } from './sampleData.js';

// Optional demo mode for hosts whose disk is wiped on every restart (e.g. Render's free plan).
// Set DEMO_PASSWORD (12+ characters) and, on each start, one account per role is created again with that password.
// Set DEMO_AUTOLOAD=true to also load the sample website content. Leave both unset for a real deployment.
const DEMO = [
  ['Demo Principal', 'principal@tti.edu.gh', 'Principal'],
  ['Demo Registrar', 'registrar@tti.edu.gh', 'Registrar'],
  ['Demo Staff', 'staff@tti.edu.gh', 'Staff'],
  ['Demo Teacher', 'teacher@tti.edu.gh', 'Teacher'],
  ['Demo Student', 'student@tti.edu.gh', 'Student'],
  ['Demo Alumni', 'graduate@tti.edu.gh', 'Graduate'],
  ['Demo Employer', 'recruiter@tti.edu.gh', 'Employer'],
  ['Demo Client', 'customer@tti.edu.gh', 'Customer'],
];

export function ensureDemoMode() {
  const pw = String(process.env.DEMO_PASSWORD || '');
  if (!pw) return;
  if (pw.length < 12) { console.warn('DEMO_PASSWORD must be at least 12 characters. Demo accounts were not created.'); return; }
  const hash = bcrypt.hashSync(pw, 10);
  for (const [name, email, role] of DEMO) {
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) continue;
    const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`;
    const uid = Number(db.prepare("INSERT INTO users (name, email, password_hash, role, avatar, is_active, approval_status) VALUES (?, ?, ?, ?, ?, 1, 'approved')").run(name, email, hash, role, avatar).lastInsertRowid);
    const [first, ...rest] = name.split(' ');
    const pid = Number(db.prepare('INSERT INTO people (first_name, last_name, display_name, avatar) VALUES (?, ?, ?, ?)').run(first, rest.join(' ') || null, name, avatar).lastInsertRowid);
    db.prepare("INSERT INTO accounts (id, person_id, email, status, email_verified_at) VALUES (?, ?, ?, 'active', datetime('now'))").run(uid, pid, email);
    db.prepare('INSERT OR IGNORE INTO account_roles (account_id, role_id) SELECT ?, id FROM roles WHERE code = ?').run(uid, role);
    if (['Student', 'Graduate'].includes(role)) db.prepare("INSERT OR IGNORE INTO student_profiles (person_id, status) VALUES (?, ?)").run(pid, role === 'Graduate' ? 'graduate' : 'active');
  }
  console.log('Demo accounts ready.');
  if (process.env.DEMO_AUTOLOAD === 'true' && !db.prepare('SELECT 1 FROM sample_registry LIMIT 1').get()) {
    const admin = db.prepare("SELECT id FROM users WHERE role = 'super_admin' ORDER BY id LIMIT 1").get();
    try { loadSampleData(admin?.id || 1); console.log('Sample content loaded.'); } catch (e) { console.warn('Sample content not loaded:', e.message); }
  }
}
