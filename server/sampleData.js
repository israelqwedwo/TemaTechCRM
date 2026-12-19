// Demonstration content for pitches. Everything created here is recorded in `sample_registry`
// so it can be removed in one click without touching real records.
import bcrypt from 'bcryptjs';
import db from './db.js';
import { nextStudentNumber, syncCourseEnrollments } from './academicHelpers.js';
import { classRoster } from './campus.js';

db.exec(`CREATE TABLE IF NOT EXISTS sample_registry (id INTEGER PRIMARY KEY AUTOINCREMENT, tbl TEXT NOT NULL, row_id INTEGER NOT NULL)`);

const reg = (tbl, id) => { db.prepare('INSERT INTO sample_registry (tbl, row_id) VALUES (?, ?)').run(tbl, Number(id)); return Number(id); };
const ins = (tbl, sql, ...args) => reg(tbl, db.prepare(sql).run(...args).lastInsertRowid);
const setSetting = { run: (...a) => db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(...a) }; // prepared lazily: tables may not exist when this file is first imported

export function sampleStatus() {
  const rows = db.prepare('SELECT tbl, COUNT(*) AS n FROM sample_registry GROUP BY tbl').all();
  const counts = Object.fromEntries(rows.map((r) => [r.tbl, r.n]));
  const on = db.prepare("SELECT value FROM site_settings WHERE key = 'sample_mode'").get()?.value === '1';
  return { loaded: rows.length > 0, banner: on, counts: {
    programmes: counts.academic_programs || 0, courses: counts.academic_courses || 0, articles: counts.posts || 0,
    jobs: counts.job_posts || 0, portfolios: counts.portfolios || 0, projects: counts.portfolio_projects || 0, people: counts.users || 0,
  } };
}

const SAMPLE_SETTINGS = {
  hero_title: 'Skills that build Ghana.',
  hero_subtitle: 'Tema Technical Institute trains the electricians, welders, mechanics, designers and technicians that industry depends on — and this portal connects every student, teacher, parent and employer in one place.',
  about_history: 'Tema Technical Institute was established in 1964 with the support of the Japanese government, under the vision of Dr. Kwame Nkrumah. It opened with 22 students to meet the demand for skilled technical workers in Ghana’s growing manufacturing industry, and has grown into one of the country’s best-known technical and vocational institutions.',
  mission: 'To provide responsive technical, vocational and entrepreneurial education using Competency-Based Training, with emphasis on gender equality and support for vulnerable groups.',
  vision: 'To be a premium TVET skills institute.',
  core_values: 'Excellence, Diversity, Diligence, Innovation, Teamwork, Sustainability',
  stat_students: '3,735', stat_staff: '161', stat_founded: '1964', stat_departments: '18',
  awards: 'Renewable Energy Challenge\nTema Executives Lions Club — Plastic Waste Recycling award\nCTVET — Best Final Examination Score',
  contact_address: 'High Industrial Area, Community 7, Tema, Ghana',
  contact_phone: '+233 30 000 0000',
  contact_email: 'info@tti.edu.gh',
  opening_hours: 'Monday – Friday, 7:30am – 4:30pm',
  principal_message: 'Welcome to Tema Technical Institute. Our graduates leave with real skills, real portfolios and real job opportunities. This portal is how we keep that promise — from admission to graduation and beyond.',
  footer_note: 'Competency-based technical and vocational training since 1964.',
};

