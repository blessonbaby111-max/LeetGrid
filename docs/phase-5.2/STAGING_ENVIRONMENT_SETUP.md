# Staging Environment Setup & Deployment Package

## 1. Environment Availability Assessment

Checked on the current Windows workspace:
- **Node.js `v22.21.1` & npm `10.9.4`**: Available (`frontend` lint, build, preview, and JS unit tests executed).
- **PHP `8.2+`, MySQL `8.0+` / MariaDB `10.4+`, Docker**: **Not installed** on this host (`wsl` returns `Wsl/E_ACCESSDENIED`).
- **Remote Staging Credentials / Hosting Provider**: **Not provided** in workspace or session.

Per Phase 5.2 requirements, no credentials were invented and no public or remote deployment was fabricated. Instead, a complete turnkey staging deployment and verification package was created under `deploy/staging/`.

---

## 2. Staging Deployment Package (`deploy/staging/`)

| Asset | Purpose | Link |
| :--- | :--- | :--- |
| **Backend Env Template** | Placeholder-only staging env vars (`COOKIE_SECURE=true`, `CORS_ALLOWED_ORIGINS`, `CSRF_SECRET`) | [.env.backend.staging.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/.env.backend.staging.example) |
| **Frontend Env Template** | Staging `VITE_APP_TITLE`, `VITE_APP_URL`, `VITE_API_URL` | [.env.frontend.staging.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/.env.frontend.staging.example) |
| **Nginx HTTPS Config** | Same-origin HTTPS serving `frontend/dist/` with SPA fallback & `/api.php` routed to `backend/public/api.php` | [nginx.staging.conf.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/nginx.staging.conf.example) |
| **Apache 2.4 Config** | HTTPS VirtualHost restricting `backend/public/` & SPA rewrite | [apache.staging.conf.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/apache.staging.conf.example) |
| **Docker Staging Compose** | `php:8.2-apache` (`pdo_mysql`, `curl`, `mbstring`, `json`, `DocumentRoot=/var/www/html/backend/public`) + `mysql:8.0` auto-init | [docker-compose.staging.yml](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/docker-compose.staging.yml), [php.Dockerfile](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/php.Dockerfile) |
| **PHP Verification Runner** | Automated staging test suite for PHP, DB, migration/rollback, security & all 14 endpoints | [verify_staging.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/verify_staging.php) |
| **Concurrency Benchmark** | Node.js load test for `10`, `25`, `50` concurrent faculty sessions | [load_test.mjs](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/load_test.mjs) |

---

## 3. Staging Deployment Procedure (Once Host Is Provisioned)

1. Provision a separate staging server (Linux VPS with Nginx/Apache + PHP `8.2+` + MySQL `8.0+`, or Docker host using `deploy/staging/docker-compose.staging.yml`).
2. Copy `.env.backend.staging.example` → `backend/.env` and `.env.frontend.staging.example` → `frontend/.env` with staging-only credentials.
3. Build frontend: `cd frontend && npm ci && npm run build`.
4. Import `db_script.txt` and `001_phase4_historical_tracking.sql` into the staging database.
5. Run `php deploy/staging/verify_staging.php --api=https://staging.example.com/api.php --origin=https://staging.example.com --live-leetcode`.
