# Pitch walkthrough (about 10 minutes)

Do this once before the meeting, on a fresh copy, so nothing is empty on the day.

## Set up (Registrar → Academic Administration)
1. Create a **programme** and a couple of **courses** (use real TTI names, or clearly mark them "Sample").
2. Create an **academic period** and set it **Active**.
3. Create a **grading rule** (bands) for the programme, mark it active.
4. Assign the demo Teacher to a course for the period.

## The story
1. **Public site** – home, news, programmes, admissions info. Note: contact details come from Site Settings, nothing invented.
2. **Customer applies** (customer@…) → *Apply to TTI* → choose programme → submit.
3. **Registrar approves** (registrar@…) → Admissions → Interview → Approve. The applicant becomes a Student with a student number and is enrolled automatically.
4. **Teacher** (teacher@…) → Academic → gradebook: add assessments (weights total 100), enter marks (or mark absent), submit.
5. **Registrar** reviews → approves → publishes. Show *Reopen with a reason* for corrections.
6. **Student** (the new student) → *My Report Cards*: per-course scores, total, grade from the grading rule.
7. **Parent** – Principal → Users & Access → *Parent links*: link parent to student. Parent sees only that child's report cards.
8. **Blogging** – Student → Request blog access. Principal → Moderation → approve. Student writes an article with a cover image; it waits in Moderation; Principal publishes; it appears on the public blog.
9. **Recruiter** (recruiter@…) → post job → students apply → recruiter sees applicants, shortlists, closes the job.
10. **Principal console** – Website Content (pages/news/images), Site Settings, Users (pending approvals, roles, suspend, trash), **Audit Log** (every action above is recorded).

## Questions to expect
- *Is it secure?* Hashed passwords, revocable 30‑min sessions, role checks on every API route, rate limits, sanitised content, audit trail.
- *Who can do what?* Principal/Super Admin everything; Registrar users (not leadership), admissions, academics; Teachers only their own classes; Parents only linked children.
- *What's not done?* Online fee payments, SMS/email notifications, transcript PDFs – listed as phase 2.


---
## v10 additions
See `CHANGES-V10.md` for the attendance, timetable, notices, notifications, report-card PDF, bulk import, password reset, backup and help-guide demo steps.
