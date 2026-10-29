# V8 – pitch readiness release

## Fixed (bugs / security)
- Rate limiters shared one counter per IP, so normal browsing could lock out sign-ups. Each limiter now has its own store.
- Missing role rows meant approved Teachers/Registrars etc. could end up with no permissions; repaired by migration.
- Image uploads over ~1.5 MB failed (413). Upload endpoint now accepts 8 MB bodies; 5 MB image limit enforced.
- Stored‑XSS: all CMS/user HTML is sanitised on save (server) and on display (DOMPurify).
- Public portfolio list leaked student email/phone; now only employers/admins can see contact details.
- Duplicate job applications, unrestricted applying (any role), closed jobs still public – fixed.
- Students could be given weights over 100%; gradebooks could be submitted incomplete – now validated.
- Settings endpoint accepted arbitrary keys; now a validated whitelist.
- Public CRM lead form was unthrottled and let the client choose the status; fixed.
- Service worker served stale pages forever; now network-first and never caches the API.
- Expired sessions left the UI half-broken; any 401 now signs the user out cleanly.
- Several JS errors (`PostForm` undefined in instructor news, fake partnership form, `alert()` everywhere).
- Fabricated fallback contact details on recruiter candidate cards removed.

## Added
- **Admin Console** (Super Admin / Principal; Registrar gets a limited version): Users & Access (approve/reject sign-ups, roles with hierarchy rules, suspend, reset password, trash, parent–student links), Website Content (articles with cover image upload, pages, categories), Moderation (blog access requests, article review, comments), Site Settings (identity + public contact details), Audit Log.
- Student **report cards** per semester; parent view of linked children; registrar can reopen a published gradebook with a recorded reason.
- Real **admission application** (programme + document) with locked final decisions, rejection reasons, automatic enrolment and Student promotion.
- Recruiters can **edit, close/reopen and delete** jobs, see applicants and move them through stages.
- Blog access request flow (replaces the ticket hack); non‑trusted authors are reviewed before publishing.
- Production safety: helmet headers, SPA + upload serving, JSON 404s, no demo accounts in production, `.env.example`.

## Known limits (phase 2)
Online payments, email/SMS notifications, transcripts as PDF, per-programme timetables, large-scale file storage (uploads are on local disk).
