import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.join(__dirname, 'cms.db');

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'subscriber',
      avatar TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content TEXT NOT NULL,
      excerpt TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      author_id INTEGER NOT NULL,
      category_id INTEGER,
      featured_image TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      published_at TEXT,
      FOREIGN KEY (author_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      author_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (author_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admissions_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      course TEXT NOT NULL,
      email TEXT NOT NULL,
      date TEXT DEFAULT (date('now')),
      status TEXT NOT NULL DEFAULT 'Pending Review',
      document TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      service TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      amount INTEGER NOT NULL,
      team_assigned TEXT NOT NULL DEFAULT 'Pending Selection',
      FOREIGN KEY (customer_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      name TEXT NOT NULL,
      trade TEXT NOT NULL,
      avatar TEXT,
      bio TEXT,
      skills TEXT,
      certifications TEXT,
      email TEXT,
      phone TEXT,
      github TEXT,
      linkedin TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      portfolio_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      salary TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      requirements TEXT,
      posted_date TEXT DEFAULT (date('now'))
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      student_name TEXT NOT NULL,
      resume_url TEXT,
      status TEXT NOT NULL DEFAULT 'Applied',
      applied_date TEXT DEFAULT (date('now')),
      FOREIGN KEY (job_id) REFERENCES job_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS crm_leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      issue TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      priority TEXT NOT NULL DEFAULT 'Medium',
      date TEXT DEFAULT (date('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      date TEXT DEFAULT (date('now')),
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Success',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS report_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      semester TEXT NOT NULL,
      attendance TEXT NOT NULL,
      practical_grade TEXT NOT NULL,
      theory_grade TEXT NOT NULL,
      gpa TEXT NOT NULL,
      comments TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_account_id INTEGER,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id TEXT,
      old_values TEXT,
      new_values TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (actor_account_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER,
      event_type TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      metadata TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER,
      original_name TEXT NOT NULL,
      storage_name TEXT UNIQUE NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'private',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_account_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_security_events_account ON security_events(account_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_files_owner ON files(owner_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_bookings_customer_date ON bookings(customer_id, date);
    CREATE INDEX IF NOT EXISTS idx_admissions_email ON admissions_applications(email);
    CREATE INDEX IF NOT EXISTS idx_job_applications_job ON job_applications(job_id);
    CREATE INDEX IF NOT EXISTS idx_report_cards_student ON report_cards(student_id, created_at);

    CREATE TABLE IF NOT EXISTS academic_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT UNIQUE NOT NULL,
      category TEXT,
      duration_years INTEGER NOT NULL,
      credential TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS academic_periods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS academic_courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 0,
      level INTEGER,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(program_id, code),
      FOREIGN KEY (program_id) REFERENCES academic_programs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_profile_id INTEGER NOT NULL,
      program_id INTEGER NOT NULL,
      academic_period_id INTEGER NOT NULL,
      student_number TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      admitted_at TEXT,
      completed_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_profile_id, academic_period_id),
      UNIQUE(student_number),
      FOREIGN KEY (student_profile_id) REFERENCES student_profiles(id),
      FOREIGN KEY (program_id) REFERENCES academic_programs(id),
      FOREIGN KEY (academic_period_id) REFERENCES academic_periods(id)
    );

    CREATE TABLE IF NOT EXISTS course_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_enrollment_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'enrolled',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_enrollment_id, course_id),
      FOREIGN KEY (student_enrollment_id) REFERENCES student_enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES academic_courses(id)
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      academic_period_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      assessment_type TEXT NOT NULL,
      max_score REAL NOT NULL DEFAULT 100,
      weight REAL NOT NULL DEFAULT 100,
      published_at TEXT,
      created_by INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(course_id, academic_period_id, name),
      FOREIGN KEY (course_id) REFERENCES academic_courses(id),
      FOREIGN KEY (academic_period_id) REFERENCES academic_periods(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS assessment_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL,
      course_enrollment_id INTEGER NOT NULL,
      score REAL NOT NULL,
      grade TEXT,
      comment TEXT,
      entered_by INTEGER NOT NULL,
      entered_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(assessment_id, course_enrollment_id),
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (course_enrollment_id) REFERENCES course_enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (entered_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS student_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_profile_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      reason TEXT,
      changed_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_program_courses ON academic_courses(program_id);
    CREATE INDEX IF NOT EXISTS idx_student_enrollments_student ON student_enrollments(student_profile_id);
    CREATE INDEX IF NOT EXISTS idx_course_enrollments_enrollment ON course_enrollments(student_enrollment_id);
    CREATE INDEX IF NOT EXISTS idx_assessments_course_period ON assessments(course_id, academic_period_id);
    CREATE INDEX IF NOT EXISTS idx_assessment_results_course_enrollment ON assessment_results(course_enrollment_id);

    CREATE TABLE IF NOT EXISTS academic_curriculum_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      sequence_no INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'active',
      created_by_account_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(course_id, sequence_no),
      FOREIGN KEY (course_id) REFERENCES academic_courses(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by_account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS course_teaching_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      academic_period_id INTEGER NOT NULL,
      instructor_account_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_by_account_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(course_id, academic_period_id, instructor_account_id),
      FOREIGN KEY (course_id) REFERENCES academic_courses(id) ON DELETE CASCADE,
      FOREIGN KEY (academic_period_id) REFERENCES academic_periods(id) ON DELETE CASCADE,
      FOREIGN KEY (instructor_account_id) REFERENCES accounts(id),
      FOREIGN KEY (created_by_account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS academic_grading_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      rules_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_by_account_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(program_id, name),
      FOREIGN KEY (program_id) REFERENCES academic_programs(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by_account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS gradebook_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teaching_assignment_id INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'DRAFT',
      submitted_by_account_id INTEGER,
      submitted_at TEXT,
      reviewed_by_account_id INTEGER,
      reviewed_at TEXT,
      review_note TEXT,
      published_by_account_id INTEGER,
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (teaching_assignment_id) REFERENCES course_teaching_assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (submitted_by_account_id) REFERENCES accounts(id),
      FOREIGN KEY (reviewed_by_account_id) REFERENCES accounts(id),
      FOREIGN KEY (published_by_account_id) REFERENCES accounts(id)
    );

    CREATE INDEX IF NOT EXISTS idx_curriculum_course ON academic_curriculum_items(course_id, sequence_no);
    CREATE INDEX IF NOT EXISTS idx_teaching_instructor ON course_teaching_assignments(instructor_account_id, academic_period_id);
    CREATE INDEX IF NOT EXISTS idx_teaching_course_period ON course_teaching_assignments(course_id, academic_period_id);
    CREATE INDEX IF NOT EXISTS idx_grading_rules_program ON academic_grading_rules(program_id, status);
  `);

  try {
    db.exec('ALTER TABLE users ADD COLUMN is_deleted INTEGER DEFAULT 0');
  } catch {
    // Column already exists
  }

  // Academic admissions extensions. Existing admissions rows remain compatible.
  for (const statement of [
    'ALTER TABLE admissions_applications ADD COLUMN applicant_person_id INTEGER',
    'ALTER TABLE admissions_applications ADD COLUMN program_id INTEGER',
    'ALTER TABLE admissions_applications ADD COLUMN reviewed_by INTEGER',
    'ALTER TABLE admissions_applications ADD COLUMN reviewed_at TEXT',
    'ALTER TABLE admissions_applications ADD COLUMN decision_note TEXT'
  ]) {
    try { db.exec(statement); } catch { /* column already exists */ }
  }

  // Identity/access foundation. The legacy users table remains in place during
  // migration because existing business tables still reference users(id).
  db.exec(`
    CREATE TABLE IF NOT EXISTS people (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      middle_name TEXT,
      last_name TEXT,
      display_name TEXT,
      phone TEXT,
      avatar TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY,
      person_id INTEGER NOT NULL UNIQUE,
      email TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      email_verified_at TEXT,
      last_login_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (person_id) REFERENCES people(id)
    );

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS account_roles (
      account_id INTEGER NOT NULL,
      role_id INTEGER NOT NULL,
      assigned_by INTEGER,
      assigned_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (account_id, role_id),
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_by) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id INTEGER NOT NULL,
      permission_id INTEGER NOT NULL,
      PRIMARY KEY (role_id, permission_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS account_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      token_id TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER UNIQUE NOT NULL,
      student_number TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      admission_date TEXT,
      expected_completion_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER UNIQUE NOT NULL,
      employee_number TEXT UNIQUE,
      job_title TEXT,
      department TEXT,
      employment_status TEXT NOT NULL DEFAULT 'active',
      joined_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'other',
      registration_number TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      website TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS organization_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL,
      person_id INTEGER NOT NULL,
      title TEXT,
      is_primary_contact INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE (organization_id, person_id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS person_relationships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER NOT NULL,
      related_person_id INTEGER NOT NULL,
      relationship_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE (person_id, related_person_id, relationship_type),
      FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE,
      FOREIGN KEY (related_person_id) REFERENCES people(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_accounts_person ON accounts(person_id);
    CREATE INDEX IF NOT EXISTS idx_account_roles_role ON account_roles(role_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_account ON account_sessions(account_id, revoked_at, expires_at);
    CREATE INDEX IF NOT EXISTS idx_student_profiles_person ON student_profiles(person_id);
    CREATE INDEX IF NOT EXISTS idx_staff_profiles_person ON staff_profiles(person_id);
    CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
    CREATE INDEX IF NOT EXISTS idx_org_members_person ON organization_members(person_id);
  `);

  // Account approval lifecycle and soft-delete retention metadata.
  try { db.exec("ALTER TABLE users ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN requested_role TEXT"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN approved_at TEXT"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN approved_by INTEGER"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN deleted_at TEXT"); } catch {}
  db.prepare("UPDATE users SET approval_status = 'approved' WHERE approval_status IS NULL OR approval_status = ''").run();
  db.prepare("UPDATE users SET deleted_at = COALESCE(deleted_at, created_at) WHERE is_deleted = 1").run();

  // Employer ownership for private job management. Legacy posts remain unowned
  // until an administrator deliberately assigns them.
  try { db.exec('ALTER TABLE job_posts ADD COLUMN owner_account_id INTEGER'); } catch {}
  db.exec('CREATE INDEX IF NOT EXISTS idx_job_posts_owner_date ON job_posts(owner_account_id, posted_date DESC)');

  // Preserve legacy IDs so existing foreign keys continue to work while the new
  // identity model becomes the canonical source for authentication/authorization.
  const identityCount = db.prepare('SELECT COUNT(*) AS count FROM accounts').get().count;
  if (identityCount === 0) {
    const legacyUsers = db.prepare('SELECT * FROM users ORDER BY id').all();
    const insertPerson = db.prepare(`INSERT INTO people (first_name, last_name, display_name, phone, avatar) VALUES (?, ?, ?, ?, ?)`);
    const insertAccount = db.prepare(`INSERT INTO accounts (id, person_id, email, status, created_at) VALUES (?, ?, ?, ?, ?)`);
    const insertRole = db.prepare(`INSERT OR IGNORE INTO roles (code, name, description) VALUES (?, ?, ?)`);
    const insertAccountRole = db.prepare(`INSERT OR IGNORE INTO account_roles (account_id, role_id) SELECT ?, id FROM roles WHERE code = ?`);
    for (const user of legacyUsers) {
      const parts = String(user.name || '').trim().split(/\s+/);
      const first = parts.shift() || 'User';
      const last = parts.join(' ') || null;
      const person = insertPerson.run(first, last, user.name, null, user.avatar || null);
      insertAccount.run(user.id, person.lastInsertRowid, user.email, user.is_deleted ? 'deactivated' : (user.is_active ? 'active' : 'suspended'), user.created_at || new Date().toISOString());
      insertRole.run(user.role, user.role, `Migrated from legacy users.role: ${user.role}`);
      insertAccountRole.run(user.id, user.role);
      if (['Student', 'Graduate', 'PastStudent'].includes(user.role)) {
        db.prepare(`INSERT OR IGNORE INTO student_profiles (person_id, status) VALUES (?, ?)`).run(person.lastInsertRowid, user.role === 'Student' ? 'active' : 'graduate');
      }
      if (['Principal','Registrar','Staff','Instructor','Teacher'].includes(user.role)) {
        db.prepare(`INSERT OR IGNORE INTO staff_profiles (person_id, job_title, employment_status) VALUES (?, ?, 'active')`).run(person.lastInsertRowid, user.role);
      }
    }
  }

  // Backfill the canonical identity layer for every legacy user, not only when
  // the accounts table is completely empty. This makes upgrades safe: a prior
  // database may already contain users while accounts/account_roles are missing
  // or only partially populated. Without this, signToken() can fail because the
  // session references a non-existent account, or a valid employer can be seen as
  // a subscriber and receive 403 responses.
  const legacyUsersForIdentity = db.prepare('SELECT * FROM users ORDER BY id').all();
  const insertIdentityRole = db.prepare(`
    INSERT OR IGNORE INTO roles (code, name, description) VALUES (?, ?, ?)
  `);
  const insertIdentityPerson = db.prepare(`
    INSERT INTO people (first_name, last_name, display_name, phone, avatar)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertIdentityAccount = db.prepare(`
    INSERT OR IGNORE INTO accounts (id, person_id, email, status, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertIdentityAccountRole = db.prepare(`
    INSERT OR IGNORE INTO account_roles (account_id, role_id)
    SELECT ?, id FROM roles WHERE code = ?
  `);

  for (const user of legacyUsersForIdentity) {
    const role = String(user.role || 'subscriber');
    insertIdentityRole.run(role, role, `Canonical role for ${role}`);

    const existingAccount = db.prepare('SELECT id, person_id FROM accounts WHERE id = ?').get(user.id);
    let personId = existingAccount?.person_id;

    if (!personId) {
      const parts = String(user.name || '').trim().split(/\s+/);
      const first = parts.shift() || 'User';
      const last = parts.join(' ') || null;
      const person = insertIdentityPerson.run(first, last, user.name, null, user.avatar || null);
      personId = Number(person.lastInsertRowid);
      insertIdentityAccount.run(
        user.id,
        personId,
        user.email,
        user.is_deleted ? 'deactivated' : (user.approval_status === 'pending' ? 'pending' : (user.is_active ? 'active' : 'suspended')),
        user.created_at || new Date().toISOString()
      );
    }

    insertIdentityAccountRole.run(user.id, role);

    const accountStatus = user.is_deleted
      ? 'deactivated'
      : (user.approval_status === 'pending' ? 'pending' : (user.is_active ? 'active' : 'suspended'));
    db.prepare(`UPDATE accounts SET email = ?, status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(user.email, accountStatus, user.id);

    if (['Student', 'Graduate', 'PastStudent'].includes(role)) {
      db.prepare(`
        INSERT OR IGNORE INTO student_profiles (person_id, status) VALUES (?, ?)
      `).run(personId, role === 'Student' ? 'active' : 'graduate');
    }
    if (['Principal', 'Registrar', 'Staff', 'Instructor', 'Teacher'].includes(role)) {
      db.prepare(`
        INSERT OR IGNORE INTO staff_profiles (person_id, job_title, employment_status) VALUES (?, ?, 'active')
      `).run(personId, role);
    }
  }

  const permissionSeeds = [
    ['users.read', 'View user/account records'],
    ['users.manage', 'Manage user/account records'],
    ['admissions.read', 'View admissions applications'],
    ['admissions.review', 'Review admissions applications'],
    ['bookings.read', 'View legacy service bookings'],
    ['bookings.manage', 'Manage legacy service bookings'],
    ['services.read', 'View commercial service requests and contracts'],
    ['services.manage', 'Manage quotes, contracts, assignments and service delivery'],
    ['payments.read', 'View payment records'],
    ['payments.create', 'Create a payment intent'],
    ['portfolios.verify', 'Verify graduate portfolio evidence'],
    ['audit.read', 'View audit and security records'],
  ];
  const insertPermission = db.prepare('INSERT OR IGNORE INTO permissions (code, description) VALUES (?, ?)');
  for (const permission of permissionSeeds) insertPermission.run(...permission);

  db.prepare("INSERT OR IGNORE INTO roles (code, name, description) VALUES ('Customer', 'Customer / Service User', 'External service customer account')").run();
  const permissionMap = Object.fromEntries(db.prepare('SELECT id, code FROM permissions').all().map((p) => [p.code, p.id]));
  const roleRows = db.prepare('SELECT id, code FROM roles').all();
  const rolePermissionMap = {
    super_admin: permissionSeeds.map(([code]) => code),
    Principal: permissionSeeds.map(([code]) => code),
    Registrar: ['users.read','admissions.read','admissions.review','payments.read'],
    Staff: ['bookings.read','bookings.manage','services.read','services.manage'],
    Instructor: ['bookings.read','bookings.manage','services.read','services.manage'],
    Teacher: ['bookings.read','bookings.manage','services.read','services.manage'],
    Employer: [], Customer: [], Student: [], Graduate: [], PastStudent: [], Parent: [], subscriber: [], editor: [], author: [], moderator: []
  };
  const insertRolePermission = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
  for (const role of roleRows) {
    for (const code of (rolePermissionMap[role.code] || [])) {
      if (permissionMap[code]) insertRolePermission.run(role.id, permissionMap[code]);
    }
  }

  // Commercial services foundation: request -> quote -> contract -> delivery.
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      department TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_account_id INTEGER NOT NULL,
      service_id INTEGER NOT NULL,
      requested_date TEXT,
      location TEXT,
      description TEXT NOT NULL,
      attachment_file_id INTEGER,
      status TEXT NOT NULL DEFAULT 'submitted',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_account_id) REFERENCES accounts(id),
      FOREIGN KEY (service_id) REFERENCES service_catalog(id),
      FOREIGN KEY (attachment_file_id) REFERENCES files(id)
    );

    CREATE TABLE IF NOT EXISTS service_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'GHS',
      validity_until TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      created_by INTEGER NOT NULL,
      approved_at TEXT,
      rejected_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS service_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL UNIQUE,
      quote_id INTEGER NOT NULL UNIQUE,
      customer_account_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'GHS',
      scheduled_date TEXT,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      assigned_team TEXT,
      started_at TEXT,
      completed_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (request_id) REFERENCES service_requests(id),
      FOREIGN KEY (quote_id) REFERENCES service_quotes(id),
      FOREIGN KEY (customer_account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS service_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER NOT NULL,
      instructor_account_id INTEGER,
      team_name TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'assigned',
      assigned_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (contract_id) REFERENCES service_contracts(id) ON DELETE CASCADE,
      FOREIGN KEY (instructor_account_id) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS service_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      progress_percent INTEGER,
      note TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (contract_id) REFERENCES service_contracts(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS service_inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER NOT NULL UNIQUE,
      outcome TEXT NOT NULL,
      notes TEXT,
      inspected_by INTEGER NOT NULL,
      inspected_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (contract_id) REFERENCES service_contracts(id) ON DELETE CASCADE,
      FOREIGN KEY (inspected_by) REFERENCES accounts(id)
    );

    CREATE INDEX IF NOT EXISTS idx_service_requests_customer ON service_requests(customer_account_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_service_quotes_request ON service_quotes(request_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_service_contracts_customer ON service_contracts(customer_account_id, status);
    CREATE INDEX IF NOT EXISTS idx_service_assignments_contract ON service_assignments(contract_id);
    CREATE INDEX IF NOT EXISTS idx_service_updates_contract ON service_updates(contract_id, created_at);

    CREATE TABLE IF NOT EXISTS service_assignment_students (
      assignment_id INTEGER NOT NULL,
      student_profile_id INTEGER NOT NULL,
      assigned_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (assignment_id, student_profile_id),
      FOREIGN KEY (assignment_id) REFERENCES service_assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_service_assignment_students_student ON service_assignment_students(student_profile_id, assigned_at);
  `);

  // Allow repeated inspections so a failed quality check can be corrected and re-inspected.
  const inspectionIndexes = db.prepare("PRAGMA index_list('service_inspections')").all();
  const hasContractUnique = inspectionIndexes.some((idx) => {
    const info = db.prepare(`PRAGMA index_info('${idx.name.replace(/'/g, "''")}')`).all();
    return idx.unique === 1 && info.length === 1 && info[0].name === 'contract_id';
  });
  if (hasContractUnique) {
    db.exec(`
      ALTER TABLE service_inspections RENAME TO service_inspections_legacy;
      CREATE TABLE service_inspections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        contract_id INTEGER NOT NULL,
        outcome TEXT NOT NULL,
        notes TEXT,
        inspected_by INTEGER NOT NULL,
        inspected_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (contract_id) REFERENCES service_contracts(id) ON DELETE CASCADE,
        FOREIGN KEY (inspected_by) REFERENCES accounts(id)
      );
      INSERT INTO service_inspections (id, contract_id, outcome, notes, inspected_by, inspected_at)
      SELECT id, contract_id, outcome, notes, inspected_by, inspected_at FROM service_inspections_legacy;
      DROP TABLE service_inspections_legacy;
      CREATE INDEX IF NOT EXISTS idx_service_inspections_contract ON service_inspections(contract_id, inspected_at);
    `);
  }

  // Service catalogue entries are intentionally not seeded. TTI must confirm
  // which practical services are offered before they become publicly requestable.

  // Link legacy admission rows to canonical people where possible.
  try {
    db.exec('ALTER TABLE admissions_applications ADD COLUMN applicant_person_id INTEGER');
  } catch {}
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_admissions_applicant_person ON admissions_applications(applicant_person_id)');
  } catch {}
  db.prepare(`
    UPDATE admissions_applications
    SET applicant_person_id = (
      SELECT a.person_id FROM accounts a WHERE lower(a.email) = lower(admissions_applications.email)
    )
    WHERE applicant_person_id IS NULL
  `).run();

  try {
    db.exec('ALTER TABLE transactions ADD COLUMN provider TEXT');
  } catch {}
  try {
    db.exec('ALTER TABLE transactions ADD COLUMN provider_reference TEXT');
  } catch {}
  try {
    db.exec('ALTER TABLE transactions ADD COLUMN paid_at TEXT');
  } catch {}
  try {
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_provider_ref ON transactions(provider, provider_reference) WHERE provider_reference IS NOT NULL');
  } catch {}

  // Do not seed unverified programmes or an assumed academic year. Academic
  // administrators must configure these from TTI-approved institutional records.

  db.prepare(`
    UPDATE admissions_applications
    SET program_id = (SELECT id FROM academic_programs WHERE lower(name) = lower(admissions_applications.course))
    WHERE program_id IS NULL
  `).run();

  // Career / verified talent foundation. Legacy portfolio columns remain for compatibility;
  // these structured tables become the source of truth for new career functionality.
  db.exec(`
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      category TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS portfolio_skills (
      portfolio_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      proficiency TEXT,
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      verified_by INTEGER,
      verified_at TEXT,
      verification_note TEXT,
      PRIMARY KEY (portfolio_id, skill_id),
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id),
      FOREIGN KEY (verified_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      issuing_body TEXT,
      category TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(name, issuing_body)
    );

    CREATE TABLE IF NOT EXISTS portfolio_certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      portfolio_id INTEGER NOT NULL,
      certification_id INTEGER NOT NULL,
      credential_reference TEXT,
      issued_date TEXT,
      expiry_date TEXT,
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      verified_by INTEGER,
      verified_at TEXT,
      verification_note TEXT,
      UNIQUE(portfolio_id, certification_id, credential_reference),
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (certification_id) REFERENCES certifications(id),
      FOREIGN KEY (verified_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS portfolio_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      portfolio_id INTEGER UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'unverified',
      verified_by INTEGER,
      verified_at TEXT,
      note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (verified_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS project_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'unverified',
      verified_by INTEGER,
      verified_at TEXT,
      note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES portfolio_projects(id) ON DELETE CASCADE,
      FOREIGN KEY (verified_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS employment_outcomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_profile_id INTEGER NOT NULL,
      organization_id INTEGER,
      employment_type TEXT,
      job_title TEXT,
      start_date TEXT,
      end_date TEXT,
      status TEXT NOT NULL DEFAULT 'reported',
      verified_by INTEGER,
      verified_at TEXT,
      note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_profile_id) REFERENCES student_profiles(id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (verified_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_portfolio_skills_skill ON portfolio_skills(skill_id, verification_status);
    CREATE INDEX IF NOT EXISTS idx_portfolio_certs_cert ON portfolio_certifications(certification_id, verification_status);
    CREATE INDEX IF NOT EXISTS idx_employment_outcomes_student ON employment_outcomes(student_profile_id, status);
  `);

  // Skills and certifications should be added from verified institutional records
  // or from student profiles, not from an assumed fixed list.

  runPitchReadinessMigrations();
}

// ---------------------------------------------------------------------------
// v8 migrations: every assignable role must exist in `roles` (otherwise a role
// change silently leaves the account with no role), blog access is a flag rather
// than a role, job postings can be closed, and job applications are unique.
// ---------------------------------------------------------------------------
export const ALL_ROLE_CODES = [
  ['super_admin', 'Super Admin'], ['editor', 'Editor'], ['author', 'Author'], ['moderator', 'Moderator'],
  ['subscriber', 'Subscriber'], ['Customer', 'Customer / Service User'], ['Principal', 'Principal / Studies Director'],
  ['Registrar', 'Registrar'], ['Staff', 'Administrative Staff'], ['Instructor', 'Workshop Instructor / Teacher'],
  ['Teacher', 'Teacher'], ['Student', 'Student'], ['Graduate', 'TTI Graduate'], ['PastStudent', 'Past Student / Graduate'],
  ['Parent', 'Parent / Guardian'], ['Employer', 'Recruiter / Employer'],
];

function runPitchReadinessMigrations() {
  const insertRole = db.prepare('INSERT OR IGNORE INTO roles (code, name, description) VALUES (?, ?, ?)');
  for (const [code, label] of ALL_ROLE_CODES) insertRole.run(code, label, `Institutional role: ${label}`);

  // Repair accounts that were left with no role by the old role-change bug.
  db.exec(`
    INSERT OR IGNORE INTO account_roles (account_id, role_id)
    SELECT u.id, r.id FROM users u
    JOIN accounts a ON a.id = u.id
    JOIN roles r ON r.code = u.role
    WHERE NOT EXISTS (SELECT 1 FROM account_roles ar WHERE ar.account_id = u.id)
  `);

  const safeAlter = (sql) => { try { db.exec(sql); } catch { /* column already exists */ } };
  safeAlter('ALTER TABLE users ADD COLUMN can_blog INTEGER NOT NULL DEFAULT 0');
  safeAlter("ALTER TABLE job_posts ADD COLUMN status TEXT NOT NULL DEFAULT 'open'");
  safeAlter('ALTER TABLE job_posts ADD COLUMN closed_at TEXT');
  safeAlter('ALTER TABLE job_posts ADD COLUMN closing_date TEXT');
  safeAlter('ALTER TABLE assessment_results ADD COLUMN absent INTEGER NOT NULL DEFAULT 0');
  safeAlter('ALTER TABLE job_applications ADD COLUMN note TEXT');
  safeAlter('ALTER TABLE job_applications ADD COLUMN updated_at TEXT');

  // Remove duplicate applications (keep the earliest) before enforcing uniqueness.
  db.exec(`
    DELETE FROM job_applications WHERE id NOT IN (
      SELECT MIN(id) FROM job_applications GROUP BY job_id, student_id
    )
  `);
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_job_applications_unique ON job_applications(job_id, student_id)');

  db.exec(`
    CREATE TABLE IF NOT EXISTS blog_access_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      decided_by INTEGER,
      decided_at TEXT,
      decision_note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES users(id),
      FOREIGN KEY (decided_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_blog_requests_status ON blog_access_requests(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON account_sessions(expires_at);
  `);

  // Housekeeping: expired sessions are useless and the table otherwise grows forever.
  db.prepare("DELETE FROM account_sessions WHERE expires_at < datetime('now', '-1 day')").run();
}

// node:sqlite has no transaction() helper, so provide the same shape: db.transaction(fn)() runs fn atomically.
db.transaction = (fn) => (...args) => {
  db.exec('BEGIN');
  try { const out = fn(...args); db.exec('COMMIT'); return out; } catch (e) { try { db.exec('ROLLBACK'); } catch {} throw e; }
};

export default db;
