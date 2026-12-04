# Staging Deployment Checklist

Do **not** deploy publicly until every item below is executed and verified in a staging environment (**PHP 8.2+** + **MySQL 8.0 / MariaDB 10.4+**).

---

## 1. Staging Environment Requirements
- **Frontend Host**: Static web server / CDN (Nginx, Apache, Vercel, Netlify) over HTTPS.
- **Backend Host**: PHP `8.2+` with extensions `pdo_mysql`, `curl`, `mbstring`, `json` enabled.
- **Database**: MySQL `8.0+` or MariaDB `10.4+` (InnoDB, `utf8mb4`).

---

## 2. Frontend Staging Steps
1. Set `VITE_APP_TITLE`, `VITE_APP_URL`, and `VITE_API_URL` (pointing to staging `api.php` over HTTPS).
2. Run `npm ci` (or `npm install`), `npm run lint`, and `npm run build` in `frontend/`.
3. Deploy `frontend/dist/` with SPA fallback rewrite to `/index.html` (`try_files $uri $uri/ /index.html;`).
4. Verify direct browser refresh on `/login`, `/dashboard`, and `/w/1` loads HTTP `200` and all lazy JS/CSS chunks.

---

## 3. Database Staging Steps
1. Create staging database (do **not** test against production).
2. Import base schema: `backend/database/db_script.txt`.
3. Take a pre-migration backup (`mysqldump`).
4. Apply Phase 4 migration: `backend/database/migrations/001_phase4_historical_tracking.sql`.
5. Test rollback (`001_phase4_historical_tracking_rollback.sql`) on a disposable test DB, then re-apply forward migration.

---

## 4. Backend Staging Steps
1. Point web server `DocumentRoot` strictly to `backend/public/` (never expose `app/`, `core/`, `database/`, `cli/`, `storage/`, or `.env`).
2. Configure `backend/.env` (or server env vars):
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_CHARSET=utf8mb4`
   - `CORS_ALLOWED_ORIGINS=https://<staging-frontend-domain>`
   - `COOKIE_SECURE=true`, `COOKIE_SAMESITE=Lax` (or `None` if cross-domain), `COOKIE_DOMAIN=`
   - `CSRF_SECRET=<random 64-char hex secret>`
3. Ensure `backend/storage/logs/` and `CACHE_DIR` are writable by PHP-FPM / Apache user.
4. Run `php -l` across all `46` PHP files and execute the Phase 2.1, 4, and 5 HTTP/DB/LeetCode verification tests.

---

## 5. Daily Scheduler Staging Steps
1. Run manually: `php backend/cli/daily_sync.php` (verify `studentSnapshots` and `snapshotSyncLogs` rows).
2. Re-run `php backend/cli/daily_sync.php` (verify idempotent skip, zero duplicates).
3. Configure daily `23:45 UTC` cron or Windows Task Scheduler task with log output redirection and automatic retry.
