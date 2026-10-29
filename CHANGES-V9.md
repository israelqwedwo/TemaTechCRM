# TTI Portal v9 — pitch build

**Look and feel:** your original TTI portal design (white pages, navy sections, blue buttons, "Tema Tech" mark). Nothing was copied from the old school website's design. No page links to tematechnical.com.

## What changed
- **Sample content is pre-loaded**: 8 programmes / 29 courses, 6 news articles, 6 jobs, 8 graduate portfolios, 16 projects, a live semester with marks in different states, an admissions queue. A yellow "Demonstration site" bar shows on public pages.
- **Super Admin → Site Studio**: change logo (also the browser-tab icon), hero text, about text, mission/vision, numbers, contact details, footer. Also **Load / Clear sample content** in one click (before the real launch, press Clear).
- **Teacher "My Classes"**: open a class → 1) add tests/assignments with their % weight (edit/delete), 2) type marks in a grid (A = absent, auto-saves, totals and grades update), 3) send to the registry. Plain-language checklist tells the teacher what is missing.
- **Academic Office** (Super Admin / Principal / Registrar): tab "Check & publish marks" (approve, send back with a note, publish) and tab "Set up the school" (step-by-step: programmes & courses → semesters → classes & teachers → grading scale → students).
- **Profiles**: admins, teachers, employers, graduates, past students and parents can upload a photo; students and customers choose from ~100 stickers in 5 groups.
- **Dark theme removed** (light only).
- Public pages (Home, About, Courses, Portfolios, Projects, News, Contact, Admissions) show real sample content instead of "not confirmed" notices.

- **Other dashboards in plain words**: students get Home / My Progress / My Subjects / My Results with big tiles; staff see sample enquiries and help requests (status can be changed and is saved); the demo parent is linked to the demo student and sees a real report card; graduates get Find Jobs / My Portfolio buttons. Menu names like "Syllabus & Curriculum" and "CRM Leads" became "My Subjects" and "Enquiries".
- **Site Studio fully tested**: all 26 fields (name, hero, about, mission, numbers, contact, socials, logo, hero picture) save and appear on the Home, About, Contact and Footer.

## Things to tell the school
- The logo in `public/brand/logo.svg` is a **stand-in**. Upload the real logo in Site Studio.
- Phone number `+233 30 000 0000` and email `info@tti.edu.gh` are **placeholders**. Replace them in Site Studio.
- Staff, student and company names in the samples are fictional.

## Demo logins
admin@cms.local/admin123 · principal@tti.edu.gh/principal123 · registrar@tti.edu.gh/registrar123 · teacher@tti.edu.gh/teacher12345 · student@tti.edu.gh/student123 · graduate@tti.edu.gh/graduate123 · recruiter@tti.edu.gh/recruiter123 · parent@tti.edu.gh/parent123

## Run
`npm install && npm run build && npm start` → http://localhost:3001  (Node 22+)
