#!/usr/bin/env bash
set -Eeuo pipefail

umask 077

APP_ROOT="${KITCHENJOBS_ROOT:-/var/www/kitchenjobs}"
ENV_FILE="${KITCHENJOBS_ENV_FILE:-${APP_ROOT}/kitchenjobs-backend/.env}"
BACKUP_DIR="${KITCHENJOBS_BACKUP_DIR:-/var/backups/kitchenjobs}"
PASSWORD_FILE="${KITCHENJOBS_BACKUP_PASSWORD_FILE:-/etc/kitchenjobs/backup-password}"
KEEP_DAYS="${KITCHENJOBS_BACKUP_KEEP_DAYS:-14}"
LOCK_FILE="${KITCHENJOBS_BACKUP_LOCK_FILE:-/run/lock/kitchenjobs-backup.lock}"

command -v mongodump >/dev/null || { echo "mongodump is required" >&2; exit 1; }
command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }
command -v sha256sum >/dev/null || { echo "sha256sum is required" >&2; exit 1; }
command -v node >/dev/null || { echo "node is required" >&2; exit 1; }

[[ -f "$ENV_FILE" ]] || { echo "Environment file not found: $ENV_FILE" >&2; exit 1; }
[[ -f "$PASSWORD_FILE" ]] || { echo "Backup password file not found: $PASSWORD_FILE" >&2; exit 1; }
[[ "$BACKUP_DIR" == /var/backups/kitchenjobs* ]] || {
  echo "Refusing an unexpected backup directory: $BACKUP_DIR" >&2
  exit 1
}

mkdir -p "$BACKUP_DIR" "$(dirname "$LOCK_FILE")"
exec 9>"$LOCK_FILE"
flock -n 9 || { echo "Another KitchenJobs backup is already running" >&2; exit 1; }

read_env() {
  node --input-type=module -e '
    import fs from "node:fs";
    const key = process.argv[2];
    const line = fs.readFileSync(process.argv[1], "utf8").split(/\r?\n/)
      .find((entry) => entry.trimStart().startsWith(`${key}=`));
    if (!line) process.exit(0);
    let value = line.slice(line.indexOf("=") + 1).trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("\x27") && value.endsWith("\x27"))) {
      value = value.slice(1, -1);
    }
    process.stdout.write(value);
  ' "$ENV_FILE" "$1"
}

MONGO_URI="$(read_env MONGO_URI)"
R2_BACKUP_BUCKET="${R2_BACKUP_BUCKET:-$(read_env R2_BACKUP_BUCKET)}"
R2_ACCOUNT_ID="${R2_ACCOUNT_ID:-$(read_env R2_ACCOUNT_ID)}"
R2_BACKUP_ACCESS_KEY_ID="${R2_BACKUP_ACCESS_KEY_ID:-$(read_env R2_BACKUP_ACCESS_KEY_ID)}"
R2_BACKUP_SECRET_ACCESS_KEY="${R2_BACKUP_SECRET_ACCESS_KEY:-$(read_env R2_BACKUP_SECRET_ACCESS_KEY)}"

[[ -n "${MONGO_URI:-}" ]] || { echo "MONGO_URI is missing" >&2; exit 1; }

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
host="$(hostname -s)"
base="kitchenjobs-${host}-${timestamp}.archive.gz"
plain="${BACKUP_DIR}/${base}"
encrypted="${plain}.enc"
checksum="${encrypted}.sha256"
mongo_config="$(mktemp /tmp/kitchenjobs-mongodump.XXXXXX.json)"

cleanup() {
  rm -f -- "$plain" "$mongo_config"
}
trap cleanup EXIT

KJ_BACKUP_MONGO_URI="$MONGO_URI" node -e '
  require("node:fs").writeFileSync(process.argv[1], JSON.stringify({ uri: process.env.KJ_BACKUP_MONGO_URI }), { mode: 0o600 });
' "$mongo_config"
mongodump --config="$mongo_config" --archive="$plain" --gzip
test -s "$plain"

openssl enc -aes-256-cbc -salt -pbkdf2 -iter 250000 \
  -in "$plain" -out "$encrypted" -pass "file:${PASSWORD_FILE}"
test -s "$encrypted"
sha256sum "$encrypted" > "$checksum"

if [[ -n "${R2_BACKUP_BUCKET:-}" ]]; then
  command -v aws >/dev/null || {
    echo "R2_BACKUP_BUCKET is set but the AWS CLI is not installed" >&2
    exit 1
  }
  : "${R2_ACCOUNT_ID:?R2_ACCOUNT_ID is required for R2 backup upload}"
  : "${R2_BACKUP_ACCESS_KEY_ID:?R2_BACKUP_ACCESS_KEY_ID is required for R2 backup upload}"
  : "${R2_BACKUP_SECRET_ACCESS_KEY:?R2_BACKUP_SECRET_ACCESS_KEY is required for R2 backup upload}"
  endpoint="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
  object_prefix="${R2_BACKUP_PREFIX:-mongodb/$(hostname -s)}"
  AWS_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY" \
  AWS_DEFAULT_REGION=auto \
    aws s3 cp "$encrypted" "s3://${R2_BACKUP_BUCKET}/${object_prefix}/${base}.enc" \
      --endpoint-url "$endpoint" --only-show-errors
  AWS_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID" \
  AWS_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY" \
  AWS_DEFAULT_REGION=auto \
    aws s3 cp "$checksum" "s3://${R2_BACKUP_BUCKET}/${object_prefix}/${base}.enc.sha256" \
      --endpoint-url "$endpoint" --only-show-errors
fi

find "$BACKUP_DIR" -maxdepth 1 -type f \
  \( -name 'kitchenjobs-*.archive.gz.enc' -o -name 'kitchenjobs-*.archive.gz.enc.sha256' \) \
  -mtime "+${KEEP_DAYS}" -delete

echo "Encrypted MongoDB backup completed: $encrypted"

