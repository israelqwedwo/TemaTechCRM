# TTI Portal v10 — "best of its kind" build

Same look as before (your original TTI design). New on top of v9:

## New features
| Feature | Who | Where |
|---|---|---|
| **Attendance** — tap Present / Late / Absent / Excused per student, one-tap "Everyone present", % attendance per student. Parents get a notification when a child is marked absent. | Teachers take it; students and parents see it | My Classes → open a class → *Attendance* tab; Home of student/parent |
| **Timetable** — weekly lessons per class (day, time, room) | Teachers/office edit; students, parents, teachers see "Today" and the whole week | My Classes → *Timetable* tab; Home |
| **Class notices & school-wide notices** | Teachers → their class; office → everyone | *Notices* tab; Admin → Messages & Backups |
| **Notifications** (bell on every dashboard) — results published, admission decisions, absences, notices | Everyone | Bell icon top-right |
| **Report card PDF** with crest, school name, signature lines, overall average | Students, parents | Report Cards → *Download PDF* (uses the browser's "Save as PDF") |
| **Bulk import** — students from a spreadsheet (CSV) with a check-before-save preview; marks from a spreadsheet | Registrar/Principal/Admin (students); teachers (marks) | Academic Office → Set up the school → Students; class → Marks |
| **Forgot password** by email link; office can also create a link by hand (WhatsApp/SMS it) | Everyone | Sign-in page → *Forgot password?*; Admin → Messages & Backups |
| **Daily automatic backups** (last 14 kept), "Back up now" and download | Super Admin | Messages & Backups |
| **Help ? button + first-sign-in welcome** with role-specific steps | Everyone | Bottom-right of every dashboard |
| **Phone layout** — dashboard menu becomes a scrolling bar; Profile/Exit move to the header | Everyone | automatic |

## Email — what you must know
The portal queues every email (reset links, welcome links, notifications) in an **outbox** (Admin → Messages & Backups). It sends them automatically once an email service is connected. Set these environment variables on the server:

```
SMTP_URL=smtps://username:password@smtp.your-provider.com
MAIL_FROM="Tema Technical Institute <no-reply@yourdomain.gh>"
APP_URL=https://portal.yourdomain.gh      # used inside links
```
Until then nothing is emailed; in-app notifications and the "create reset link" button still work. **SMS is not included** — it needs a provider contract (e.g. a Ghanaian bulk-SMS gateway); the notification code is the single place to add it.

## Demo script additions (3 minutes)
1. Teacher → *My Classes* → open **Electrical Theory & Safety** → *Attendance* → mark one student Absent → Save.
2. Switch to the **parent** (parent@tti.edu.gh) → bell shows "… was absent" → Home shows attendance bar and timetable → *Report Cards* → *Download PDF*.
3. Registrar → *Academic Office* → *Set up the school* → *Students* → upload a CSV (use "Get the template") → preview shows good/bad rows → *Add students*.
4. Super Admin → *Messages & Backups* → post a notice to the whole school → everyone's bell updates.

## Still not done (be upfront with the school)
- SMS sending (needs a provider).
- Timetable clash detection (two classes in one room/time are allowed).
- Fee/payment handling (deliberately excluded by the school).
- Independent security review before real student data goes in.