const PROGRAMMES = [
  ['EIN', 'Electrical Installation', 'Engineering & Construction', 2, 'National Certificate II', 'electrical', [
    ['EIN101', 'Electrical Theory & Safety', 3, 1], ['EIN102', 'Domestic Wiring Practice', 4, 1], ['EIN103', 'Technical Drawing', 2, 1], ['EIN104', 'Motors & Control Circuits', 4, 2]]],
  ['WLD', 'Welding & Fabrication', 'Engineering & Construction', 2, 'National Certificate II', 'welding', [
    ['WLD101', 'Welding Safety & Equipment', 2, 1], ['WLD102', 'Arc Welding Practice', 4, 1], ['WLD103', 'Metal Fabrication', 4, 2], ['WLD104', 'Blueprint Reading', 2, 2]]],
  ['MVM', 'Motor Vehicle Mechanics', 'Automotive', 2, 'National Certificate II', 'motor', [
    ['MVM101', 'Engine Fundamentals', 4, 1], ['MVM102', 'Vehicle Electrical Systems', 3, 1], ['MVM103', 'Brakes & Suspension', 3, 2], ['MVM104', 'Diagnostics & Servicing', 4, 2]]],
  ['PLB', 'Plumbing & Pipe Fitting', 'Engineering & Construction', 2, 'National Certificate I', 'plumbing', [
    ['PLB101', 'Pipes, Tools & Materials', 2, 1], ['PLB102', 'Water Supply Systems', 4, 1], ['PLB103', 'Drainage & Sanitation', 4, 2]]],
  ['FDT', 'Fashion Design & Tailoring', 'Creative Arts', 2, 'National Certificate II', 'fashion', [
    ['FDT101', 'Pattern Drafting', 3, 1], ['FDT102', 'Garment Construction', 4, 1], ['FDT103', 'Fashion Illustration', 2, 2], ['FDT104', 'Business of Fashion', 2, 2]]],
  ['PHM', 'Photography & Media', 'Creative Arts', 2, 'National Certificate I', 'photo', [
    ['PHM101', 'Camera & Lighting Basics', 3, 1], ['PHM102', 'Digital Editing', 3, 1], ['PHM103', 'Studio & Event Practice', 4, 2]]],
  ['CJN', 'Carpentry & Joinery', 'Engineering & Construction', 2, 'National Certificate I', 'carpentry', [
    ['CJN101', 'Wood Technology', 2, 1], ['CJN102', 'Joinery Practice', 4, 1], ['CJN103', 'Furniture Making', 4, 2]]],
  ['ELT', 'Electronics & ICT', 'Technology', 2, 'National Certificate II', 'electronics', [
    ['ELT101', 'Electronics Fundamentals', 3, 1], ['ELT102', 'Computer Hardware & Repair', 4, 1], ['ELT103', 'Networking Basics', 3, 2], ['ELT104', 'Programming Foundations', 3, 2]]],
];

const CATEGORIES = [['News', 'news', 'Announcements from the institute'], ['Student Life', 'student-life', 'Clubs, events and campus stories'], ['Industry', 'industry', 'Partnerships and employer news'], ['Achievements', 'achievements', 'Awards and results']];

// Static site pages the footer/UI link to. Content is portal-focused and generic
// (how this portal handles account data) rather than invented institutional legal facts.
const PAGES = [
  ['Privacy Policy', 'privacy', [
    'This demonstration portal is provided by Tema Technical Institute (TTI) to showcase how student, teacher, parent and employer information can be managed in one place.',
    'Accounts on the portal store the name, email address and role you provide at sign-up, together with records the institute creates for you — such as enrolment, class marks and published report cards. Sample content shown in this demonstration is clearly labelled and is not real personal data.',
    'Access is controlled by role: students and parents see only their own records, teachers see the classes assigned to them, and administrative staff see the areas required for their duties. Every sign-in and administrative change is written to an internal audit log.',
    'In a live deployment, TTI would handle requests to view, correct or remove personal data through the Registrar. This is demonstration material and does not constitute a binding privacy notice.',
  ].map((p) => `<p>${p}</p>`).join('')],
];

const ARTICLES = [
  ['Students recognised for plastic-waste recycling project', 'achievements', 'recycling', 'Our students’ plastic-waste recycling work has earned recognition in the community.', ['Turning waste into something useful has become a hands-on lesson at TTI. Students from several departments worked together to collect, sort and reuse plastic waste around the campus and the wider Tema area.', 'The project showed how technical skills — fabrication, electrical work and design — can solve everyday environmental problems. Teachers say it also built teamwork and entrepreneurship habits that students carry into their careers.']],
  ['Renewable Energy Challenge: students showcase solar builds', 'achievements', 'energy', 'Solar-powered builds from our electrical and electronics students took centre stage.', ['Teams of electrical and electronics students designed and assembled small solar-powered systems, from lighting kits to phone-charging stations.', 'Judges looked at safety, workmanship and how practical each design was for homes and small businesses.']],
  ['Strong showing in the final technical examinations', 'achievements', 'exams', 'TTI candidates continue to perform well in the national final examinations.', ['Teachers and students put in extra practical sessions ahead of the final examinations, and it showed in the results.', 'Management thanked the instructors and reminded students that consistent practice in the workshop is what builds both grades and confidence.']],
  ['Welcome to the new academic year', 'news', 'welcome', 'Orientation, timetables and what first-year students need to know.', ['A new academic year is here. First-year students will go through orientation covering workshop safety, school rules and how to use the TTI Portal.', 'Returning students should check their class lists and timetables in the portal. Parents can follow their child’s published report cards once linked by the registry.']],
  ['Industry open day: meet employers, show your work', 'industry', 'openday', 'Employers visit the campus to meet final-year students and graduates.', ['Our annual industry open day brings employers into the workshops to see students at work and discuss internships and jobs.', 'Graduates are encouraged to update their portfolios on the TTI Portal so employers can find their projects and skills in one place.']],
  ['Introducing the TTI Portal', 'news', 'portal', 'One place to apply, learn, get graded and get hired.', ['The TTI Portal brings admissions, class marks, report cards, student portfolios and job opportunities together.', 'Teachers record marks digitally, the registry approves and publishes them, and students and parents see results as soon as they are published.']],
];

