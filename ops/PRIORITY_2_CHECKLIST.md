# Priority 2: Activation and conversion

Status: implemented locally; production verification remains after deployment.

## Candidate activation

- [x] Dashboard shows a server-derived readiness checklist.
- [x] Checklist uses verified contact, work preferences, location, availability and resume evidence.
- [x] Checklist is available in English and Hindi.
- [x] Empty recommendations provide clear browse, profile and alert actions.
- [x] Application cards show the real stored status timeline on mobile and desktop.

## Discovery and alerts

- [x] Candidates can save the current jobs or internships search.
- [x] Saved paths are restricted to same-site job and internship routes.
- [x] Saved searches are capped at 20 per candidate and can be reopened or removed.
- [x] Saved-search navigation is available in the candidate menu.
- [x] Candidates can control alert consent, channels, opportunity types and reminder timing.
- [x] Alert controls use the existing consent-aware job-alert backend; no duplicate delivery engine was added.
- [x] New candidate pages have English and Hindi routes and copy.

## Recruiter activation

The existing recruiter experience already provides the required Priority 2 foundations:

- [x] Draft job saving and editing.
- [x] Preview and validation before publishing.
- [x] Verification and plan checks before publication.
- [x] Per-job application pipeline and status actions.
- [x] Interview scheduling and recruiter analytics.

These flows were retained instead of introducing a competing workflow.

## Operations measurement

- [x] Reports menu contains an Activation Funnel report.
- [x] Candidate funnel: registered, profile ready, applied, progressed and hired.
- [x] Recruiter funnel: registered, verified, published, responded and hired.
- [x] Deleted and pending-deletion accounts are excluded from active funnel stages.
- [x] Admin/staff accounts are not included in candidate or recruiter registrations.
- [x] Report contains aggregate counts only and no personal fields or message content.
- [x] Last-30-day registration, application and publishing activity is shown.

## Automated verification

- [x] Backend test suite: 277 passing, 0 failing, 1 intentionally skipped.
- [x] Frontend test suite: 145 passing, 0 failing.
- [x] English/Hindi message validation and ICU parity pass.
- [x] ESLint passes.
- [x] Next.js production build passes without compile warnings.

## Production acceptance after deployment

- [ ] Candidate checklist shows the correct next action for a new account.
- [ ] A filtered job search can be saved, reopened and removed.
- [ ] A filtered internship search can be saved, reopened and removed.
- [ ] Alert preferences persist after refresh.
- [ ] Application timeline matches the admin/recruiter status history.
- [ ] Reports > Activation Funnel loads for an admin with Reports access.
- [ ] Candidate and recruiter funnel counts exclude deleted and admin accounts.
- [ ] English/Hindi switching works on both new candidate pages.
- [ ] Mobile layout is checked at 360 px and 390 px widths.
