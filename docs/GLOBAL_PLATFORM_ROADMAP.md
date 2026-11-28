# Global Alumni Platform — Product Roadmap

This roadmap uses publicly documented capabilities of established alumni/community platforms as product references. It is an original implementation plan for AlumniConnect, not a copy of any vendor's proprietary product or code.

## Product direction

Build a secure, responsive, institution-branded alumni network that supports lifelong engagement across countries, graduating cohorts, industries, and professional communities.

## Benchmark set and product patterns

| Platform | Product pattern to learn from |
|---|---|
| Almabase | Connected alumni engagement, events, communications, fundraising workflows, and CRM synchronization |
| Hivebrite | Global communities, searchable member discovery, subcommunities/chapters, forums, direct messaging, mentoring |
| Graduway (Gravyty) | Structured and short-form mentoring, career networking, branded alumni community |
| PeopleGrove | Student-to-alumni mentoring, career pathways, structured programs and outcomes |
| 360Alumni | Location-aware alumni discovery, saved searches, groups, mentoring and career networking |
| ToucanTech | Unified alumni records, communications, events, jobs and fundraising |
| EverTrue | Advancement and donor intelligence alongside an existing CRM |
| GiveCampus | Giving campaigns and event-to-donation workflows |
| WildApricot | Membership management, directories, groups and forums |
| Encoura Encompass | Broader constituent engagement across an institutional ecosystem |

## Existing baseline discovered in the repository

The current main branch already documents and implements:
- Authentication, password reset, roles, and MySQL-backed sessions
- Alumni profiles, directory search/filters, card/table views, pagination and PDF/CSV exports
- Mentorship opt-in and email-based requests
- Alumni job board
- Events and RSVP
- Admin dashboard, charts, announcements and profile success stories
- Dark mode and responsive styles
- Automatic schema migration for jobs, announcements and alumni mentor/story flags

Important integration note: a separate local working copy was discussed that contains Socket.IO private-chat code. That code is not present in the current GitHub main branch as inspected on 2026-11-28. Reconcile the local and GitHub versions before merging chat work; do not overwrite either version blindly.

## Proposed feature roadmap

### Phase 1 — Trust, identity, and core community
- Profile privacy controls: choose which profile fields are visible to signed-in members and which remain private
- Account settings: change password, notification preferences, deactivate account request
- Alumni verification workflow: pending/verified/rejected states, admin review, audit trail
- Better directory filters: country, city, industry, skills, graduation year, mentor availability
- Private member-to-member messaging with conversation history, unread counts, blocking/reporting, and authorization checks
- Notification inbox for messages, mentorship, job posts, and event updates
- Security hardening: CSRF protection for state-changing forms, rate limits for authentication and sensitive endpoints, secure session configuration, input validation, safe upload handling, security headers, and dependency audit

### Phase 2 — Global communities and career outcomes
- Regional chapters and interest/industry groups with chapter admins
- Group discussions and moderated posts
- Mentorship requests stored as records with statuses (pending, accepted, declined, completed), not email-only
- Job board improvements: closing dates, status, application links, employer/alumni contact privacy, saved jobs and alerts
- Event improvements: capacity, waitlist, registration close date, attendee export, check-in and calendar links
- Location-aware directory and optional map view (only after users opt in to share location)
- Searchable alumni businesses and professional services directory

### Phase 3 — Advancement and intelligence
- Donation campaigns with campaign goals, progress, pledges and receipts
- Integrate payments through a reputable payment provider; never store raw card data
- Engagement analytics: active members, profile completeness, chapter activity, mentor outcomes, event attendance, job outcomes and donations
- Email templates, segmentation, notification preferences and unsubscribe handling
- Import/export tools with validation, duplicate detection and admin audit logs
- Optional CRM/SIS integration through documented APIs and explicit field mapping

### Phase 4 — Production readiness
- Automated tests for routes, authorization, migrations and critical workflows
- Accessibility checks (keyboard navigation, focus states, labels, contrast)
- Performance: pagination, indexes, query review, caching only where safe
- Deployment configuration, backups, restore procedure, monitoring and error reporting
- Privacy policy, terms, retention policy, data export and account deletion workflows
- Mobile-first QA and cross-browser testing

## Engineering principles

1. Preserve the existing Express + EJS + MySQL stack for this project unless a measured need justifies a migration.
2. Make database changes additive and idempotent through migrations; back up data before schema changes.
3. Keep secrets out of Git. Commit only a sanitized `.env.example`.
4. Enforce authorization on the server for every read/write; hiding a button is not authorization.
5. Use parameterized SQL, validate input, escape rendered content, and limit uploads.
6. Do not expose private contact details or precise location by default.
7. Build features in small commits on this feature branch; run tests and a manual acceptance checklist before proposing a merge.
8. Do not claim a feature is complete until its backend, UI, database migration, authorization, and tests are implemented.

## Acceptance checklist for each feature

- [ ] Migration works on a fresh database and an existing database
- [ ] Route validates input and handles missing/invalid records
- [ ] Authentication and authorization are enforced server-side
- [ ] UI is responsive and keyboard accessible
- [ ] Errors are logged without exposing secrets or stack traces to users
- [ ] Automated or documented manual tests pass
- [ ] README and `.env.example` are updated if needed

## Research references

- Almabase, “Best Alumni Management Software in 2026”: https://www.almabase.com/blog/alumni-management-software-platforms
- Almabase, “Best Alumni Community Platforms in 2026”: https://www.almabase.com/blog/alumni-community-platforms
- Hivebrite, “Alumni Management & Engagement Software”: https://hivebrite.io/alumni-management-software/
