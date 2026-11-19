#!/usr/bin/env bash
set -Eeuo pipefail

umask 077

ENV_FILE="${KITCHENJOBS_ENV_FILE:-/var/www/kitchenjobs/kitchenjobs-backend/.env}"
PASSWORD_FILE="${KITCHENJOBS_BACKUP_PASSWORD_FILE:-/etc/kitchenjobs/backup-password}"
BACKUP_FILE="${1:-}"
SOURCE_DB="${KITCHENJOBS_SOURCE_DB:-kitchenjobs}"
DRILL_DB="kitchenjobs_restore_drill_$(date -u +%Y%m%d%H%M%S)"

[[ -n "$BACKUP_FILE" && -f "$BACKUP_FILE" ]] || {
  echo "Usage: $0 /var/backups/kitchenjobs/<backup>.archive.gz.enc" >&2
  exit 2
}
[[ "$BACKUP_FILE" == /var/backups/kitchenjobs/* ]] || {
  echo "Restore drills only accept files in /var/backups/kitchenjobs" >&2
  exit 2
}
[[ -f "$ENV_FILE" && -f "$PASSWORD_FILE" ]] || {
  echo "Environment or backup password file is missing" >&2
  exit 1
}

for command in openssl mongorestore mongosh sha256sum; do
  command -v "$command" >/dev/null || { echo "$command is required" >&2; exit 1; }
done
command -v node >/dev/null || { echo "node is required" >&2; exit 1; }

checksum="${BACKUP_FILE}.sha256"
[[ -f "$checksum" ]] || { echo "Checksum is missing: $checksum" >&2; exit 1; }
(cd "$(dirname "$BACKUP_FILE")" && sha256sum -c "$(basename "$checksum")")

MONGO_URI="$(node --input-type=module -e '
  import fs from "node:fs";
  const line = fs.readFileSync(process.argv[1], "utf8").split(/\r?\n/)
    .find((entry) => entry.trimStart().startsWith("MONGO_URI="));
  if (!line) process.exit(0);
  let value = line.slice(line.indexOf("=") + 1).trim();
  if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("\x27") && value.endsWith("\x27"))) {
    value = value.slice(1, -1);
  }
  process.stdout.write(value);
' "$ENV_FILE")"
: "${MONGO_URI:?MONGO_URI is missing}"

[[ "$DRILL_DB" =~ ^kitchenjobs_restore_drill_[0-9]{14}$ ]] || exit 1
mongo_config="$(mktemp /tmp/kitchenjobs-mongorestore.XXXXXX.json)"
KJ_BACKUP_MONGO_URI="$MONGO_URI" node -e '
  require("node:fs").writeFileSync(process.argv[1], JSON.stringify({ uri: process.env.KJ_BACKUP_MONGO_URI }), { mode: 0o600 });
' "$mongo_config"

cleanup() {
  KJ_BACKUP_MONGO_URI="$MONGO_URI" KJ_DRILL_DB="$DRILL_DB" mongosh --nodb --quiet --eval '
    connect(process.env.KJ_BACKUP_MONGO_URI).getSiblingDB(process.env.KJ_DRILL_DB).dropDatabase()
  ' >/dev/null || true
  rm -f -- "$mongo_config"
}
trap cleanup EXIT

openssl enc -d -aes-256-cbc -pbkdf2 -iter 250000 \
  -in "$BACKUP_FILE" -pass "file:${PASSWORD_FILE}" | \
  mongorestore --config="$mongo_config" --archive --gzip \
    --nsFrom="${SOURCE_DB}.*" --nsTo="${DRILL_DB}.*" --drop

collection_count="$(KJ_BACKUP_MONGO_URI="$MONGO_URI" KJ_DRILL_DB="$DRILL_DB" mongosh --nodb --quiet --eval '
  connect(process.env.KJ_BACKUP_MONGO_URI).getSiblingDB(process.env.KJ_DRILL_DB).getCollectionNames().length
')"

if [[ ! "$collection_count" =~ ^[1-9][0-9]*$ ]]; then
  echo "Restore drill failed: restored database has no collections" >&2
  exit 1
fi

echo "Restore drill succeeded with ${collection_count} collections; temporary database will be removed."

