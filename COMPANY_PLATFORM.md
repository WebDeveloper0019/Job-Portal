# Company platform

KitchenJobs uses one company architecture with two recruiter experiences.

## Account modes

- `normal`: company and owner membership are created automatically from the existing recruiter onboarding. The UI remains a simple Internshala-style recruiter experience.
- `enterprise`: the same company record enables multiple recruiter roles, shared company entitlements, outlets, company-wide jobs, ATS, applications and interviews.
- `agency`: reserved account mode for explicit client authorization workflows; agency accounts must never impersonate a hiring company.

Recruiters switch modes and manage their company from `/recruiter/company`.

## Ownership

- `Company` is the source of truth for public organization data and verification state.
- `CompanyMembership` links recruiter users to companies with roles and status.
- `CompanyLocation` represents a head office, branch or hospitality outlet.
- `Job.companyId` is canonical ownership; the embedded `Job.company` remains a historical/display snapshot.
- A recruiter may belong to more than one company and select an active workspace.

## Publishing flow

1. Recruiter saves a draft or submits a job.
2. Submission validates company verification, limits and credits atomically.
3. Submitted jobs use `status=draft` and `moderationStatus=pending`.
4. Admin activation sets `status=active`, `moderationStatus=approved` and `publishedAt`.
5. Public queries only expose active, approved jobs.

## Existing-data migration

Deploy the code, back up the database, then run the idempotent migration once:

```powershell
cd kitchenjobs-backend
npm run migrate:companies
```

The migration creates/synchronizes one company and owner membership per existing recruiter, creates the headquarters outlet where possible, links legacy jobs through `companyId`, preserves job company snapshots and recomputes active-job metrics.

Do not run the migration against production without the normal database backup and release approval process.

## Main APIs

Public:

- `GET /api/v1/companies`
- `GET /api/v1/companies/public/:slug`
- `GET /api/v1/companies/public/:slug/jobs` (filters and pagination)
- `GET /api/v1/companies/public/:slug/locations/:locationId`
- `GET /api/v1/companies/public/:slug/reviews`
- `GET /api/v1/companies/public/:slug/salary-insights`
- `GET /api/v1/companies/public/:slug/similar`

Candidate (authenticated):

- `GET|POST|DELETE /api/v1/companies/public/:slug/follow`
- `POST /api/v1/companies/public/:slug/reviews`

Recruiter/enterprise:

- `GET /api/v1/companies/mine`
- `POST /api/v1/companies/:companyId/activate`
- `PATCH /api/v1/companies/:companyId`
- `GET|POST /api/v1/companies/:companyId/members`
- `PATCH /api/v1/companies/:companyId/members/:membershipId`
- `POST /api/v1/companies/invitations/:membershipId/accept`
- `GET|POST /api/v1/companies/:companyId/locations`
- `PATCH /api/v1/companies/:companyId/locations/:locationId`
- `POST /api/v1/companies/:companyId/cover-image`
- `POST /api/v1/companies/:companyId/media`

Admin moderation:

- `GET /api/v1/admin/company-content`
- `PATCH /api/v1/admin/company-content/reviews/:reviewId`
- `PATCH /api/v1/admin/company-content/companies/:companyId/cover`
- `PATCH /api/v1/admin/company-content/companies/:companyId/media/:mediaId`

## Public employer profile

`/companies/:slug` is the central candidate-facing employer page. It connects verified identity, trust metrics, benefits, culture, approved workplace media, locations, approved jobs, verified candidate reviews, privacy-safe salary aggregates and similar employers.

- Jobs have a dedicated searchable, filterable and paginated route.
- Each outlet has a public details page and its own active jobs.
- Candidate follows create company job alerts; alerts are sent only when an admin changes a job into the active state.
- Review eligibility is derived from a real application. Interview reviews require a scheduled interview; employment reviews require a confirmed hire.
- Reviews, cover images and workplace photos remain private until an authorized admin approves them.
- Salary insight groups are published only with at least three approved disclosed-salary records.
- Hiring metrics are derived from application activity rather than recruiter-entered marketing claims.

## Verification

The existing document-secured recruiter verification remains backward compatible and synchronizes its approved public summary to `Company`. Social media is optional; GST or acceptable registration evidence remains required. Admin approval/rejection also synchronizes the company state.

## Match score

Candidate ranking is an explainable match score, not an opaque AI claim. It includes skills, role, experience, location/relocation, salary compatibility, availability, certifications, profile quality, recent activity and screening completion. Resume presence affects confidence only and does not add suitability points.

## Verification commands

```powershell
cd kitchenjobs-backend
npm test

cd ../kitchenjobs-frontend
npm run lint
npm run build
```
