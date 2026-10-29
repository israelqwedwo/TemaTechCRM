# Trade Services v4

The commercial workflow is now modeled as:

`Service Request -> Quote -> Customer Decision -> Contract -> Payment Confirmation -> Assignment -> Work -> Inspection -> Completion`

## Why this replaces the old booking model

The legacy `bookings` table remains for compatibility, but new commercial work should use the new service domain. A booking previously combined request details, price, assignment and status into one record. That made it impossible to distinguish a customer request from a school-approved commercial commitment.

## New entities

- `service_catalog`: TTI's published technical services.
- `service_requests`: the customer's request and job requirements.
- `service_quotes`: the school's commercial offer.
- `service_contracts`: the approved commercial commitment.
- `service_assignments`: instructor/team allocation.
- `service_updates`: controlled work-progress history.
- `service_inspections`: completion-quality decision.

## State model

Request:

`submitted -> quoted -> contracted -> completed`

or `submitted/quoted -> cancelled`.

Contract:

`awaiting_payment -> paid -> assigned -> in_progress -> inspection_pending -> completed`

A failed inspection returns the contract to `in_progress`.

## Security decisions

- Customers cannot set the commercial amount.
- Customers can only view and decide on their own quotes.
- Staff/instructors need the `services.manage` permission to manage commercial work.
- Attachments must be owned by the requesting account before they can be attached to a service request.
- Every commercial state-changing action is audited.

## Payment boundary

`payment-confirmed` is an internal operational transition for the current release. It is **not** a substitute for a real payment-provider webhook. A production payment integration must independently verify the provider transaction before moving a contract to `paid`.
