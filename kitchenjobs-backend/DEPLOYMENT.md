# Backend production deployment

Run these commands from `kitchenjobs-backend` after pulling a release:

```bash
npm ci --omit=dev
npm run db:indexes
pm2 restart kitchenjobs-backend --update-env
pm2 status
```

Set `NODE_ENV=production` in the process manager. The production install omits
test runners and development-only packages such as Nodemon and Supertest. The
repository test suite is intentionally retained for release validation, but the
`tests` directory is excluded from container images by `.dockerignore`.

`npm run db:indexes` is required because Mongoose automatic index creation is
disabled when `NODE_ENV=production`. The command creates and verifies the text
index used by keyword job searches.

## Cloudflare R2 permissions

Production uses separate buckets:

- `R2_PUBLIC_BUCKET` for public media
- `R2_PRIVATE_BUCKET` for resumes and recruiter verification documents

The API token configured by `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` must
have **Object Read & Write** permission for both configured buckets. Keep the
private bucket private; do not solve upload errors by moving verification
documents into the public bucket.

After changing R2 environment variables, restart PM2 with `--update-env`.
Never print or commit the access key or secret.
