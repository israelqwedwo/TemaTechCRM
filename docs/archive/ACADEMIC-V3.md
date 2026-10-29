# Academic Core v3

This release introduces the academic domain foundation without replacing the existing CMS/report-card UI.

## New domain entities

- `academic_programs` — institution program catalogue.
- `academic_periods` — academic-year/term boundaries.
- `academic_courses` — structured courses/modules under a program.
- `student_enrollments` — a student's enrollment in a program for an academic period.
- `course_enrollments` — courses attached to a student enrollment.
- `assessments` — assessment definitions for a course and period.
- `assessment_results` — immutable-in-concept score records with the entering account and timestamps.
- `student_status_history` — lifecycle/status history for students.

## Admission integration

The existing `admissions_applications` table remains compatible, but now carries:

- `applicant_person_id`
- `program_id`
- `reviewed_by`
- `reviewed_at`
- `decision_note`

When an authorized registrar/principal/super-admin changes an application to `Approved`, the system creates the student's academic profile (when necessary) and an enrollment in the active academic period, if a matching program and applicant identity exist.

## API

- `GET /api/academic/programs`
- `GET /api/academic/programs/:id`
- `GET /api/academic/periods`
- `POST /api/academic/periods`
- `GET /api/academic/my`
- `GET /api/academic/students/:studentId`
- `POST /api/academic/enrollments`

## Deliberately not implemented yet

- detailed TTI curriculum/course catalogue
- grading formula and GPA calculation rules
- attendance calculation engine
- transcript generation
- graduation clearance
- timetable/scheduling

Those require institutional rules that are not defined in the supplied specification. The schema provides the correct extension points without inventing policy.