const JOBS = [
  ['Trainee Electrician', 'BrightGrid Solar (sample)', 'Tema', 'GHS 1,800 – 2,400 / month', 'Full-Time', 'Assist senior electricians with solar and domestic installations. On-the-job training provided.', 'National Certificate in Electrical Installation; willingness to work on site.'],
  ['Junior Welder / Fabricator', 'Accra Fabricators (sample)', 'Accra', 'GHS 1,600 – 2,200 / month', 'Full-Time', 'Cut, weld and assemble steel structures to drawings in a busy fabrication workshop.', 'Welding certificate; ability to read basic drawings.'],
  ['Auto Mechanic Apprentice', 'Kente Motors (sample)', 'Tema', 'GHS 1,200 – 1,800 / month', 'Internship', 'Learn servicing, diagnostics and repairs on passenger vehicles under a master technician.', 'Motor Vehicle Mechanics certificate or final-year student.'],
  ['Tailor / Pattern Maker', 'Atlantic Threads (sample)', 'Tema', 'GHS 1,400 – 2,000 / month', 'Full-Time', 'Draft patterns and sew garments for retail and made-to-order clients.', 'Fashion design certificate; portfolio of finished garments.'],
  ['Studio Photographer', 'PixelWorks Studio (sample)', 'Accra', 'GHS 1,500 – 2,500 / month', 'Contract', 'Shoot events and portraits, then edit and deliver finished images.', 'Photography certificate; own portfolio.'],
  ['IT Support Technician', 'Harbour Works Ltd (sample)', 'Tema', 'GHS 2,000 – 2,800 / month', 'Full-Time', 'Maintain office computers, printers and networks; support staff with everyday IT issues.', 'Electronics & ICT certificate; basic networking knowledge.'],
];

const GRADS = [
  ['Kwame Asante', 'Electrical Installation', 'Certified domestic wirer who has completed over a dozen house installations during training.', ['Domestic wiring', 'Solar installation', 'Fault finding'], ['National Certificate II — Electrical Installation'], 'av-1', ['Solar phone-charging station', 'Three-bedroom house wiring plan']],
  ['Ama Serwaa', 'Fashion Design & Tailoring', 'Designer who blends kente with modern cuts. Takes orders from classmates and neighbours.', ['Pattern drafting', 'Garment construction', 'Kente styling'], ['National Certificate II — Fashion Design'], 'av-2', ['Kente graduation gown', 'Ready-to-wear office collection']],
  ['Yaw Boateng', 'Welding & Fabrication', 'Fabricator with a steady hand on arc welding, gates and metal furniture.', ['Arc welding', 'Metal fabrication', 'Blueprint reading'], ['National Certificate II — Welding & Fabrication'], 'av-3', ['Decorative security gate', 'Steel workshop bench']],
  ['Efua Mensah', 'Photography & Media', 'Event and portrait photographer with a growing client list around Tema.', ['Portraits', 'Event coverage', 'Photo editing'], ['National Certificate I — Photography'], 'av-4', ['Graduation day photo story', 'Market portraits series']],
  ['Kofi Darko', 'Motor Vehicle Mechanics', 'Mechanic focused on engine diagnostics and routine servicing.', ['Engine diagnostics', 'Brake systems', 'Servicing'], ['National Certificate II — Motor Vehicle Mechanics'], 'av-5', ['Engine rebuild log', 'Brake system overhaul']],
  ['Abena Owusu', 'Electronics & ICT', 'Repairs phones and computers and builds small IoT gadgets for fun.', ['Hardware repair', 'Networking', 'Arduino projects'], ['National Certificate II — Electronics & ICT'], 'av-6', ['Soil-moisture sensor', 'School computer lab network']],
  ['Nana Kyei', 'Carpentry & Joinery', 'Furniture maker who designs for small spaces: folding desks, shelves and beds.', ['Joinery', 'Furniture design', 'Finishing'], ['National Certificate I — Carpentry & Joinery'], 'av-7', ['Folding study desk', 'Hardwood bookshelf']],
  ['Esi Tetteh', 'Plumbing & Pipe Fitting', 'Plumber trained in water supply, drainage and rainwater harvesting.', ['Pipe fitting', 'Drainage', 'Water systems'], ['National Certificate I — Plumbing'], 'av-8', ['Rainwater harvesting set-up', 'Bathroom plumbing layout']],
];

