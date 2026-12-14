# Dental Booking rebuild

## Baseline

The rebuild started from `c6990c5` with a clean working tree. The existing React application has a public booking flow, a service catalog and staff dashboards. Laravel already uses Sanctum, Eloquent, request validation, status history and a schedule lock within the booking transaction.

The schema currently supports dentist and secretary accounts. The schedule lock picks the first dentist, and appointments have no independent dentist assignment. Existing staff routes expose clinic-wide data, so adding dentist accounts before scoping those routes would expose unrelated records. Public booking identifies existing patient records by name and phone. Account registration must never use those fields alone to claim historic appointments. The browser expects relative API and Sanctum URLs for cookie-based sessions.

## Implementation sequence

1. Establish isolated development and production build paths. Preserve migrations and appointment history.
2. Add account registration, password recovery and ownership boundaries. Add migration and authorization coverage before exposing new roles.
3. Add dentist assignment, service eligibility and scheduling. Extend the existing transaction boundary to serialize changes to the relevant dentist schedule and test collisions on MySQL.
4. Rebuild the public navigation and booking experience around the reference and existing clinic assets. Connect all public pages to real clinic data or clearly labeled demonstration content.
5. Add patient and dentist portals and extend administration. Scope every query and write to its authorized actor.
6. Verify the complete workflow on MySQL and in a browser. Capture genuine screenshots with synthetic data, complete the API and deployment documentation, then publish the validated branch.

## Release gates

Do not link legacy appointments to an account without verified ownership. Use fresh migrations only on disposable test databases. Review existing staff compatibility and confirm actual clinic contact, profiles and legal copy before publication. Record measured test, build and accessibility results before reporting production readiness.

## Implemented scope

- The public site has a booking entry card, service and dentist details, opening hours, FAQs, and draft legal pages. Existing clinic photography was reused.
- Patient registration, session auth, recovery, profile changes and appointment change requests are connected to Laravel. Staff retain approval of rescheduling and cancellation requests.
- New appointments are assigned to an active dentist. Dentist-facing reads and consultation changes are scoped to assignments. Historic appointments stay available to administrators and receptionists until a verified assignment is recorded.
- The administrator can view live clinic statistics, operate staff workflows and suspend or reactivate non-admin accounts. Provisioning the first administrator requires a trusted shell.
- The existing schedule lock still serializes a single clinic calendar. Practitioner-specific hours, parallel chairs, service eligibility, a monthly calendar, in-app notifications and richer administrator settings remain open. Existing status values and historic records are preserved.
