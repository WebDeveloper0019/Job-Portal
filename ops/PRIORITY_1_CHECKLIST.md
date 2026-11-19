# Priority 1 release-readiness checklist

This checklist distinguishes implemented safeguards from production evidence.
A checked engineering item means the code and automated checks exist. The
release is not considered production-proven until every activation item is
completed on the VPS.

## Engineering safeguards implemented

- [x] Backend and frontend tests, lint, translation validation, production
  build and public browser smoke tests run in CI.
- [x] MongoDB-backed integration tests run against MongoDB 8 in CI.
- [x] Dependency updates are proposed automatically; audit results are visible
  without pretending that existing upstream advisories have been fixed.
- [x] Critical workers report successes, failures and stale execution state.
- [x] MongoDB, Valkey and ClamAV health is visible to Supreme Admin.
- [x] Repeated 5xx failures are deduplicated into persistent, redacted
  operational incidents with request and release identifiers.
- [x] Operational Health and Production Incidents are restricted to Supreme
  Admin.
- [x] Core candidate, recruiter, contact and application forms show inline
  validation and focus the first invalid field.
- [x] Database backups are encrypted before storage and support a separate,
  least-privilege R2 backup bucket.
- [x] Restore drills are restricted to a unique temporary database and clean
  it up after verification.
- [x] Deployment smoke checks and a controlled rollback procedure are
  documented.

## Production activation required

- [ ] Create a private R2 backup bucket and a token restricted only to it.
- [ ] Configure `R2_BACKUP_BUCKET`, `R2_BACKUP_ACCESS_KEY_ID` and
  `R2_BACKUP_SECRET_ACCESS_KEY` in the backend production environment.
- [ ] Create `/etc/kitchenjobs/backup-password` and protect it with mode 600.
- [ ] Install and enable `kitchenjobs-backup.timer`; confirm one encrypted
  off-server backup exists.
- [ ] Run one restore drill and record its date, duration and verified
  collection count.
- [ ] Deploy through `PRODUCTION_RUNBOOK.md`, including `npm run db:indexes`.
- [ ] Confirm Operational Health displays the deployed Git revision and all
  required checks are healthy.
- [ ] Confirm Production Incidents loads for Supreme Admin and is denied to
  other roles.
- [ ] Complete the production smoke script after restart.
- [ ] Observe readiness, PM2 restart counts, 5xx incidents, payment callbacks,
  email delivery and worker freshness for 24 hours.

Only after the production activation section is complete should Priority 1 be
marked production-proven.