const STUDENT_NAMES = ['Samuel Lartey', 'Grace Nyarko', 'Joseph Quaye', 'Mercy Addo', 'Daniel Ofori', 'Priscilla Amoah'];
const APPLICANTS = [['Ibrahim Mohammed', 'Pending Review'], ['Linda Boadu', 'Pending Review'], ['Emmanuel Tagoe', 'Interview Scheduled'], ['Rita Appiah', 'Pending Review']];

let seed = 7;
const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function makeUser(name, email, role, avatar) {
  const pw = bcrypt.hashSync(`sample-${Math.random()}-${Date.now()}`, 4); // nobody can sign in as a sample person
  const uid = ins('users', "INSERT INTO users (name, email, password_hash, role, avatar, is_active, approval_status) VALUES (?, ?, ?, ?, ?, 1, 'approved')", name, email, pw, role, avatar);
  const [first, ...rest] = name.split(' ');
  const pid = ins('people', 'INSERT INTO people (first_name, last_name, display_name, avatar) VALUES (?, ?, ?, ?)', first, rest.join(' ') || null, name, avatar);
  db.prepare("INSERT INTO accounts (id, person_id, email, status, email_verified_at) VALUES (?, ?, ?, 'active', datetime('now'))").run(uid, pid, email);
  reg('accounts', uid);
  const roleRow = db.prepare('SELECT id FROM roles WHERE code = ?').get(role);
  if (roleRow) db.prepare('INSERT OR IGNORE INTO account_roles (account_id, role_id) VALUES (?, ?)').run(uid, roleRow.id);
  return { uid, pid };
}

