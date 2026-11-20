# Priority 5 — Verified Offer and Joining Outcomes

## Delivered

- Recruiters record an employment offer only after the interview stage.
- The joining date, candidate-visible message and private recruiter note are stored separately.
- Candidates can accept, decline or report incorrect offer details in English or Hindi.
- Candidates and recruiters confirm joining independently.
- A hire becomes verified only when both sides record that the candidate joined.
- Conflicting answers become disputed instead of silently replacing either answer.
- Offer, response and joining actions append immutable-style history events.
- Candidate API responses exclude private recruiter notes and actor identifiers.
- Marketplace Health reports offers, acceptances, verified hires, did-not-join outcomes and disputes.
- Admins receive a dispute review queue without private notes or candidate contact information.

## Safety rules

- Neither account is automatically penalized for declining, not joining or reporting a mismatch.
- Existing offer history cannot be overwritten after candidate response.
- A withdrawn or rejected application cannot receive an offer.
- Joining dates are bounded to the next 12 months.
- No offer document, digital signature, payroll data, AI model or paid service is introduced.

## Production acceptance

1. Record an offer for an interviewed test candidate and verify the candidate receives one notification.
2. Accept the offer as the candidate and confirm that the recruiter sees the response.
3. Confirm joining from one side only and verify the result remains pending confirmation.
4. Confirm joining from both sides and verify the result becomes a verified hire.
5. Record conflicting answers and verify the result becomes disputed and appears in Marketplace Health.
6. Verify private recruiter notes are absent from candidate application API responses.
7. Verify all candidate copy and actions in English and Hindi at mobile widths.
