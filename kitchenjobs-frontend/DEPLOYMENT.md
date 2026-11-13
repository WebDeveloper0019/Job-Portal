# Frontend production deployment

Install build dependencies and create the standalone production output:

```bash
npm ci
npm run build
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
```

Deploy `.next/standalone` after those copy steps. Bind it to loopback so port
3000 is reachable only through Nginx, then start with `NODE_ENV=production`:

```bash
NODE_ENV=production HOSTNAME=127.0.0.1 PORT=3000 node .next/standalone/server.js
```

The standalone artifact contains only runtime-required application files. Test
suites, Playwright, local environment files, reports, logs, and development
caches are excluded by `.dockerignore`. Browser source maps and the framework
identification response header are disabled in production.

Configure at least `BACKEND_API_URL`, `NEXT_PUBLIC_SITE_URL`,
`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, and `PROXY_SHARED_SECRET` in the deployment
platform. `PROXY_SHARED_SECRET` must match the backend value and contain at
least 32 characters.

When PM2 is used, ensure `HOSTNAME=127.0.0.1` is present in the saved process
environment and restart with `--update-env`. Confirm with `ss -lntp` that ports
3000 and 5000 listen on `127.0.0.1`, never `0.0.0.0` or `*`.
