# Priority 3 — Recruiter Responsiveness and Marketplace Trust

## Delivered

- First-response timestamps are recorded when a recruiter advances an application.
- Historical applications remain measurable through their existing status timeline.
- Recruiter dashboard shows unanswered applications ordered by waiting time.
- Recruiter dashboard shows active jobs expiring within seven days.
- Internal 24-hour and 48-hour response reminders run through the existing notification system.
- Candidates receive honest English/Hindi guidance when an application remains unanswered for 48 hours.
- Admin Marketplace Health reports aggregate response rate, waiting queues, job expiry and stale-job worker lag.
- Admin reporting excludes candidate names, contacts, messages and document content.

## Operating rules

- Waiting time is guidance, not a promised recruiter response time.
- No application is automatically rejected because a recruiter is slow.
- No email, WhatsApp, AI model or paid service is required for response reminders.
- Existing job close and expiry flows remain the source of truth.

## Production checks

1. Confirm `recruiter-response-reminders` appears healthy in Operational Health after its first scheduled run.
2. Open a recruiter dashboard with an application older than 24 hours and verify the attention queue.
3. Change an application status and confirm it leaves the unanswered queue.
4. Open `/kj-ops-console/reports/marketplace-health` with an admin that has Reports access.
5. Confirm an application older than 48 hours shows neutral candidate guidance in English and Hindi.
