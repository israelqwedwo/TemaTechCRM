# TTI Portal V6 — Integrated Student Journey

## Goal
Connect the existing identity, academic, trade-services, and career foundations into one student journey without inventing TTI-specific grading or fee rules.

## Student journey

Applicant → Admission → Student → Programme/Enrollment → Assessments/Results → Supervised Trade Work → Verified Skills/Projects → Graduate → Employment Outcome.

## What changed

- Added `service_assignment_students` so supervised commercial work can be linked to actual student profiles.
- Service assignment API accepts `student_profile_ids` and records the participating students.
- Added `/api/journey/my` for students and graduates.
- Added `/api/journey/students/:studentProfileId` for authorized academic/workshop staff.
- Added an integrated **My TTI Journey** view to the student/graduate dashboard.
- The journey view shows admission state, programme, academic results, supervised trade projects, verified skills/projects, and employment outcomes.

## Deliberately not implemented

- No grading formula was invented.
- No school-fee system was added.
- No AI/algorithmic candidate ranking was added.
- No unrestricted messaging was added.

Those require either institutional rules or a separate product decision.

## Validation

Backend route files and server registration were syntax-checked. The V6 SQLite schema initializes successfully. A full frontend build still requires installing the project's npm dependencies in an environment with the required packages available.
