# TTI Career & Verified Talent v5

## Product decision
The career engine is built around TTI's strongest differentiator: verified technical capability, demonstrated through projects and skills, and connected to employers.

## New structured domain
- `skills` and `portfolio_skills`: structured skills with verification state.
- `certifications` and `portfolio_certifications`: structured credentials with issuing body and verification state.
- `portfolio_verifications`: institutional verification state for a portfolio.
- `project_verifications`: institutional verification state for individual projects.
- `employment_outcomes`: measured graduate employment outcomes linked to organizations.

Legacy comma-separated portfolio fields remain for compatibility. New functionality should use the structured tables.

## Verification principle
A graduate's claim is not presented as TTI-verified unless an authorized institutional user has explicitly verified it.

Verification states: `unverified`, `verified`, `rejected`.

## API
- `GET /api/career/skills`
- `GET /api/career/certifications`
- `GET /api/career/my`
- `POST /api/career/my/skills`
- `DELETE /api/career/my/skills/:skillId`
- `POST /api/career/my/certifications`
- `POST /api/career/:id/verify`
- `POST /api/career/projects/:id/verify`
- `GET /api/career/employers`
- `GET /api/career/employment-outcomes/:studentProfileId`
- `POST /api/career/employment-outcomes`

## Deliberately excluded
No social network, messaging system, AI matching, ranking algorithm, or recommendation engine is included. Those can be evaluated later only if measurable demand exists.