export function loadSampleData(actorId = 1) {
  if (db.prepare('SELECT 1 FROM sample_registry LIMIT 1').get()) throw new Error('Sample content is already loaded. Remove it first to reload.');
  const admin = db.prepare("SELECT id FROM users WHERE id = ?").get(actorId) || db.prepare("SELECT id FROM users ORDER BY id LIMIT 1").get();
  db.exec('BEGIN');
  try {
    // ---- website text (only fills gaps; never overwrites something the school already edited)
    for (const [k, v] of Object.entries(SAMPLE_SETTINGS)) {
      if (!db.prepare('SELECT 1 FROM site_settings WHERE key = ?').get(k)) { setSetting.run(k, v); reg('setting:' + k, 0); }
    }
    setSetting.run('hero_image', '/samples/hero.svg');
    setSetting.run('sample_mode', '1');

    // ---- categories + news
    const catId = {};
    for (const [name, s, d] of CATEGORIES) {
      const existing = db.prepare('SELECT id FROM categories WHERE slug = ?').get(s);
      catId[s] = existing ? existing.id : ins('categories', 'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)', name, s, d);
    }
    ARTICLES.forEach(([title, cat, img, excerpt, paras], i) => {
      const body = paras.map((p) => `<p>${p}</p>`).join('');
      ins('posts', `INSERT INTO posts (title, slug, content, excerpt, status, author_id, category_id, featured_image, created_at, updated_at, published_at)
        VALUES (?, ?, ?, ?, 'published', ?, ?, ?, datetime('now', ?), datetime('now', ?), datetime('now', ?))`,
      title, `${slug(title)}-sample`, body, excerpt, admin.id, catId[cat], `/samples/news-${img}.svg`, `-${i * 6 + 1} days`, `-${i * 6 + 1} days`, `-${i * 6 + 1} days`);
    });

    // ---- static pages the footer/UI link to (Privacy Policy etc.), so those links resolve
    for (const [title, slugName, html] of PAGES) {
      if (db.prepare('SELECT 1 FROM pages WHERE slug = ?').get(slugName)) continue;
      ins('pages', "INSERT INTO pages (title, slug, content, status, author_id) VALUES (?, ?, ?, 'published', ?)", title, slugName, html, admin.id);
    }

    // ---- programmes + courses
    const progIds = {}, courseIds = {};
    for (const [code, name, category, years, credential, img, courses] of PROGRAMMES) {
      const exists = db.prepare('SELECT id FROM academic_programs WHERE code = ? OR name = ?').get(code, name);
      if (exists) { progIds[code] = exists.id; continue; }
      progIds[code] = ins('academic_programs', "INSERT INTO academic_programs (code, name, category, duration_years, credential, status) VALUES (?, ?, ?, ?, ?, 'active')", code, name, category, years, credential);
      courseIds[code] = courses.map(([c, n, cr, lv]) => ins('academic_courses', "INSERT INTO academic_courses (program_id, code, name, credits, level, status) VALUES (?, ?, ?, ?, ?, 'active')", progIds[code], c, n, cr, lv));
    }

    // ---- graduates with portfolios and projects
    let projNo = 0;
    const gradUsers = [];
    GRADS.forEach(([name, trade, bio, skills, certs, av, projects], i) => {
      const { uid } = makeUser(name, `${slug(name)}@sample.tti.edu.gh`, 'Graduate', `/samples/${av}.svg`);
      gradUsers.push(uid);
      db.prepare("INSERT OR IGNORE INTO student_profiles (person_id, status) SELECT person_id, 'graduate' FROM accounts WHERE id = ?").run(uid);
      const pf = ins('portfolios', 'INSERT INTO portfolios (user_id, name, trade, avatar, bio, skills, certifications, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        uid, name, trade, `/samples/${av}.svg`, bio, skills.join(', '), certs.join(', '), `${slug(name)}@sample.tti.edu.gh`, `+233 20 000 00${10 + i}`);
      projects.forEach((title) => {
        projNo += 1;
        ins('portfolio_projects', 'INSERT INTO portfolio_projects (portfolio_id, title, description, image) VALUES (?, ?, ?, ?)', pf, title,
          `${title} — completed as part of the ${trade} programme, from planning and materials to the finished piece.`, `/samples/project-${projNo}.svg`);
      });
    });

    // ---- jobs (owned by the demo recruiter when present)
    const recruiter = db.prepare("SELECT id FROM users WHERE email = 'recruiter@tti.edu.gh'").get();
    const jobIds = JOBS.map(([title, company, location, salary, type, description, requirements], i) =>
      ins('job_posts', "INSERT INTO job_posts (title, company, location, salary, type, description, requirements, posted_date, owner_account_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, date('now', ?), ?, 'open')",
        title, company, location, salary, type, description, requirements, `-${i * 3} days`, recruiter?.id || null));
    [[0, 0, 'Shortlisted'], [0, 4, 'Applied'], [1, 2, 'Applied'], [2, 4, 'Applied'], [3, 1, 'Interview'], [5, 5, 'Applied']].forEach(([j, g, st]) => {
      const gradName = GRADS[g][0];
      try { ins('job_applications', "INSERT INTO job_applications (job_id, student_id, student_name, resume_url, status) VALUES (?, ?, ?, ?, ?)", jobIds[j], gradUsers[g], gradName, `${slug(gradName)}-cv.pdf`, st); } catch { /* column set differs */ }
    });

    // ---- a live academic term so every dashboard has something to show
    const period = db.prepare("SELECT id FROM academic_periods WHERE status = 'active' LIMIT 1").get()
      || { id: ins('academic_periods', "INSERT INTO academic_periods (name, start_date, end_date, status) VALUES ('Semester 1 · 2026/27', '2026-09-07', '2026-12-18', 'active')") };
    const programId = progIds.EIN;
    const cIds = db.prepare('SELECT id FROM academic_courses WHERE program_id = ? ORDER BY code').all(programId).map((r) => r.id);

    const bands = [{ grade: 'A', min: 80, max: 100 }, { grade: 'B', min: 70, max: 79.99 }, { grade: 'C', min: 60, max: 69.99 }, { grade: 'D', min: 50, max: 59.99 }, { grade: 'E', min: 40, max: 49.99 }, { grade: 'F', min: 0, max: 39.99 }];
    if (!db.prepare("SELECT 1 FROM academic_grading_rules WHERE program_id = ? AND status = 'active'").get(programId)) {
      ins('academic_grading_rules', "INSERT INTO academic_grading_rules (program_id, name, rules_json, status, created_by_account_id) VALUES (?, 'Sample grading scale', ?, 'active', ?)", programId, JSON.stringify({ bands }), admin.id);
    }

    // students: demo student + 6 sample students
    const people = [];
    const demo = db.prepare("SELECT a.person_id, u.id AS uid FROM users u JOIN accounts a ON a.id = u.id WHERE u.email = 'student@tti.edu.gh'").get();
    if (demo) people.push({ person: demo.person_id, uid: demo.uid, demo: true });
    STUDENT_NAMES.forEach((n, i) => { const { uid, pid } = makeUser(n, `${slug(n)}@sample.tti.edu.gh`, 'Student', `/samples/av-${(i % 10) + 1}.svg`); people.push({ person: pid, uid }); });
    for (const p of people) {
      let sp = db.prepare('SELECT id FROM student_profiles WHERE person_id = ?').get(p.person);
      if (!sp) sp = { id: ins('student_profiles', "INSERT INTO student_profiles (person_id, status) VALUES (?, 'active')", p.person) };
      if (!db.prepare('SELECT 1 FROM student_enrollments WHERE student_profile_id = ? AND academic_period_id = ?').get(sp.id, period.id)) {
        ins('student_enrollments', "INSERT INTO student_enrollments (student_profile_id, program_id, academic_period_id, student_number, status, admitted_at) VALUES (?, ?, ?, ?, 'active', datetime('now'))", sp.id, programId, period.id, nextStudentNumber());
      }
    }
    const before = new Set(db.prepare('SELECT id FROM course_enrollments').all().map((r) => r.id));
    syncCourseEnrollments(programId, period.id);
    for (const r of db.prepare('SELECT id FROM course_enrollments').all()) if (!before.has(r.id)) reg('course_enrollments', r.id);

    const teacher = db.prepare("SELECT id FROM users WHERE email = 'teacher@tti.edu.gh'").get();
    const instructor = db.prepare("SELECT id FROM users WHERE email = 'instructor@tti.edu.gh'").get() || teacher;
    const plan = [[0, teacher, 'PUBLISHED'], [1, teacher, 'PUBLISHED'], [2, teacher, 'DRAFT'], [3, instructor, 'SUBMITTED']];
    for (const [ci, who, state] of plan) {
      if (!who || !cIds[ci]) continue;
      if (db.prepare('SELECT 1 FROM course_teaching_assignments WHERE course_id = ? AND academic_period_id = ?').get(cIds[ci], period.id)) continue;
      const asg = ins('course_teaching_assignments', 'INSERT INTO course_teaching_assignments (course_id, academic_period_id, instructor_account_id, created_by_account_id) VALUES (?, ?, ?, ?)', cIds[ci], period.id, who.id, admin.id);
      const gb = ins('gradebook_sets', "INSERT INTO gradebook_sets (teaching_assignment_id, status) VALUES (?, 'DRAFT')", asg);
      const specs = [['Quiz 1', 'quiz', 20, 20], ['Mid-semester test', 'test', 50, 30], ['Practical assessment', 'practical', 100, 50]];
      const assessments = specs.map(([n, t, max, w]) => ins('assessments', 'INSERT INTO assessments (course_id, academic_period_id, name, assessment_type, max_score, weight, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', cIds[ci], period.id, n, t, max, w, who.id));
      const enrolls = db.prepare('SELECT id FROM course_enrollments WHERE course_id = ?').all(cIds[ci]);
      assessments.forEach((aid, ai) => {
        if (state === 'DRAFT' && ai > 0) return; // teacher still has marks to enter
        const max = specs[ai][2];
        for (const e of enrolls) {
          const score = Math.round(max * (0.5 + rnd() * 0.45) * 2) / 2;
          ins('assessment_results', 'INSERT INTO assessment_results (assessment_id, course_enrollment_id, score, entered_by) VALUES (?, ?, ?, ?)', aid, e.id, score, who.id);
        }
      });
      if (state === 'PUBLISHED') {
        db.prepare("UPDATE gradebook_sets SET status='PUBLISHED', submitted_by_account_id=?, submitted_at=datetime('now','-5 days'), reviewed_by_account_id=?, reviewed_at=datetime('now','-4 days'), published_by_account_id=?, published_at=datetime('now','-3 days') WHERE id=?").run(who.id, admin.id, admin.id, gb);
        db.prepare("UPDATE assessments SET published_at = datetime('now','-3 days') WHERE course_id = ? AND academic_period_id = ?").run(cIds[ci], period.id);
      } else if (state === 'SUBMITTED') {
        db.prepare("UPDATE gradebook_sets SET status='SUBMITTED', submitted_by_account_id=?, submitted_at=datetime('now','-1 days') WHERE id=?").run(who.id, gb);
      }
    }

    // ---- admissions queue
    APPLICANTS.forEach(([n, status], i) => {
      const { pid } = makeUser(n, `${slug(n)}@sample.tti.edu.gh`, 'Customer', `/samples/av-${((i + 3) % 10) + 1}.svg`);
      const progCode = ['WLD', 'FDT', 'MVM', 'ELT'][i];
      ins('admissions_applications', "INSERT INTO admissions_applications (name, course, email, status, document, applicant_person_id, program_id, date) VALUES (?, ?, ?, ?, ?, ?, ?, date('now', ?))",
        n, PROGRAMMES.find((p) => p[0] === progCode)[1], `${slug(n)}@sample.tti.edu.gh`, status, 'BECE result slip (sample)', pid, progIds[progCode], `-${i + 1} days`);
    });

    // ---- timetable, attendance, notices and notifications
    const asgs = db.prepare('SELECT id, course_id, instructor_account_id FROM course_teaching_assignments WHERE academic_period_id = ? ORDER BY id').all(period.id);
    const lessons = [[[1, '08:00', '09:30', 'Workshop A'], [3, '10:00', '11:30', 'Room 4']], [[2, '08:00', '09:30', 'Room 4'], [4, '12:30', '14:00', 'Workshop A']], [[1, '10:00', '11:30', 'Drawing Studio'], [5, '08:00', '09:30', 'Drawing Studio']], [[3, '13:00', '14:30', 'Lab 2'], [5, '10:00', '11:30', 'Lab 2']]];
    asgs.forEach((g, i) => (lessons[i % lessons.length] || []).forEach(([wd, st, en, room]) => ins('timetable_slots', 'INSERT INTO timetable_slots (teaching_assignment_id, weekday, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)', g.id, wd, st, en, room)));
    const schoolDays = []; for (let d = 1; schoolDays.length < 8; d++) { const dt = new Date(Date.now() - d * 864e5); if (dt.getDay() % 6 !== 0) schoolDays.push(dt.toISOString().slice(0, 10)); }
    asgs.slice(0, 3).forEach((g) => classRoster(g.id).forEach((st, si) => schoolDays.forEach((day, di) => {
      const roll = ((si * 7 + di * 3 + g.id) % 20);
      const status = roll === 0 ? 'absent' : roll === 7 ? 'late' : roll === 13 ? 'excused' : si === 2 && di % 3 === 0 ? 'absent' : 'present';
      ins('attendance', 'INSERT INTO attendance (teaching_assignment_id, course_enrollment_id, date, status, marked_by) VALUES (?, ?, ?, ?, ?)', g.id, st.course_enrollment_id, day, status, g.instructor_account_id);
    })));
    ins('announcements', 'INSERT INTO announcements (teaching_assignment_id, title, body, author_account_id) VALUES (NULL, ?, ?, ?)', 'Welcome to the new TTI portal', 'Sign in to see your timetable, marks and notices in one place. Teachers: open My Classes to take attendance and enter marks. Need help? Use the ? button on any page.', admin.id);
    ins('announcements', 'INSERT INTO announcements (teaching_assignment_id, title, body, author_account_id) VALUES (NULL, ?, ?, ?)', 'Mid-semester tests start Monday', 'Mid-semester tests begin next Monday. Check your timetable for the room, and bring your student ID.', admin.id);
    if (asgs[0]) ins('announcements', 'INSERT INTO announcements (teaching_assignment_id, title, body, author_account_id) VALUES (?, ?, ?, ?)', asgs[0].id, 'Bring your safety boots to the next workshop', 'No safety boots, no workshop. We will be wiring the practice boards on Thursday.', asgs[0].instructor_account_id);
    const nt = (email, kind, title, body, ago) => { const u = db.prepare('SELECT id FROM users WHERE email = ?').get(email); if (u) ins('notifications', "INSERT INTO notifications (account_id, kind, title, body, link, created_at) VALUES (?, ?, ?, ?, '/dashboard', datetime('now', ?))", u.id, kind, title, body, ago); };
    nt('student@tti.edu.gh', 'results', 'Results published: Electrical Theory & Safety', 'Your marks for this course are now available in My Results.', '-3 days');
    nt('student@tti.edu.gh', 'notice', 'Mid-semester tests start Monday', 'Check your timetable for the room, and bring your student ID.', '-1 days');
    nt('parent@tti.edu.gh', 'results', 'Results published: Electrical Theory & Safety', 'New results are available in the Report Cards tab.', '-3 days');
    nt('parent@tti.edu.gh', 'attendance', 'Sample Student was absent', 'Sample Student was marked absent in Electrical Theory & Safety.', '-2 days');
    nt('teacher@tti.edu.gh', 'results', 'Published: Electrical Theory & Safety', 'The registry published your class results.', '-3 days');
    nt('registrar@tti.edu.gh', 'review', 'A class is waiting for your check', 'Instrumentation & Controls was sent by its teacher for review.', '-1 days');

    // ---- enquiries and help requests for the office/staff dashboard
    [['Kojo Mensah', 'Mensah Electricals', 'kojo@mensah-electricals.example', '+233 24 000 0101', 'Website contact form: Need 3 apprentices for a wiring job in Tema'],
     ['Abena Frimpong', 'Frimpong Fashion House', 'abena@frimpong-fashion.example', '+233 20 000 0102', 'Website contact form: Interested in graduate tailors'],
     ['Nii Armah', 'Armah Auto Care', 'nii@armah-auto.example', '+233 27 000 0103', 'Website contact form: Can your students service fleet vehicles?']].forEach(([n, c, e, ph, src], i) => {
      ins('crm_leads', 'INSERT INTO crm_leads (name, company, email, phone, source, status) VALUES (?, ?, ?, ?, ?, ?)', n, c, e, ph, src, i === 2 ? 'Contacted' : 'New');
    });
    [['Esi Boateng', 'Cannot see my Semester 1 results', 'Results', 'Open', 'High'],
     ['Parent of Grace Nyarko', 'Please update the phone number on file', 'Records', 'Open', 'Medium'],
     ['Daniel Ofori', 'Forgot my portal password', 'Account', 'Resolved', 'Low']].forEach(([n, i2, c, st, pr]) => {
      ins('tickets', 'INSERT INTO tickets (name, issue, category, status, priority) VALUES (?, ?, ?, ?, ?)', n, i2, c, st, pr);
    });

    // ---- link the demo parent to the demo student so the parent portal is not empty
    const parentAcc = db.prepare("SELECT person_id FROM accounts WHERE email = 'parent@tti.edu.gh'").get();
    const studentAcc = db.prepare("SELECT person_id FROM accounts WHERE email = 'student@tti.edu.gh'").get();
    if (parentAcc && studentAcc) ins('person_relationships', "INSERT OR IGNORE INTO person_relationships (person_id, related_person_id, relationship_type) VALUES (?, ?, 'guardian')", parentAcc.person_id, studentAcc.person_id);

    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    throw e;
  }
  return sampleStatus();
}

export function clearSampleData() {
  const rows = db.prepare('SELECT * FROM sample_registry ORDER BY id DESC').all();
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    const keep = [];
    for (const r of rows) {
      if (r.tbl.startsWith('setting:')) { db.prepare('DELETE FROM site_settings WHERE key = ?').run(r.tbl.slice(8)); continue; }
      try { db.prepare(`DELETE FROM ${r.tbl} WHERE id = ?`).run(r.row_id); } catch (e) { keep.push(`${r.tbl}#${r.row_id}`); }
    }
    // dependants of removed users / courses that were not individually registered
    db.exec(`DELETE FROM account_roles WHERE account_id NOT IN (SELECT id FROM accounts);
             DELETE FROM student_profiles WHERE person_id NOT IN (SELECT id FROM people);
             DELETE FROM student_status_history WHERE student_profile_id NOT IN (SELECT id FROM student_profiles);
             DELETE FROM course_enrollments WHERE student_enrollment_id NOT IN (SELECT id FROM student_enrollments);
             DELETE FROM assessments WHERE course_id NOT IN (SELECT id FROM academic_courses);
             DELETE FROM assessment_results WHERE assessment_id NOT IN (SELECT id FROM assessments);
             DELETE FROM job_applications WHERE job_id NOT IN (SELECT id FROM job_posts);
             DELETE FROM course_teaching_assignments WHERE course_id NOT IN (SELECT id FROM academic_courses);
             DELETE FROM gradebook_sets WHERE teaching_assignment_id NOT IN (SELECT id FROM course_teaching_assignments);`);
    db.prepare("DELETE FROM site_settings WHERE key IN ('sample_mode', 'hero_image') AND (key = 'sample_mode' OR value = '/samples/hero.svg')").run();
    db.exec('DELETE FROM sample_registry');
    db.exec('COMMIT');
    db.exec('PRAGMA foreign_keys = ON');
    return { removed: rows.length, kept: keep };
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    db.exec('PRAGMA foreign_keys = ON');
    throw e;
  }
}
