# KitchenJobs production reliability runbook

This runbook covers backup, recovery, deployment verification, rollback and
incident response. Commands assume the production repository is
`/var/www/kitchenjobs` and the two PM2 processes are named
`kitchenjobs-backend` and `kitchenjobs-frontend`.

## Daily encrypted, off-server MongoDB backups

1. Install MongoDB Database Tools, OpenSSL, `flock`, and AWS CLI v2.
2. Create an R2 bucket dedicated to backups. Do not reuse the public-media
   bucket. Give its token access only to that backup bucket.
3. Create a long random encryption password outside the repository:

   ```bash
   sudo install -d -m 0700 /etc/kitchenjobs
   sudo sh -c 'openssl rand -base64 64 > /etc/kitchenjobs/backup-password'
   sudo chmod 600 /etc/kitchenjobs/backup-password
   sudo install -d -m 0700 /var/backups/kitchenjobs
   ```

4. Add `R2_BACKUP_BUCKET`, `R2_BACKUP_ACCESS_KEY_ID`, and
   `R2_BACKUP_SECRET_ACCESS_KEY` to the backend environment. Use a separate
   token that can access only the private backup bucket; do not reuse the
   application media token.
5. Install and enable the service and timer:

   ```bash
   sudo install -m 0755 ops/backup-mongodb.sh /var/www/kitchenjobs/ops/backup-mongodb.sh
   sudo install -m 0644 ops/systemd/kitchenjobs-backup.service /etc/systemd/system/
   sudo install -m 0644 ops/systemd/kitchenjobs-backup.timer /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now kitchenjobs-backup.timer
   sudo systemctl start kitchenjobs-backup.service
   sudo systemctl status kitchenjobs-backup.service --no-pager -l
   sudo systemctl list-timers kitchenjobs-backup.timer
   ```

An unencrypted database archive is removed even if upload fails. Local
encrypted copies are retained for 14 days by default. Configure an independent
R2 lifecycle policy (for example, 90 days) so deleting the VPS does not delete
the only recovery copy.

## Monthly restore drill

A backup is not considered valid until it restores successfully. The drill
restores into a uniquely named temporary database, verifies that collections
exist, and drops only that temporary database:

```bash
sudo /var/www/kitchenjobs/ops/restore-drill.sh \
  /var/backups/kitchenjobs/kitchenjobs-<host>-<timestamp>.archive.gz.enc
```

Record the date, filename, result and elapsed recovery time in the operations
log. Never point a drill at the live database name.

## Safe release procedure

Before changing production, record the known-good revision and verify the
working tree is clean:

```bash
cd /var/www/kitchenjobs
git status --short
git rev-parse HEAD | tee /tmp/kitchenjobs-previous-revision
sudo systemctl start kitchenjobs-backup.service
git fetch origin main
git pull --ff-only origin main
```

Run the locked installs, automated checks and build before restarting either
process:

```bash
cd /var/www/kitchenjobs/kitchenjobs-backend
npm ci
npm test
npm run db:indexes

cd /var/www/kitchenjobs/kitchenjobs-frontend
npm ci
npm test
npm run lint
npm run i18n:check
npm run build
mkdir -p .next/standalone/public .next/standalone/.next/static
cp -a public/. .next/standalone/public/
cp -a .next/static/. .next/standalone/.next/static/
```

Attach the exact Git revision to runtime health and incident records, then
restart backend first, require readiness, and restart frontend:

```bash
export APP_VERSION="$(git -C /var/www/kitchenjobs rev-parse --short=12 HEAD)"
pm2 restart kitchenjobs-backend --update-env
for attempt in $(seq 1 30); do
  curl -fsS http://127.0.0.1:5000/health/ready && break
  sleep 2
  test "$attempt" -lt 30
done
pm2 restart kitchenjobs-frontend --update-env
sleep 5
/var/www/kitchenjobs/ops/production-smoke.sh
pm2 save
```

Do not deploy when tests/build fail. Do not save the PM2 process list until all
smoke checks pass.

After the smoke test, confirm that **Administration → Operational Health**
shows the same release identifier as `git rev-parse --short=12 HEAD`.

## Rollback

Rollback is a controlled production action. Use the revision saved before the
deployment, never an unverified commit guessed from history. First preserve
diagnostics:

```bash
pm2 logs kitchenjobs-backend --lines 200 --nostream > /tmp/kitchenjobs-backend-failure.log
pm2 logs kitchenjobs-frontend --lines 200 --nostream > /tmp/kitchenjobs-frontend-failure.log
cat /tmp/kitchenjobs-previous-revision
```

Then have the release operator restore that exact known-good revision, repeat
the locked install/build steps above, restart backend then frontend, and run the
complete smoke test. Database migrations must be backward-compatible; a code
rollback must never require deleting live data.

## Incident response

1. Open **Administration → Operational Health** and identify the failed
   integration or stale worker.
2. Open **Administration → Production Incidents** and acknowledge the grouped
   incident. Copy its request ID and release identifier; request bodies and
   credentials are intentionally not stored.
3. Check loopback health before Nginx or Cloudflare:

   ```bash
   curl -fsS http://127.0.0.1:5000/health/ready
   curl -fsS http://127.0.0.1:3000/en >/dev/null
   sudo nginx -t
   pm2 status
   ```

4. Fix the cause, deploy through the safe release procedure, and resolve the
   incident only after the smoke test passes.
5. Watch error rate, restart counts, readiness, payment callbacks, email
   delivery and queue freshness for at least 24 hours after a risky release.

