# TTI Portal v7.2.6 — Recovery Fixes

This recovery package is based on v7.2.5. It is a targeted repair build, not a fully verified production release.

## Changes in this package
- Restored the Vite root `index.html` entry point that was missing from the prior archive.
- Fixed profile-name splitting so names are separated on whitespace correctly.
- Added optional phone capture to administrator-created member accounts and persists it to the linked person record.
- Added an administrator password-reset API for Super Admin, Principal, and Registrar. It hashes a temporary password and revokes the target user's active sessions. Admins should deliver temporary passwords privately; users should change them after signing in.
- Added password-reset and soft-delete actions to the User Accounts directory. Delete is only shown for Super Admin and Principal, consistent with the API's permissions. Self-deletion is blocked.

## Validation status
- JavaScript syntax checks passed for server routes, database module, and API client.
- ZIP integrity check passed.
- A full Vite build and end-to-end HTTP/browser tests could not be completed in this environment because the required npm packages were unavailable and dependency installation could not complete. Do not treat the academic assessment/score/review workflow as verified until those live tests pass.

## Local setup
1. Extract the archive.
2. Open the extracted `tti_recovery_v725` directory in a terminal.
3. Run `npm install`.
4. Set a strong `JWT_SECRET` before production use.
5. Run `npm run dev` for local development.
