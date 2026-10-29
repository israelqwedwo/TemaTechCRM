import bcrypt from 'bcryptjs';
import db from './db.js';

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount > 0) return;

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  let users = [
    { name: 'TTI Super Admin', email: 'admin@cms.local', password: 'admin123', role: 'super_admin' },
    { name: 'Demo Principal', email: 'principal@tti.edu.gh', password: 'principal123', role: 'Principal' },
    { name: 'Demo Registrar', email: 'registrar@tti.edu.gh', password: 'registrar123', role: 'Registrar' },
    { name: 'Demo Instructor', email: 'instructor@tti.edu.gh', password: 'instructor123', role: 'Instructor' },
    { name: 'Demo Teacher', email: 'teacher@tti.edu.gh', password: 'teacher12345', role: 'Teacher' },
    { name: 'Demo Student', email: 'student@tti.edu.gh', password: 'student123', role: 'Student' },
    { name: 'Demo Graduate', email: 'graduate@tti.edu.gh', password: 'graduate123', role: 'Graduate' },
    { name: 'Demo Graduate Two', email: 'jesse@tti.edu.gh', password: 'jesse123', role: 'Graduate' },
    { name: 'Demo Employer', email: 'recruiter@tti.edu.gh', password: 'recruiter123', role: 'Employer' },
    { name: 'Demo Parent', email: 'parent@tti.edu.gh', password: 'parent123', role: 'Parent' },
    { name: 'Demo Administrative Staff', email: 'staff@tti.edu.gh', password: 'staff123', role: 'Staff' },
    { name: 'Demo Customer', email: 'customer@tti.edu.gh', password: 'customer123', role: 'subscriber' },
  ];

  // Never ship well-known demo passwords to production. In production a fresh database only gets the
  // demo accounts when SEED_DEMO_DATA=true; otherwise a single Super Admin is created from the environment.
  if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO_DATA !== 'true') {
    const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = String(process.env.ADMIN_PASSWORD || '');
    if (!email || password.length < 12) {
      console.warn('Production database is empty. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars) to create the first Super Admin.');
      return;
    }
    users = [{ name: 'TTI Super Admin', email, password, role: 'super_admin' }];
  }

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, avatar) VALUES (?, ?, ?, ?, ?)'
  );

  const userIds = {};
  for (const u of users) {
    const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(u.email)}`;
    const result = insertUser.run(u.name, u.email, hash(u.password), u.role, avatar);
    userIds[u.role] = result.lastInsertRowid;
    userIds[u.email] = result.lastInsertRowid;
  }

  // The identity model is initialized before the demo users are seeded.
  // Create the corresponding person/account/role records here as well so
  // seeded admin and staff accounts can authenticate through the canonical
  // identity layer instead of falling back to a missing account.
  const insertPerson = db.prepare(`
    INSERT INTO people (first_name, last_name, display_name, avatar)
    VALUES (?, ?, ?, ?)
  `);
  const insertAccount = db.prepare(`
    INSERT OR IGNORE INTO accounts (id, person_id, email, status, email_verified_at)
    VALUES (?, ?, ?, 'active', datetime('now'))
  `);
  const insertRole = db.prepare('INSERT OR IGNORE INTO roles (code, name, description) VALUES (?, ?, ?)');
  const insertAccountRole = db.prepare(`
    INSERT OR IGNORE INTO account_roles (account_id, role_id)
    SELECT ?, id FROM roles WHERE code = ?
  `);

  for (const u of users) {
    const userId = Number(userIds[u.email]);
    const existingAccount = db.prepare('SELECT id FROM accounts WHERE id = ?').get(userId);
    let personId = existingAccount?.person_id;

    if (!personId) {
      const parts = String(u.name).trim().split(/\s+/);
      const first = parts.shift() || 'User';
      const last = parts.join(' ') || null;
      const avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(u.email)}`;
      const person = insertPerson.run(first, last, u.name, avatar);
      personId = Number(person.lastInsertRowid);
      insertAccount.run(userId, personId, u.email);
    }

    insertRole.run(u.role, u.role, `Local development role for ${u.role}`);
    insertAccountRole.run(userId, u.role);
    db.prepare(`UPDATE accounts SET status = 'active', updated_at = datetime('now') WHERE id = ?`).run(userId);

    if (['Student', 'Graduate', 'PastStudent'].includes(u.role)) {
      db.prepare(`
        INSERT OR IGNORE INTO student_profiles (person_id, status)
        VALUES (?, ?)
      `).run(personId, u.role === 'Student' ? 'active' : 'graduate');
    }
    if (['Principal', 'Registrar', 'Staff', 'Instructor', 'Teacher'].includes(u.role)) {
      db.prepare(`
        INSERT OR IGNORE INTO staff_profiles (person_id, job_title, employment_status)
        VALUES (?, ?, 'active')
      `).run(personId, u.role);
    }
  }

  // Apply the role permissions after local demo roles have been created.
  const permissionsByRole = {
    super_admin: ['users.read','users.manage','admissions.read','admissions.review','bookings.read','bookings.manage','services.read','services.manage','payments.read','payments.create','portfolios.verify','audit.read'],
    Principal: ['users.read','users.manage','admissions.read','admissions.review','bookings.read','bookings.manage','services.read','services.manage','payments.read','payments.create','portfolios.verify','audit.read'],
    Registrar: ['users.read','admissions.read','admissions.review','payments.read'],
    Staff: ['bookings.read','bookings.manage','services.read','services.manage'],
    Instructor: ['bookings.read','bookings.manage','services.read','services.manage'],
    Teacher: ['bookings.read','bookings.manage','services.read','services.manage'],
  };
  const addRolePermission = db.prepare(`INSERT OR IGNORE INTO role_permissions (role_id, permission_id) SELECT ?, id FROM permissions WHERE code = ?`);
  for (const [roleCode, permissionCodes] of Object.entries(permissionsByRole)) {
    const roleRow = db.prepare('SELECT id FROM roles WHERE code = ?').get(roleCode);
    if (roleRow) for (const permissionCode of permissionCodes) addRolePermission.run(roleRow.id, permissionCode);
  }

  // Intentionally do not seed fake programmes, grades, admissions, jobs, service
  // requests, portfolios, bookings, news or financial transactions. Those records
  // must be created from verified TTI information or real user actions.
  console.log('TTI identity accounts seeded. Operational records are empty until configured.');
  console.log('Demo accounts are for local development only; change or remove them before deployment.');

}
