# Production Deployment Considerations (Phase 4)

## 1. Database & Indexing
- Apply [001_phase4_historical_tracking.sql](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/migrations/001_phase4_historical_tracking.sql) after taking a full `mysqldump` backup.
- `studentSnapshots` includes `UNIQUE KEY uq_snapshot_view_user_date (viewID, leetcodeUsername, snapshotDate)`, `idx_snapshot_view_date`, and `idx_snapshot_user_date` so historical lookups remain fast as snapshots accumulate over semesters.
- Foreign keys cascade `ON DELETE CASCADE` from `viewsList.viewID`, preventing orphaned snapshots when a group is deleted.

## 2. Server Timezone & Daily Scheduling
- All snapshot dates (`snapshotDate`), timestamps (`capturedAt`, `startedAt`, `finishedAt`), and LeetCode `submissionCalendar` checks use **UTC** (`gmdate()` / `UTC`), ensuring consistent daily boundaries regardless of server local timezone.
- Schedule `php backend/cli/daily_sync.php` at `23:45 UTC` daily via cron or Task Scheduler.

## 3. LeetCode Rate-Limit & Cache Interaction
- `daily_sync.php` deduplicates usernames across groups within a single CLI run, reuses `Leetcode` (`rps = 5`, `250ms` inter-batch delay), skips students already captured for today, and pauses (`500ms` default) between groups.
- Manual sync (`service=historySync`) is protected by CSRF and `HISTORY_SYNC_COOLDOWN_SEC` (default `60s`), and clears the 1-hour view cache (`Cacher`) on successful sync.
- `viewDisplay` and `viewRefresh` passively capture today's snapshot (`tryPassiveCapture()`) when valid profiles are fetched and Phase 4 tables exist.

## 4. Logging, Backups & Recovery
- Set `APP_LOG_DIR` (or ensure `backend/storage/logs` is writable) so PHP/DB/CLI errors log privately without returning SQL details to clients.
- Schedule automated daily MySQL backups (`mysqldump` or managed provider snapshots) prior to or following daily sync runs.
- Because `studentSnapshots` uses `ON DUPLICATE KEY UPDATE` with `COALESCE`, re-running `daily_sync.php` after a network failure safely fills missing students without duplicating data.

## 5. Production Readiness Gate
- **The application must NOT be treated as production-verified** until the staging runtime checklist in [BACKEND_VERIFICATION.md](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/docs/phase-4/BACKEND_VERIFICATION.md) is executed on a PHP 8.2+ + MySQL 8.0/MariaDB 10.4+ environment.
