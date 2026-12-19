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

    // ---- shop: products made by the sample graduates (one waiting for review, one sold)
    const PRODUCTS = [
      ['Mahogany study table', 'Solid mahogany desk, 120 cm wide, with two drawers. Made in the carpentry workshop.', 850, 0, 'approved'],
      ['Kente tote bag', 'Hand sewn tote bag in woven kente, fully lined, with a zip pocket.', 120, 1, 'approved'],
      ['Steel gate, single leaf', 'Powder-coated mild steel gate, 1 m wide. Custom sizes on request.', 1400, 2, 'approved'],
      ['Wooden shoe rack', 'Four-tier shoe rack in sanded and varnished wood.', 260, 0, 'approved'],
      ['Phone charging station', 'Wall-mounted four-port charger with surge protection, built and tested by an electronics graduate.', 180, 3, 'approved'],
      ['Ankara office shirt', 'Tailored to your size. Choose from three Ankara prints.', 150, 1, 'sold'],
      ['School bench set (2)', 'Two sturdy benches for a classroom or church. Price for the pair.', null, 2, 'pending'],
    ];
    PRODUCTS.forEach(([title, description, price, g, status], i) => {
      ins('products', 'INSERT INTO products (seller_account_id, title, description, price_ghs, image, contact, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        gradUsers[g % gradUsers.length], title, description, price, `/samples/project-${i + 1}.svg`, `+233 20 000 00${10 + g}`, status);
    });

    // ---- artisan requests at every stage so the staff screen is not empty
    const svc = (code) => db.prepare('SELECT id FROM service_catalog WHERE code = ?').get(code)?.id;
    const REQUESTS = [
      ['WELD', 'Need a sliding gate 3 m wide with a pedestrian door', 'East Legon, Accra', 'Nana Yaw Owusu', '024 000 1101', null],
      ['ELEC', 'Wiring for a new two bedroom house, about 14 points', 'Ashaiman', 'Mavis Tetteh', '020 000 1102', 2400],
      ['CARP', 'Fitted wardrobes for two bedrooms and a kitchen cabinet', 'Tema Community 1', 'Kwesi Anane', '027 000 1103', 5200],
      ['PLUM', 'Install a 2000 litre tank and run new pipes to the kitchen', 'Sakumono', 'Akosua Danquah', '050 000 1104', 1800],
      ['TAIL', 'School uniforms for 25 children', 'Tema Community 7', 'Sister Comfort', '024 000 1105', 3000],
      ['AUTO', 'Service for 4 delivery vans', 'Tema Industrial Area', 'Armah Auto Care', '027 000 1106', 2200],
    ];
    const artisanProfiles = db.prepare("SELECT id FROM student_profiles ORDER BY id DESC LIMIT 2").all().map((r) => r.id);
    REQUESTS.forEach(([code, desc, loc, name, phone, amount], i) => {
      const sid = svc(code); if (!sid) return;
      const rid = ins('service_requests', "INSERT INTO service_requests (customer_account_id, service_id, location, description, contact_name, contact_phone, status, created_at) VALUES (NULL, ?, ?, ?, ?, ?, ?, datetime('now', ?))",
        sid, loc, desc, name, phone, i === 0 ? 'submitted' : i === 1 ? 'quoted' : 'contracted', `-${i + 1} days`);
      if (amount == null) return;
      const qid = ins('service_quotes', 'INSERT INTO service_quotes (request_id, amount, notes, status, created_by) VALUES (?, ?, ?, ?, ?)', rid, amount, 'Materials and labour included', i === 1 ? 'sent' : 'approved', admin.id);
      if (i < 3) return;
      const cstat = ['', '', '', 'awaiting_payment', 'in_progress', 'completed'][i];
      const team = i >= 4 ? `Team ${String.fromCharCode(64 + i - 2)}` : null;
      const cid = ins('service_contracts', 'INSERT INTO service_contracts (request_id, quote_id, customer_account_id, amount, status, assigned_team) VALUES (?, ?, NULL, ?, ?, ?)', rid, qid, amount, cstat, team);
      if (i >= 4) {
        const aid = ins('service_assignments', 'INSERT INTO service_assignments (contract_id, team_name, status) VALUES (?, ?, ?)', cid, team, 'assigned');
        artisanProfiles.forEach((p) => db.prepare('INSERT OR IGNORE INTO service_assignment_students (assignment_id, student_profile_id) VALUES (?, ?)').run(aid, p));
        ins('service_updates', 'INSERT INTO service_updates (contract_id, status, progress_percent, note, created_by) VALUES (?, ?, ?, ?, ?)', cid, 'in_progress', i === 4 ? 40 : 100, i === 4 ? 'Pipes are laid. Fitting the tank tomorrow.' : 'All vans serviced and test driven.', admin.id);
      }
    });

    // ---- admissions queue
    APPLICANTS.forEach(([n, status], i) => {
      const { pid } = makeUser(n, `${slug(n)}@sample.tti.edu.gh`, 'Customer', `/samples/av-${((i + 3) % 10) + 1}.svg`);
      const progCode = ['WLD', 'FDT', 'MVM', 'ELT'][i];
      ins('admissions_applications', "INSERT INTO admissions_applications (name, course, email, status, document, applicant_person_id, program_id, date) VALUES (?, ?, ?, ?, ?, ?, ?, date('now', ?))",
        n, PROGRAMMES.find((p) => p[0] === progCode)[1], `${slug(n)}@sample.tti.edu.gh`, status, 'BECE result slip (sample)', pid, progIds[progCode], `-${i + 1} days`);
    });

    // ---- enquiries and help requests for the office/staff dashboard
    [['Kojo Mensah', 'Mensah Electricals', 'kojo@mensah-electricals.example', '+233 24 000 0101', 'Website contact form: Need 3 apprentices for a wiring job in Tema'],
     ['Abena Frimpong', 'Frimpong Fashion House', 'abena@frimpong-fashion.example', '+233 20 000 0102', 'Website contact form: Interested in graduate tailors'],
     ['Nii Armah', 'Armah Auto Care', 'nii@armah-auto.example', '+233 27 000 0103', 'Website contact form: Can your students service fleet vehicles?']].forEach(([n, c, e, ph, src], i) => {
      ins('crm_leads', 'INSERT INTO crm_leads (name, company, email, phone, source, status) VALUES (?, ?, ?, ?, ?, ?)', n, c, e, ph, src, i === 2 ? 'Contacted' : 'New');
    });
    [['Esi Boateng', 'The Hire an artisan page did not send my request', 'Website', 'Open', 'High'],
     ['Parent of Grace Nyarko', 'Please update my phone number', 'Account', 'Open', 'Medium'],
     ['Daniel Ofori', 'Forgot my portal password', 'Account', 'Resolved', 'Low']].forEach(([n, i2, c, st, pr]) => {
      ins('tickets', 'INSERT INTO tickets (name, issue, category, status, priority) VALUES (?, ?, ?, ?, ?)', n, i2, c, st, pr);
    });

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
