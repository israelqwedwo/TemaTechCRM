import bcrypt from 'bcryptjs';
import db from './db.js';

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount > 0) return;

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  const users = [
    { name: 'TTI Super Admin', email: 'admin@cms.local', password: 'admin123', role: 'super_admin' },
    { name: 'Mr. Albert Kobina Mensah', email: 'principal@tti.edu.gh', password: 'principal123', role: 'Principal' },
    { name: 'Mrs. Faustina Agyeiwaa', email: 'registrar@tti.edu.gh', password: 'registrar123', role: 'Registrar' },
    { name: 'Mr. Isaac Cudjoe', email: 'instructor@tti.edu.gh', password: 'instructor123', role: 'Instructor' },
    { name: 'Francis Kwame Boadu', email: 'student@tti.edu.gh', password: 'student123', role: 'Student' },
    { name: 'Abena Serwaa Boateng', email: 'graduate@tti.edu.gh', password: 'graduate123', role: 'Graduate' },
    { name: 'Jesse Nii Laryea', email: 'jesse@tti.edu.gh', password: 'jesse123', role: 'Graduate' },
    { name: 'Theresa Alabi', email: 'recruiter@tti.edu.gh', password: 'recruiter123', role: 'Employer' },
    { name: 'Mr. Emmanuel Boadu', email: 'parent@tti.edu.gh', password: 'parent123', role: 'Parent' },
    { name: 'TTI Academic Staff', email: 'staff@tti.edu.gh', password: 'staff123', role: 'Staff' },
    { name: 'Kofi Mensah', email: 'customer@tti.edu.gh', password: 'customer123', role: 'subscriber' },
  ];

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

  const categories = [
    { name: 'Academic News', slug: 'academic-news', description: 'Updates on admissions, exams, and calendar' },
    { name: 'Workshop Updates', slug: 'workshop-updates', description: 'Practical trade training and project highlights' },
    { name: 'Industry Partners', slug: 'industry-partners', description: 'Internships, employment, and recruitment' },
    { name: 'Events', slug: 'events', description: 'Exhibitions, graduation, and campus seminars' },
  ];

  const insertCat = db.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)');
  const catIds = {};
  for (const c of categories) {
    const result = insertCat.run(c.name, c.slug, c.description);
    catIds[c.slug] = result.lastInsertRowid;
  }

  const posts = [
    {
      title: 'Welcome to Tema Technical Institute Portal',
      content: '<p>Welcome to the digital ecosystem of Tema Technical Institute (TTI), Ghana.</p><p>This platform connects our vocational students, trade instructors, administrators, and industrial recruitment partners.</p><p>Sign in with your role-specific account to access your customized dashboard.</p>',
      excerpt: 'Welcome to the TTI digital portal and trade services marketplace.',
      status: 'published',
      author_role: 'super_admin',
      category_slug: 'academic-news',
    },
    {
      title: 'Admission Open for 2026/2027 Academic Year',
      content: '<p>Applications are now open for prospective students wishing to study at Tema Technical Institute.</p><p>We offer 3-year CTVET certificate tracks in Building Construction, Electrical Engineering, Welding & Metal Fabrication, and Fashion Design, and 2-year tracks in Plumbing, Automotive Engineering, ICT Services, Graphic Design, and Catering.</p><p>Apply online today via the admissions panel.</p>',
      excerpt: 'Apply now for TTI technical and vocational certificate programs.',
      status: 'published',
      author_role: 'Registrar',
      category_slug: 'academic-news',
    },
    {
      title: 'TTI Student Team Completes 10KW Solar Grid Project',
      content: '<p>A multi-disciplinary student team has successfully completed the installation of a 10KW solar energy grid on the roof of the TTI campus library.</p><p>Supervised by Mr. Isaac Cudjoe (Head of Engineering), senior students from the Electrical Installation and Building Construction streams designed, wired, and constructed the mounting frames.</p><p>This project reduces the library\'s reliance on grid power by 70% while providing valuable hands-on experience.</p>',
      excerpt: 'TTI students complete a 10KW solar grid project on campus.',
      status: 'published',
      author_role: 'Instructor',
      category_slug: 'workshop-updates',
    },
    {
      title: 'Recruitment Drive: GridCo Ghana and Woodin partner with TTI',
      content: '<p>We are pleased to announce new placement partnerships with GridCo Ghana and Woodin Ghana.</p><p>Under these agreements, GridCo will recruit graduates from our Electrical Installation and Welding streams, while Woodin will offer design internships to top graduates from Fashion Design & Textiles.</p><p>Recruiters can search graduate portfolios directly on our Recruiter portal.</p>',
      excerpt: 'GridCo and Woodin launch placement partnerships for TTI graduates.',
      status: 'published',
      author_role: 'Principal',
      category_slug: 'industry-partners',
    },
    {
      title: 'Annual Creative Arts & Fashion Exhibition next Month',
      content: '<p>Save the date! Tema Technical Institute will host its Annual Creative Arts & Hospitality Exhibition on July 15th at the main auditorium.</p><p>Students from Fashion Design and Catering & Hospitality will showcase runway collections, custom textile designs, and culinary tastings.</p><p>Industry partners, parents, and community members are cordially invited.</p>',
      excerpt: 'TTI annual student fashion runway and culinary exhibition is scheduled for July 15th.',
      status: 'published',
      author_role: 'Principal',
      category_slug: 'events',
    },
    {
      title: 'Draft: Planned Construction of New Automotive Workshop',
      content: '<p>This draft details the upcoming construction layout for our new Automotive Engineering block, designed to support modern electric vehicles diagnostic kits.</p>',
      excerpt: 'Preview of the new TTI Automotive workshop design.',
      status: 'draft',
      author_role: 'Principal',
      category_slug: 'workshop-updates',
    },
    {
      title: 'Pending Review: Safety Protocols in Metal Fabrication Workshops',
      content: '<p>An updated guideline on safety gear, ventilation, and structural welding precautions for our welding and fabrication workshops.</p>',
      excerpt: 'Safety protocols under review for the fabrication workshop.',
      status: 'pending',
      author_role: 'Instructor',
      category_slug: 'workshop-updates',
    },
  ];

  const insertPost = db.prepare(`
    INSERT INTO posts (title, slug, content, excerpt, status, author_id, category_id, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of posts) {
    const slug = slugify(p.title);
    const publishedAt = p.status === 'published' ? new Date().toISOString() : null;
    const authorId = userIds[p.author_role] || userIds.super_admin;
    const categoryId = catIds[p.category_slug] || null;
    insertPost.run(p.title, slug, p.content, p.excerpt, p.status, authorId, categoryId, publishedAt);
  }

  const pages = [
    {
      title: 'About Us',
      slug: 'about',
      content: '<h2>About Tema Technical Institute</h2><p>Tema Technical Institute (TTI) was established in 1994 in Tema, Greater Accra, to provide top-tier technical and vocational education (TVET) in Ghana. We serve as a bridge between academic theory and practical trades, preparing youth for employment and self-reliance.</p><p>TTI runs ten specialized departments and operates a commercial Trade Services Marketplace, where senior students undertake real construction, electrical, and fabrications contracts under master instructor supervision.</p>',
      status: 'published',
      author_id: userIds.super_admin,
    },
    {
      title: 'Contact Information',
      slug: 'contact',
      content: '<h2>Get in Touch with TTI</h2><p><strong>Campus Location:</strong> Tema Community 1, Harbour Area Road, Greater Accra, Ghana</p><p><strong>GPS Address:</strong> GA-023-4567</p><p><strong>Admissions Office:</strong> admissions@tti.edu.gh</p><p><strong>General Inquiries:</strong> info@tti.edu.gh</p><p><strong>Phone Support:</strong> +233 (0) 30 320 4567 / +233 (0) 24 556 1234</p>',
      status: 'published',
      author_id: userIds.super_admin,
    },
    {
      title: 'Admissions Requirements',
      slug: 'admissions',
      content: '<h2>Apply to Tema Technical Institute</h2><p>TTI offers accredited programs leading to CTVET, NVTI, and GES certificates. We welcome applications from junior and senior high school graduates (BECE and WASSCE).</p><h3>How to Apply</h3><ol><li>Create a student account on our portal.</li><li>Complete the admissions application in your dashboard.</li><li>Upload your academic results (BECE or WASSCE transcripts).</li><li>Attend the practical entrance interview scheduled by the registrar.</li></ol>',
      status: 'published',
      author_id: userIds.super_admin,
    },
    {
      title: 'Employer Partnerships',
      slug: 'employer',
      content: '<h2>Partner with TTI</h2><p>Recruit top-tier technical talent or commission professional trade projects. We collaborate with national and international corporate partners to offer:</p><ul><li><strong>Graduate Placement:</strong> Hire verified graduates with CTVET/NVTI qualifications.</li><li><strong>Student Technical Teams:</strong> Commission instructor-supervised teams for building, wiring, plumbing, or metal works.</li><li><strong>Industrial Internships:</strong> Partner with us to host student internship programs.</li></ul>',
      status: 'published',
      author_id: userIds.super_admin,
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy',
      content: '<h2>Privacy Policy</h2><p>Tema Technical Institute respects the privacy of our students, staff, and partners. This policy outlines how we collect, store, and safeguard personal and academic data within the TTI digital ecosystem.</p>',
      status: 'published',
      author_id: userIds.super_admin,
    },
  ];

  const insertPage = db.prepare(
    'INSERT INTO pages (title, slug, content, status, author_id) VALUES (?, ?, ?, ?, ?)'
  );
  for (const p of pages) {
    insertPage.run(p.title, p.slug, p.content, p.status, p.author_id);
  }

  const postIds = db.prepare('SELECT id FROM posts WHERE status = ?').all('published');
  const insertComment = db.prepare(
    'INSERT INTO comments (post_id, user_id, content, status) VALUES (?, ?, ?, ?)'
  );

  if (postIds.length > 0) {
    insertComment.run(postIds[0].id, userIds.Student, 'Great introduction to the new institute platform!', 'approved');
    insertComment.run(postIds[0].id, userIds.Student, 'Looking forward to utilizing this portal for my class projects.', 'approved');
    insertComment.run(postIds[1]?.id || postIds[0].id, userIds.Student, 'I will submit my academic BECE grades this afternoon.', 'pending');
    insertComment.run(postIds[2]?.id || postIds[0].id, userIds.Principal, 'Excellent work by the solar technical team.', 'approved');
  }

  const settings = [
    ['site_name', 'Tema Technical Institute'],
    ['site_tagline', 'Pioneering Technical & Vocational Excellence'],
    ['site_description', 'A leading public vocational training institution located in Tema, Ghana, combining accredited CTVET/NVTI courses with an instructor-supervised trade services marketplace.'],
    ['posts_per_page', '10'],
  ];

  const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
  for (const [key, value] of settings) {
    insertSetting.run(key, value);
  }

  // Seed Admissions
  const admissions = [
    { name: 'Kwame Mensah', course: 'Building Construction Technology', date: '2026-06-01', status: 'Approved', document: 'BECE_Results.pdf', email: 'kwame@example.com' },
    { name: 'Ama Kwarteng', course: 'Fashion Design & Textiles', date: '2026-06-05', status: 'Interview Scheduled', document: 'WASSCE_Grades.pdf', email: 'ama@example.com' },
    { name: 'Emmanuel Tetteh', course: 'ICT Services & Network Administration', date: '2026-06-12', status: 'Pending Review', document: 'Transcript.pdf', email: 'emmanuel@example.com' }
  ];
  const insertAdmission = db.prepare(`
    INSERT INTO admissions_applications (name, course, email, date, status, document)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const app of admissions) {
    insertAdmission.run(app.name, app.course, app.email, app.date, app.status, app.document);
  }

  // Seed Bookings
  const bookings = [
    { customer_email: 'customer@tti.edu.gh', customer_name: 'Kofi Mensah', service: 'Electrical Installation Services', date: '2026-06-15', status: 'Approved', amount: 450, teamAssigned: 'Electrical Student Team A' },
    { customer_email: 'customer@tti.edu.gh', customer_name: 'Sarah Lamptey', service: 'Fashion Design Services', date: '2026-06-20', status: 'In Progress', amount: 500, teamAssigned: 'Abena Serwaa (Individual Project)' },
    { customer_email: 'customer@tti.edu.gh', customer_name: 'David Osei', service: 'Plumbing & Gas Fitting Services', date: '2026-06-25', status: 'Pending Approval', amount: 300, teamAssigned: 'Pending Selection' }
  ];
  const insertBooking = db.prepare(`
    INSERT INTO bookings (customer_id, customer_name, service, date, status, amount, team_assigned)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const b of bookings) {
    const custId = userIds[b.customer_email] || 1;
    insertBooking.run(custId, b.customer_name, b.service, b.date, b.status, b.amount, b.teamAssigned);
  }

  // Seed Portfolios
  const portfolios = [
    {
      email: 'student@tti.edu.gh',
      name: 'Francis Kwame Boadu',
      trade: 'Electrical Installation',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Francis',
      bio: 'Dedicated Electrical Engineering student specializing in renewable energy systems and industrial electrical controls. Passionate about wiring structures for modern energy efficiency.',
      skills: 'Solar Panel Installation, Three-Phase Wiring, PLC Troubleshooting, Circuit Diagram Design',
      certifications: 'TTI Grade I Electrical Wireman Cert, Solar PV Design Level 1',
      phone: '+233 24 556 7890',
      github: 'https://github.com/francis-boadu',
      linkedin: 'https://linkedin.com/in/francis-boadu',
      projects: [
        { title: 'Campus Solar Station', description: 'Assisted in design and setup of the 10KW school administration solar grid.', image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80' },
        { title: 'Smart Home Control Panel', description: 'Designed a automated circuit layout for home appliance automation.', image: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80' }
      ]
    },
    {
      email: 'graduate@tti.edu.gh',
      name: 'Abena Serwaa Boateng',
      trade: 'Fashion Design & Textiles',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Abena',
      bio: 'Innovative fashion designer integrating Western silhouettes with traditional Ghanaian Kente and wax-print patterns. Focuses on premium bridal and runway designs.',
      skills: 'Pattern Drafting, Couture Tailoring, Textile Printing, Draping',
      certifications: 'TTI Advanced Garment Certification, National Creative Arts Design Award 2025',
      phone: '+233 27 889 0123',
      github: '',
      linkedin: 'https://linkedin.com/in/abena-fashion',
      projects: [
        { title: 'Kente Fusion Runway Set', description: 'Created a collection of 5 fusion gowns presented at Accra Fashion Week.', image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80' },
        { title: 'Eco-Textiles Collection', description: 'Developed plant-based fabric dye garments showcasing eco-friendly fashion.', image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80' }
      ]
    },
    {
      email: 'jesse@tti.edu.gh',
      name: 'Jesse Nii Laryea',
      trade: 'Building Construction',
      avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Jesse',
      bio: 'Passionate structural construction lead with hands-on experience in concrete foundations, masonry, brick laying, and cost estimation.',
      skills: 'Concrete Mixing & Pouring, Masonry and Brick Laying, Cost Estimation, CAD Drafting',
      certifications: 'National Masonry Guild Cert - Level I, First Aid Safety Certification',
      phone: '+233 50 112 3345',
      github: '',
      linkedin: 'https://linkedin.com/in/jesse-laryea-build',
      projects: [
        { title: 'TTI Library Extension', description: 'Served as student foreman for the brickwork of the library building expansion.', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80' },
        { title: 'Residential Foundation Slab', description: 'Calculated and laid a 120sqm slab foundation for a residential building.', image: 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&w=800&q=80' }
      ]
    }
  ];
  const insertPortfolio = db.prepare(`
    INSERT INTO portfolios (user_id, name, trade, avatar, bio, skills, certifications, email, phone, github, linkedin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertProject = db.prepare(`
    INSERT INTO portfolio_projects (portfolio_id, title, description, image)
    VALUES (?, ?, ?, ?)
  `);
  for (const p of portfolios) {
    const userId = userIds[p.email] || 1;
    const res = insertPortfolio.run(userId, p.name, p.trade, p.avatar, p.bio, p.skills, p.certifications, p.email, p.phone, p.github, p.linkedin);
    const portfolioId = res.lastInsertRowid;
    for (const proj of p.projects) {
      insertProject.run(portfolioId, proj.title, proj.description, proj.image);
    }
  }

  // Seed Jobs
  const jobs = [
    {
      title: 'Junior Electrical Systems Inspector',
      company: 'GridCo Ghana',
      location: 'Tema Industrial Area',
      salary: 'GHS 3,500 - 4,500 / month',
      type: 'Full-Time',
      description: 'Inspect grid connections, troubleshoot high-voltage distributions, and generate safety reports. Perfect for TTI graduates holding Grade I Electrical Installation certifications.',
      requirements: 'TTI Diploma in Electrical Installation, Knowledge of Grid Safety, Strong team communication skills',
      postedDate: '2026-06-10'
    },
    {
      title: 'Textile Designer & Production Manager',
      company: 'Woodin Ghana',
      location: 'Accra Mall Branch',
      salary: 'GHS 4,000 - 5,500 / month',
      type: 'Full-Time',
      description: 'Oversee custom pattern runs and supervise the tailoring team for retail fashion rollouts. Looking for someone with pattern drafting expertise and fashion innovation.',
      requirements: 'Advanced Fashion Design Certificate, At least 1 year work portfolio, Expertise in sewing machine maintenance',
      postedDate: '2026-06-08'
    },
    {
      title: 'Junior Network Administrator',
      company: 'Teledata ICT Solutions',
      location: 'Tema Community 1',
      salary: 'GHS 3,000 - 4,200 / month',
      type: 'Full-Time',
      description: 'Set up client office routers, configure firewalls, and respond to network hardware support tickets. Join a growing telecom company.',
      requirements: 'ICT Services Certificate, CCNA certification is a plus, Hands-on hardware troubleshooting experience',
      postedDate: '2026-06-12'
    }
  ];
  const insertJob = db.prepare(`
    INSERT INTO job_posts (title, company, location, salary, type, description, requirements, posted_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const j of jobs) {
    insertJob.run(j.title, j.company, j.location, j.salary, j.type, j.description, j.requirements, j.postedDate);
  }

  // Seed CRM Leads
  const leads = [
    { name: 'John Peterson', company: 'Peterson Construction', email: 'john@peterson.com', phone: '+233 24 111 2222', source: 'Marketplace Quote Request', status: 'Hot Lead' },
    { name: 'Theresa Alabi', company: 'Alabi Fashion Outlet', email: 'theresa@alabifashion.com', phone: '+233 20 333 4444', source: 'Student Portfolio Contact', status: 'Contacted' },
    { name: 'Kofi Boateng', company: 'Residential Project', email: 'kofi.boateng@gmail.com', phone: '+233 55 555 6666', source: 'Contact Form Submission', status: 'New' }
  ];
  const insertLead = db.prepare(`
    INSERT INTO crm_leads (name, company, email, phone, source, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const l of leads) {
    insertLead.run(l.name, l.company, l.email, l.phone, l.source, l.status);
  }

  // Seed Tickets
  const tickets = [
    { name: 'Kofi Mensah', issue: 'Payment transaction failed but money deducted', category: 'Finance', status: 'Open', priority: 'High', date: '2026-06-13' },
    { name: 'Abena Serwaa', issue: 'Unable to upload my resume PDF to portfolio', category: 'IT Support', status: 'Resolved', priority: 'Medium', date: '2026-06-10' }
  ];
  const insertTicket = db.prepare(`
    INSERT INTO tickets (name, issue, category, status, priority, date)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const t of tickets) {
    insertTicket.run(t.name, t.issue, t.category, t.status, t.priority, t.date);
  }

  // Seed Transactions
  const transactions = [
    { reference: 'TTI-TX-982347', email: 'customer@tti.edu.gh', type: 'Electrical Cabling Deposit', date: '2026-06-11', amount: 450, status: 'Success' },
    { reference: 'TTI-TX-902834', email: 'customer@tti.edu.gh', type: 'Kitchen Plumbing Consult', date: '2026-06-13', amount: 300, status: 'Success' }
  ];
  const insertTransaction = db.prepare(`
    INSERT INTO transactions (reference, user_id, type, date, amount, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const tx of transactions) {
    const userId = userIds[tx.email] || 1;
    insertTransaction.run(tx.reference, userId, tx.type, tx.date, tx.amount, tx.status);
  }

  // Seed Report Cards if empty
  const reportCount = db.prepare('SELECT COUNT(*) as count FROM report_cards').get().count;
  if (reportCount === 0) {
    const student = db.prepare("SELECT id FROM users WHERE email = 'student@tti.edu.gh'").get();
    if (student) {
      const insertReportCard = db.prepare(`
        INSERT INTO report_cards (student_id, semester, attendance, practical_grade, theory_grade, gpa, comments)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      insertReportCard.run(student.id, 'Year 1 Semester 1', '98%', 'A', 'B+', '3.6', 'Outstanding workshop performance. Showed excellent metal welding techniques.');
      insertReportCard.run(student.id, 'Year 1 Semester 2', '95%', 'A+', 'A', '3.9', 'Exceptional work in domestic electrical wiring and circuit designs.');
    }
  }

  console.log('Database seeded with TTI records.');
  console.log('TTI Demo accounts:');
  console.log('  admin@cms.local / admin123 (Super Admin)');
  console.log('  principal@tti.edu.gh / principal123 (Principal)');
  console.log('  registrar@tti.edu.gh / registrar123 (Registrar)');
  console.log('  instructor@tti.edu.gh / instructor123 (Instructor)');
  console.log('  student@tti.edu.gh / student123 (Student)');
  console.log('  graduate@tti.edu.gh / graduate123 (Graduate)');
  console.log('  recruiter@tti.edu.gh / recruiter123 (Employer)');
  console.log('  parent@tti.edu.gh / parent123 (Parent)');
  console.log('  staff@tti.edu.gh / staff123 (Staff)');
  console.log('  customer@tti.edu.gh / customer123 (Customer)');
}
