# Rebuild validation

## Changes

| Area | Implementation |
| --- | --- |
| Accounts | Sanctum browser sessions, patient-only registration, reset links, name updates and password changes. The admin account is provisioned from a trusted shell. |
| Access | Role guards for staff and patients, patient ownership checks, dentist appointment and patient scopes, non-cacheable private responses. |
| Data | Additive patient account and dentist assignment migrations. Historical appointments and patient records are preserved and remain unassigned until reviewed. |
| Appointments | Dentist selection and assignment, patient dashboard and change requests. The booking lock and confirmation state remain authoritative on the server. |
| Administration | Real counts, staff account filter and pagination, suspension and reactivation, shared clinic settings and appointments. |
| UX | Forest-green and sage homepage, booking shortcut, service and dentist pages, opening hours, FAQs, placeholder legal notices, 404 and unauthorized pages. |
| Release | GitHub Actions, Netlify rewrites and SPA fallback, Railway Docker and migration configuration, OpenAPI subset, README and nine genuine screenshots. |

## Local results

| Check | Result |
| --- | --- |
| Laravel with SQLite | 22 passed, 1 skipped, 224 assertions |
| Laravel with MariaDB 10.11.16 | 23 passed, 234 assertions |
| Concurrent reservation | Two separate database connections contended for one slot. One booked and the other returned HTTP 409. Exactly one appointment was written. |
| Vitest and React Testing Library | 2 passed |
| Playwright | 4 passed, covering public navigation, patient registration and booking, reschedule request persistence, dentist calendar access and admin account controls |
| Responsive homepage | No horizontal overflow at 360, 390, 768, 1024, 1440 and 1920 CSS pixels in Chromium |
| Frontend lint, production build and Netlify rule generation | Passed |
| Initial Vite assets | 90.47 kB gzip JavaScript and 16.55 kB gzip CSS in the entry chunks, excluding lazy route chunks, fonts and images |
| Lighthouse 13.8, local production homepage, mobile mode | Performance 98, accessibility 100, best practices 100, SEO 100. LCP 2.3 s, CLS 0, total blocking time 10 ms. |
| Composer/NPM advisories | Composer identified Laravel Pint 1.32.1. Upgrading to 1.32.2 cleared the advisory. npm's installation audit found zero advisories. |

Playwright screenshots use a new SQLite database and fictional accounts on each run. The images under `docs/screenshots` total less than 1 MB.

## Remaining release work

- The dentist assignment and authorization model is multi-user, while scheduling still uses one shared calendar and capacity. Separate practitioner hours and leave, service eligibility, parallel capacity, and a monthly calendar are pending. The existing appointment status model is unchanged.
- In-app notifications, complete clinic configuration, and extended administrative workflows remain pending. The OpenAPI document covers a subset of the API.
- Local database testing used MariaDB. The [MySQL 8.4 job](https://github.com/abouarchedev/DENTAL_BOOKING_PROJECT/actions/runs/49193497350) passed on GitHub Actions. The Railway Docker build, external production mailbox and actual Netlify-to-Railway cookie flow require deployed infrastructure.
- Browser tests cover representative workflows and homepage widths. The Lighthouse result covers one local homepage run. A full WCAG audit, deployment smoke tests and broader E2E coverage remain pending.
- Before production, follow the [deployment guide](deployment.md), confirm approved clinician names and image usage rights, provide the clinic's contact and legal information, and assign verified dentists to historical visits that need practitioner access.
