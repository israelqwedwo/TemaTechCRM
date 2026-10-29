# TTI Portal v7.1 — Members, Roles & Teacher Gradebook

## Role model
- `Teacher` is now a first-class institutional role.
- `Instructor` remains supported as a legacy/compatible role.
- Both roles can access the academic gradebook.
- Academic teacher lists and assignments include both roles.

## Admin-created members
Super Admin, Principal, and Registrar can create a member directly from **Members & Roles**.
The form creates:
- legacy user record
- canonical person/account identity
- canonical role assignment
- student/staff profile where applicable
- approved + active access

A newly created member can sign in immediately. A non-Super Admin cannot create another Super Admin.

## Teacher workflow
Teacher/Instructor -> Academic Gradebook -> assigned course -> create assessment -> enter scores -> submit for review.

The server enforces that a teacher can only access gradebooks assigned to that account.

## Existing accounts
Existing `Instructor` accounts continue to work. Administrators can change an account to `Teacher` from the Members & Roles screen.
