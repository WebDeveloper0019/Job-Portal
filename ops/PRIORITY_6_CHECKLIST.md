# Priority 6 — Trust and Safety release checklist

## Before deployment

- Run the full backend and frontend test suites.
- Run frontend lint, translation validation and production build.
- Confirm the private R2 bucket accepts trust-safety evidence uploads.
- Confirm ClamAV is healthy; evidence uploads fail closed when scanning is unavailable.

## Smoke test

1. Open a live job as a signed-in candidate and submit a report with a small screenshot.
2. Confirm the report appears in **Admin → Support → Complaints** with the evidence snapshot.
3. Confirm the evidence link is signed, private and expires after five minutes.
4. Review a safe listing and confirm risk level is low.
5. Create a test draft containing “pay registration fee” and confirm admin sees a critical finding.
6. Record a warning and confirm the admin audit timeline is updated.
7. Hide a test job and confirm it disappears from public search.
8. Apply a temporary posting restriction and confirm new publishing is rejected while drafts remain accessible.
9. Resolve a test case and submit an appeal from the affected account.
10. Confirm the admin who made the original decision cannot review that appeal.

## Safety invariants

- A user report never causes automatic punishment.
- Automated findings prioritize human review only.
- Evidence is private and never returned from public job APIs.
- Every enforcement action requires confirmation, a reason and an admin audit entry.
- Appeals preserve the original decision history.
- Public verification badges never claim that KitchenJobs guarantees an employer.
