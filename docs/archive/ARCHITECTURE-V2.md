# TTI Portal — Architecture v2

## What changed

This release begins the migration from the original `users`-centric model to a canonical identity model without breaking existing business tables.

### Canonical identity

- `people`: human identity/profile
- `accounts`: authentication lifecycle
- `roles`: institutional role definitions
- `permissions`: atomic capabilities
- `account_roles`: many-to-many role assignment
- `role_permissions`: capability mapping
- `account_sessions`: revocable JWT sessions
- `student_profiles`: student-specific institutional data
- `staff_profiles`: staff-specific institutional data
- `organizations`: employer/customer/partner entities
- `organization_members`: people belonging to organizations
- `person_relationships`: guardian/other person relationships

### Compatibility strategy

The legacy `users` table is retained temporarily because existing content, academic, commerce and career tables still reference `users(id)`. Existing IDs are preserved when accounts and people are migrated.

New authentication checks the canonical `accounts` + `account_roles` + `account_sessions` layer. Existing application queries can therefore be migrated domain-by-domain rather than through a dangerous all-at-once rewrite.

## Business safety changes

Customer booking requests can no longer set their own commercial amount. They enter `Pending Quote` with amount `0`. Authorized TTI staff establish the amount until the dedicated quote/contract model is implemented.

Payments remain `Pending` until a trusted payment-provider integration confirms the transaction. The API does not expose a client-controlled `Success` state.

## Validation status

- Backend JavaScript syntax checks: passed.
- Full dependency-backed server/client execution: not run in this environment because the project dependencies were not installed and package installation was unavailable.
- Production payment integration: intentionally not complete.
- Private document storage: intentionally not complete.
