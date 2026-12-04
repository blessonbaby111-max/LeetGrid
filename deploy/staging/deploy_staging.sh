#!/usr/bin/env bash
set -euo pipefail

# Staging Deployment Helper Script (Ubuntu/Debian Linux VPS with Nginx + PHP 8.2-FPM + MySQL)
# Review variables below before executing on the target staging server.

APP_DIR="${APP_DIR:-/var/www/leetcode-monitor}"
STAGING_URL="${STAGING_URL:-https://staging.example.com}"

echo "=== LeetCode Monitor Staging Deployment ==="
echo "App Directory: ${APP_DIR}"
echo "Staging URL:   ${STAGING_URL}"

if [[ ! -f "${APP_DIR}/backend/.env" ]]; then
  echo "[ERROR] Missing ${APP_DIR}/backend/.env. Copy deploy/staging/.env.backend.staging.example first."
  exit 1
fi

if [[ ! -f "${APP_DIR}/frontend/.env" ]]; then
  echo "[ERROR] Missing ${APP_DIR}/frontend/.env. Copy deploy/staging/.env.frontend.staging.example first."
  exit 1
fi

echo "1. Checking PHP 8.2+ and required extensions..."
php -r '
if (version_compare(PHP_VERSION, "8.2.0", "<")) { exit(1); }
foreach (["pdo_mysql", "curl", "mbstring", "json"] as $ext) {
  if (!extension_loaded($ext)) { fwrite(STDERR, "Missing extension: $ext\n"); exit(1); }
}
echo "PHP " . PHP_VERSION . " OK\n";
'

echo "2. Building frontend production bundle..."
cd "${APP_DIR}/frontend"
npm ci
npm run lint
npm run build

echo "3. Ensuring writable backend log & cache directories..."
mkdir -p "${APP_DIR}/backend/storage/logs" /var/tmp/lcmtr_staging /var/log/lcmtr_staging
chmod 750 "${APP_DIR}/backend/storage/logs" /var/tmp/lcmtr_staging /var/log/lcmtr_staging

echo "4. Reloading Nginx & PHP-FPM..."
nginx -t
systemctl reload php8.2-fpm
systemctl reload nginx

echo "5. Running automated staging verification suite..."
cd "${APP_DIR}"
php deploy/staging/verify_staging.php --api="${STAGING_URL}/api.php" --origin="${STAGING_URL}" --live-leetcode

echo "=== Staging Deployment & Verification Complete ==="
