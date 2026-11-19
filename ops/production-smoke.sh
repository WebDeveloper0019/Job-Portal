#!/usr/bin/env bash
set -Eeuo pipefail

PUBLIC_ORIGIN="${KITCHENJOBS_PUBLIC_ORIGIN:-https://kitchenjobs.in}"

check() {
  local label="$1"
  local url="$2"
  local expected="${3:-200}"
  local code
  code="$(curl --fail-with-body --silent --show-error --max-time 15 \
    --output /tmp/kitchenjobs-smoke-body --write-out '%{http_code}' "$url")" || {
      echo "FAIL $label: request failed" >&2
      return 1
    }
  [[ "$code" == "$expected" ]] || {
    echo "FAIL $label: HTTP $code (expected $expected)" >&2
    return 1
  }
  echo "PASS $label: HTTP $code"
}

check "backend readiness" "http://127.0.0.1:5000/health/ready"
check "frontend loopback" "http://127.0.0.1:3000/en"
check "public homepage" "${PUBLIC_ORIGIN}/en"
check "public jobs" "${PUBLIC_ORIGIN}/en/jobs"
check "public internships" "${PUBLIC_ORIGIN}/en/internships"
check "robots" "${PUBLIC_ORIGIN}/robots.txt"
check "sitemap" "${PUBLIC_ORIGIN}/sitemap.xml"

if command -v pm2 >/dev/null; then
  pm2 jlist | node -e '
    let input = "";
    process.stdin.on("data", chunk => input += chunk);
    process.stdin.on("end", () => {
      const required = new Set(["kitchenjobs-backend", "kitchenjobs-frontend"]);
      for (const process of JSON.parse(input)) {
        if (required.has(process.name) && process.pm2_env?.status === "online") required.delete(process.name);
      }
      if (required.size) { console.error(`FAIL PM2 offline/missing: ${[...required].join(", ")}`); process.exit(1); }
      console.log("PASS PM2 processes online");
    });
  '
fi

echo "KitchenJobs production smoke test passed."

