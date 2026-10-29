# Security baseline

## Before production

- Set a strong `JWT_SECRET` (32+ characters; preferably a cryptographically random value).
- Set an explicit `CORS_ORIGIN` instead of relying on the development default.
- Run the API behind HTTPS.
- Put the database outside the public web root and back it up.
- Review `/api/audit` and `/api/audit/security-events` access carefully.
- Replace the pending payment record flow with a real payment-provider integration before accepting money.
- Move sensitive admissions documents/resumes/blueprints to private object storage with authenticated download endpoints. The current base64 image uploader is intentionally limited to CMS images.
- Rotate all seeded/demo passwords and remove demo accounts before production.

## Identity foundation (v2)

The v2 migration introduces `people`, `accounts`, `roles`, `permissions`, `account_roles`, `role_permissions`, `account_sessions`, student/staff profiles, organizations, organization membership, and person relationships. Legacy `users` remains temporarily for compatibility with existing business tables; authentication now validates the canonical account/session layer.

JWT sessions are short-lived by default (30 minutes) and are revocable through the session table. A real production deployment should add a refresh-token flow only when the operational requirement is clear; do not make access tokens long-lived simply for convenience.

## Commercial safety

Customer service requests no longer accept a customer-supplied price. They enter `Pending Quote` with amount `0`; an authorized TTI operator establishes the commercial amount. A future quote/contract model should replace the amount field entirely for production commerce.
