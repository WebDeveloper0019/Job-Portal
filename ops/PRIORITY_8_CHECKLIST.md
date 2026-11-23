# Priority 8 — Marketplace growth, discovery and retention

## Product behaviour

- [ ] An active job or internship can be opened and applied to.
- [ ] A closed or expired approved opportunity renders a branded archive page.
- [ ] Archived pages clearly state that applications are closed.
- [ ] Archived pages link to active, similar opportunities.
- [ ] Archived pages do not expose screening questions or private application data.
- [ ] Rejected, flagged, suspended, draft and paused opportunities do not receive archive pages.

## Search safety

- [ ] Active detail pages contain valid `JobPosting` structured data.
- [ ] Archived pages contain no `JobPosting` structured data.
- [ ] Archived pages emit `noindex, follow`.
- [ ] Active opportunities are present in the sitemap; archived opportunities are absent.
- [ ] Indexing API notifications use the canonical `/en/jobs/...` or `/en/internships/...` URL.
- [ ] Publishing sends `URL_UPDATED`; closure and expiry send `URL_DELETED`.
- [ ] Arbitrary filter combinations remain `noindex, follow`.
- [ ] Curated role/location landing pages are indexed only when they have useful live inventory.

## Production configuration

- [ ] `PUBLIC_SITE_URL=https://kitchenjobs.in`
- [ ] `PUBLIC_DEFAULT_LOCALE=en`
- [ ] Google Indexing API credentials are configured.
- [ ] The service-account email is an owner of the Search Console property.
- [ ] Search Console Job Posting enhancement reports contain no critical errors.

## Operations and privacy

- [ ] Marketplace Health shows the 30-day application-to-joining funnel.
- [ ] Marketplace Health shows Indexing API submitted, failed and skipped counts.
- [ ] Marketplace Health shows aggregate saved-search and job-alert engagement.
- [ ] Failed deliveries show an operational error without credentials or candidate data.
- [ ] Indexing audit records expire automatically after 180 days.
- [ ] Funnel reporting remains aggregate and excludes candidate identity and private notes.

## Verification

- [ ] Backend tests pass.
- [ ] Frontend tests, lint and localization checks pass.
- [ ] Production frontend build passes.
- [ ] Rich Results Test validates one active job and one active internship.
- [ ] URL Inspection confirms canonical selection for an active opportunity.
- [ ] A production expiry test removes the URL from Google Jobs while keeping the archive page useful.
