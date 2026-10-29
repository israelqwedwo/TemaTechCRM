# TTI Portal (Tema Technical Institute)

One portal for the public website, admissions, academics, staff, students, graduates, parents and recruiters.

## Run it

Requires Node 22.5+ (uses the built-in `node:sqlite`).

```bash
npm install
npm run dev            # API on :3001, site on :5173 (demo data included)
```

Production (one process serves site + API):

```bash
npm run build
JWT_SECRET=<48+ random chars> NODE_ENV=production ADMIN_EMAIL=you@tti.edu.gh ADMIN_PASSWORD=<12+ chars> npm start
```

See `.env.example`. The database is `server/cms.db` (back it up). Uploaded images go to `public/uploads`.

## Demo logins (local only)

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@cms.local | admin123 |
| Principal | principal@tti.edu.gh | principal123 |
| Registrar | registrar@tti.edu.gh | registrar123 |
| Instructor | instructor@tti.edu.gh | instructor123 |
| Teacher | teacher@tti.edu.gh | teacher12345 |
| Student | student@tti.edu.gh | student123 |
| Graduate | graduate@tti.edu.gh | graduate123 |
| Recruiter | recruiter@tti.edu.gh | recruiter123 |
| Parent | parent@tti.edu.gh | parent123 |
| Staff | staff@tti.edu.gh | staff123 |
| Customer | customer@tti.edu.gh | customer123 |

Change or delete these before any real deployment (in production they are not created unless `SEED_DEMO_DATA=true`).

## Data policy

No TTI facts are invented: programmes, grading rules, fees, contact details and academic dates are entered by the registry/principal in the portal. The database ships with none, so the first demo step is creating a programme.

## Docs

- `PITCH-DEMO-GUIDE.md` – 10‑minute walkthrough for the principal / IT heads
- `CHANGES-V8.md` – what changed in this release and why
- `docs/` – security notes, institution research, archived design notes
