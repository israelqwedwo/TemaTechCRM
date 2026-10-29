# TTI Portal v7.2.7 — Pitch Readiness Recovery Pass

This is a targeted continuation of the v7.2.6 recovery baseline. It is not a production certification.

## Changes in this pass
- Replaced the generic navbar dashboard icon with the TTI crest image source discovered on the candidate school website. Confirm the official source and usage rights directly with TTI before production.
- Removed invented public-homepage statistics (alumni count and employment rate) and replaced them with conservative school identity/training descriptors.
- Homepage featured programmes now request programme/course records from the academic API rather than pulling the mock course array.
- Removed the hardcoded GHS 84,250 tuition revenue card (not appropriate for the agreed TTI scope) and replaced it with the live account count.
- Removed the fallback fake student count (`|| 8`).
- Added research notes and explicit verification gaps for school identity, logo, motto, programmes, accreditation, official contacts and academic policy.
- Improved teacher assessment setup with clearer assessment types, maximum score and optional policy-defined weight input.

## Static checks
- `node --check` passed for `server/routes/academic.js`, `server/routes/users.js`, and `server/index.js`.
- Full Vite production build could not be run in this environment: `npm run build` reports `vite: not found`. Dependency installation did not complete, so frontend compilation and browser/API end-to-end behavior remain unverified.

## Known remaining work before a pitch
1. Install dependencies in a normal Node environment and get a clean production build.
2. Reproduce and fix API 500 errors for assessment creation, score entry, gradebook review and profile update with server stack traces; do not use manual DB edits as proof.
3. Run complete UI-to-API-to-database workflow tests for admin-created member, role permissions, password reset, teacher assignment, roster, assessment entry, submission, reviewer decision, publication and student-visible result.
4. Audit remaining mock data imports: `Courses.jsx`, `Admissions.jsx`, `Portfolios.jsx`, and `ServiceDetails.jsx` still import `mockData.js` and need source-of-truth decisions before those views can be considered production-ready.
5. Academic grading must be configured from official TTI policy; do not invent weight totals, grade bands, pass marks, resit rules or progression rules.
6. Confirm all institutional information and the logo directly with TTI. Research is a lead, not school approval.

## v7.2.8 targeted recovery patch (2026-10-08)

- Fixed the `/dashboard` role router so Super Admin and Principal accounts open the role-aware institutional dashboard instead of falling through to the legacy CMS dashboard.
- Added a protected `POST /api/academic/courses` endpoint with input validation, duplicate-code handling, and an audit event.
- Added course creation and academic-period creation forms to Academic Core. These records are prerequisites for assigning teachers and opening gradebooks.
- This is a targeted repair, not a claim that every portal is fully verified. Full frontend build and browser-driven role/workflow tests remain outstanding because dependency installation did not complete in this environment.
- Do not populate official TTI curriculum, grade bands, or assessment weights with invented values; obtain the approved institutional records first.
