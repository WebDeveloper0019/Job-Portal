# Priority 4 — Hiring Outcome Closure

## Delivered

- Recruiters close hiring with one structured outcome instead of silently closing a job.
- A filled position requires selection of an eligible hired application.
- Only still-open applications are finalized; existing terminal outcomes and withdrawals are preserved.
- The closure transaction updates the job and affected applications together.
- Repeated closure requests are idempotent and do not duplicate candidate notifications.
- Individual rejection actions require a candidate-safe reason.
- Optional candidate messages and private recruiter notes are stored separately.
- Private recruiter notes are excluded from candidate application responses.
- Candidate outcomes display in English and Hindi.
- Outcome notifications use the versioned English/Hindi notification catalogue.
- Marketplace Health reports filled jobs, closures without hires, informed applicants, unresolved closed-job applications and average time to hire.

## Safety rules

- Applications are never rejected because time passed.
- Job closure requires explicit recruiter confirmation.
- A withdrawn or rejected candidate cannot be selected as hired.
- The normal application state machine remains enforced before a candidate can be hired.
- Existing job, application, notification and audit-compatible timeline records remain the source of truth.
- No AI model or new paid service is used.

## Production acceptance

1. Close a test job as filled and verify the selected candidate becomes hired.
2. Verify all other still-open applications receive one final outcome and one notification.
3. Repeat the closure request and verify no duplicate notifications are created.
4. Close a second test job without hiring and verify existing withdrawn/rejected applications are unchanged.
5. Reject one application with a structured reason and private note; verify the private note is absent from the candidate API and UI.
6. Verify the candidate outcome in English and Hindi.
7. Open Reports > Marketplace Health and confirm the outcome totals and waiting-after-closure value.
