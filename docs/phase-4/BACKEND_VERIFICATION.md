# Backend Verification Status & Staging Checklist

## 1. Local Environment Detection

Checked on this Windows machine:
- `php`: **Not installed**
- `mysql` / `mariadb`: **Not installed**
- `wsl`: **Access denied (`Wsl/E_ACCESSDENIED`)**

Therefore, **PHP and MySQL runtime verification has NOT been executed on this machine** and is **not claimed as passing**.

---

## 2. Recommended Staging Environment

Because the local environment lacks PHP and MySQL, verify the full backend and historical tracking pipeline on one of:
- A local **XAMPP (PHP 8.2+ & MariaDB 10.4+)** or **Docker Compose (`php:8.2-apache` + `mysql:8.0`)** staging environment, OR
- A Linux staging VPS running **PHP 8.2+ (`pdo_mysql`, `curl`, `mbstring`, `json`)**, **MySQL 8.0+ / MariaDB 10.4+**, and **Nginx + PHP-FPM**.

---

## 3. Staging Verification Checklist (To Execute Before Production Go-Live)

1. **PHP Syntax Validation**:
   ```powershell
   Get-ChildItem -Path backend -Filter *.php -Recurse | ForEach-Object { php -l $_.FullName }
   ```
2. **Test Database Migration & Rollback** (run on a dedicated staging/test database, never production):
   - Import `backend/database/db_script.txt`.
   - Run `backend/database/migrations/001_phase4_historical_tracking.sql`; verify `studentSnapshots` and `snapshotSyncLogs` exist with `UNIQUE KEY uq_snapshot_view_user_date`.
   - Test `backend/database/migrations/001_phase4_historical_tracking_rollback.sql` on the test DB; verify `usersList`, `usersSessions`, and `viewsList` remain intact, then re-apply `001_phase4_historical_tracking.sql`.
3. **Auth, Cookies, CORS & CSRF Verification**:
   - Register & log in (`userCreate`, `userLogin`) → verify `HttpOnly` `sessionID` cookie + `csrfToken`.
   - Verify `OPTIONS` preflight for allowed vs disallowed `Origin` (`204` vs `403`).
   - Verify `viewCreate`, `viewUpdate`, `viewDelete`, `viewRefresh`, `historySync`, `userLogout` reject missing/invalid `X-CSRF-Token` with HTTP `403`.
4. **Group & Refresh Flows**:
   - Create group (`viewCreate`), edit/rename/remove student (`viewUpdate`), manual refresh (`viewRefresh` group + single student), and check `Cacher` invalidation.
5. **Daily CLI Sync & Duplicate Prevention**:
   - Run `php backend/cli/daily_sync.php` twice for the same UTC date:
     - First run inserts rows into `studentSnapshots` and logs `status=success` in `snapshotSyncLogs`.
     - Second run skips already-synced students (`skipped=N`, `synced=0`) and creates **zero duplicate rows**.
   - Test with an invalid LeetCode username in a group: verify valid students sync cleanly, failed student logs to `errorSummary`, and no fake `0` row is inserted for the failed profile.
6. **Historical APIs & Calculations**:
   - Seed 2+ test dates in `studentSnapshots` on the staging DB and verify `historySummary` and `historyStudent` return accurate daily, weekly (`7d+`), and monthly (`30d+`) deltas and exact `fromDate` → `toDate` labels.
   - Verify cross-user `viewID` requests return access-denied errors without leaking data.
