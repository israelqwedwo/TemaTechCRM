# TTI Portal v7.3.0 — Honest Data & Academic Setup

## Changes
- Removed the course-fee UI and the mock course/service data source.
- Programme and course listings now read from the academic database. Empty catalogue states explain that TTI must configure verified information.
- Removed invented homepage statistics and fake graduate employment/graduation claims.
- Removed fake seeded academic results, admissions, jobs, bookings, portfolios, news posts, service catalogue entries, CRM leads and financial transactions from the bundled development database.
- Stopped automatic insertion of unverified academic programmes, an assumed academic year and service catalogue entries.
- Added an authorized `POST /api/academic/programs` endpoint and a programme setup form in Academic Administration.
- Added a teacher task overview derived from assigned class, assessments, roster and recorded marks.
- Renamed Admin navigation to `User Accounts`; overview now shows the live pending-approval count instead of a student-only account count.
- Administrator password reset now generates a temporary password in a copyable dialog.
- Restored self-service `Delete Profile` for non-administrator accounts; it deactivates access and preserves institutional records rather than hard-deleting them.
- The landing page now uses a clearer programme section and does not show fake programme counts.
- Navbar and footer use the candidate TTI crest URL with a TTI text fallback if the remote image fails.

## Data handling
The bundled development database preserves local demo identities and access-control records so the roles can still be tested. It has no seeded grades, programme catalogue, academic period, service catalogue, bookings, jobs, admissions, news or transactions. Demo accounts are not real TTI identities and must not be used in production.

## Verification status
- JavaScript backend syntax checks and JSX/JS syntax parsing should be run after extraction.
- Full Vite build and live API workflow tests remain required; dependency installation did not finish in the build environment used to prepare this archive.
- Do not present this as production-ready until TTI confirms the official crest, programme catalogue, academic periods, grading rules, service offerings, contacts and institutional copy, and the complete role-by-role workflows pass testing.
