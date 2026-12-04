# Staging Server Configuration

## 1. Same-Origin HTTPS Architecture (Recommended)

Serving both the React static bundle and the PHP API on a single HTTPS origin (`https://staging.<your-domain>`) eliminates cross-site cookie issues while keeping `SameSite=Lax`, `HttpOnly`, and `Secure` enabled:

- `/` and SPA routes (`/login`, `/signup`, `/dashboard`, `/w/:viewID`) → served from `frontend/dist/` with fallback to `/index.html`
- `/api.php` → routed exclusively to `backend/public/api.php`
- `backend/app/`, `backend/core/`, `backend/database/`, `backend/cli/`, `backend/storage/`, and `backend/.env` → stored outside the web document root

Ready-to-use server templates:
- Nginx: [nginx.staging.conf.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/nginx.staging.conf.example)
- Apache 2.4: [apache.staging.conf.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/apache.staging.conf.example)
- Docker Compose: [docker-compose.staging.yml](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/docker-compose.staging.yml) & [nginx.docker.conf](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/nginx.docker.conf)

---

## 2. Environment Variables (Staging-Only)

### Backend ([.env.backend.staging.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/.env.backend.staging.example))
- `APP_ENV=staging`, `APP_DEBUG=false`
- `DB_HOST`, `DB_PORT`, `DB_NAME=lcmtr_staging`, `DB_USER`, `DB_PASS` (unique staging credentials, never production)
- `CORS_ALLOWED_ORIGINS=https://staging.<your-domain>`
- `COOKIE_SECURE=true`, `COOKIE_SAMESITE=Lax`
- `CSRF_SECRET=<64-char random hex string>`
- `CACHE_DIR=/var/tmp/lcmtr_staging`, `APP_LOG_DIR=/var/log/lcmtr_staging`

### Frontend ([.env.frontend.staging.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/.env.frontend.staging.example))
- `VITE_APP_TITLE="LeetCode Monitor (Staging)"`
- `VITE_APP_URL="https://staging.<your-domain>"`
- `VITE_API_URL="https://staging.<your-domain>/api.php"`

---

## 3. Daily Scheduler (`23:45 UTC`)

Configure cron on the staging server:
```cron
45 23 * * * /usr/bin/php /var/www/leetcode-monitor/backend/cli/daily_sync.php >> /var/log/lcmtr_staging/daily_sync.log 2>&1
```
`daily_sync.php` enforces exclusive job locking via `flock(..., LOCK_EX | LOCK_NB)`, deduplicates handles across groups within the run, and skips already-synced students for that UTC date.
