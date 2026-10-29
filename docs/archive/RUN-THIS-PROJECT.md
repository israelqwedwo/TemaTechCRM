# TTI Portal — Clean Project

This recovery package keeps one canonical frontend (`src/`) and one canonical API (`server/`). Operational data has been cleared from the bundled development database so demo grades, jobs, bookings, programme names and financial figures are not presented as real TTI records.

## Important
Do **not** copy these files over the old broken project folder. Extract this ZIP into a new folder.

## Run

1. Open PowerShell in the extracted project folder.
2. Install dependencies:

```powershell
npm install
```

3. Start both the API and frontend:

```powershell
npm run dev
```

4. Open:

```text
http://localhost:5173
```

## Local-only demo accounts

These are test identities, not real TTI staff or student records. They are for local development only and must be disabled or replaced before any public deployment. The login screen intentionally does not display these credentials.

- Admin: `admin@cms.local` / `admin123`
- Principal: `principal@tti.edu.gh` / `principal123`
- Registrar: `registrar@tti.edu.gh` / `registrar123`
- Instructor: `instructor@tti.edu.gh` / `instructor123`
- Teacher: `teacher@tti.edu.gh` / `teacher12345`
- Student: `student@tti.edu.gh` / `student123`
- Graduate: `graduate@tti.edu.gh` / `graduate123`
- Recruiter: `recruiter@tti.edu.gh` / `recruiter123`
- Parent: `parent@tti.edu.gh` / `parent123`
- Staff: `staff@tti.edu.gh` / `staff123`
- Customer: `customer@tti.edu.gh` / `customer123`

## v7.3.0 changes and current scope

- Removed course tuition figures and unsupported programme durations/requirements from public course and admissions pages.
- Public programme listings now read from the academic database and show an honest empty state until TTI configures its official catalogue.
- Removed seeded report cards, fake portfolios, jobs, bookings, admissions applications, CRM leads, service requests, news stories and transactions from the bundled development database.
- Stopped the server from automatically inventing a programme list, academic year or trade-service catalogue.
- Added a secure role-checked endpoint and UI form for an authorized academic administrator to create a confirmed programme before adding courses.
- Added a teacher task overview derived from the selected class, assessments and recorded marks.
- Changed the Admin navigation to “User Accounts” and replaced the misleading student-only count with a live pending-approval count.
- Changed the administrator password reset flow to generate a temporary password rather than asking the administrator to invent one.
- Removed the fake graduation year/employer, unconfirmed About-page leadership biographies and homepage statistic strip.
- The footer and navigation use the candidate TTI crest URL with a visible TTI fallback if the remote image fails. Confirm the crest and institutional copy with TTI before public use.

## What was fixed in this package

- Removed duplicate legacy frontend/backend files that could be picked up by Vite and caused imports such as `../context/AuthContext` and `../db.js` to resolve from the wrong location.
- Kept the canonical React app under `src/`.
- Kept the canonical API under `server/`.
- Added an identity-layer backfill in `server/db.js` so existing databases with users but missing `accounts` / `account_roles` records are repaired at startup.
- This specifically prevents valid admin/employer accounts from being downgraded to the fallback `subscriber` role during authentication, which can cause `Insufficient permissions` errors.
- Registration remains approval-gated: new accounts are created as pending and cannot log in until TTI approves them.
- Employer job management remains ownership-scoped: an employer can manage only jobs whose `owner_account_id` matches their account.

## Important verification limits

The full Vite production build and live role-by-role API workflow have not yet been verified in this environment because dependency installation did not complete. Run `npm install` and `npm run build` locally, then test each portal and the complete gradebook workflow before presenting this build. Empty programmes, periods, services and results are intentional until TTI supplies confirmed records.

## Production note

Do not use the development JWT fallback in production. Set a strong `JWT_SECRET` (32+ characters) and configure the production environment explicitly.
