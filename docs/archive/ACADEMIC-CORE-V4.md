# TTI Academic Core v4

This release moves the student academic experience away from hardcoded demo curriculum and legacy report-card rows into a structured academic workflow.

## Workflow

Academic Administration -> Programme/Course -> Structured Curriculum -> Teacher Assignment -> Gradebook -> Submit -> Registrar Review -> Approve -> Publish -> Student Report Card

## New data model

- `academic_curriculum_items`
- `course_teaching_assignments`
- `academic_grading_rules`
- `gradebook_sets`

Existing academic tables remain in place for compatibility.

## Security rules

- Instructors can only access gradebooks assigned to their account.
- Scores are limited to the assigned course, period, programme roster and assessment maximum.
- Submitted gradebooks are locked for editing.
- Registrar/Principal/Super Admin accounts perform review and publication.
- Grade entry/update is written to the existing audit log with old/new values.
- Students only receive published results.

## Grading policy

No TTI grading formula is invented in this release. The grading rule is stored as structured configuration and must be populated from TTI's official grading policy before activation.

## Important migration note

The legacy `report_cards` table is retained for compatibility but is no longer the source of truth for the student report-card UI.
