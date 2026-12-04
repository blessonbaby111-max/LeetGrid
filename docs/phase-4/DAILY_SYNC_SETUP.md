# Daily Snapshot Synchronization Setup

## 1. CLI Script Overview

The daily synchronization script is [daily_sync.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/cli/daily_sync.php).

- **CLI-Only Guard**: Rejects any non-CLI invocation (`PHP_SAPI !== 'cli'`) with HTTP `403`.
- **Reuses Existing Stack**: Uses `env.php`, `database.php`, `Leetcode` (`curl_multi` in batches of `5` with `250ms` inter-batch delay), `Profile`, and `SnapshotService`.
- **Idempotency & Safe Retries**:
  - By default, skips students who already have a valid (`totalSolved IS NOT NULL`) snapshot for the target UTC date.
  - Re-running after a partial outage retries only missing/failed students without creating duplicate rows.
  - Shares an in-memory profile map across groups within the same run to avoid redundant LeetCode GraphQL requests.
  - Logs each group's outcome to `snapshotSyncLogs` and errors to `backend/storage/logs/app.log`.

### Supported CLI Options
```bash
php backend/cli/daily_sync.php
php backend/cli/daily_sync.php --date=2026-12-03
php backend/cli/daily_sync.php --view=1
php backend/cli/daily_sync.php --force
php backend/cli/daily_sync.php --delay-ms=750
```

---

## 2. Linux Cron Configuration (Production Server)

Run once daily (for example, `23:45 UTC` so the day's UTC submissions are captured before UTC midnight rollover):

```cron
45 23 * * * /usr/bin/php /var/www/leetcode-monitor/backend/cli/daily_sync.php >> /var/log/lcmtr_daily_sync.log 2>&1
```

Make sure `/var/www/leetcode-monitor/backend/.env` is readable by the cron user (or export DB environment variables in the crontab/systemd unit) and `backend/storage/logs` is writable.

---

## 3. Windows Task Scheduler Configuration

1. Open **Task Scheduler** → **Create Task...**
2. **General**: Run whether user is logged on or not.
3. **Triggers**: Daily at `23:45` (configure UTC or local equivalent).
4. **Actions**:
   - **Program/script**: `C:\xampp\php\php.exe` (or full path to `php.exe`)
   - **Add arguments**: `C:\path\to\leetcode-monitor\backend\cli\daily_sync.php`
   - **Start in**: `C:\path\to\leetcode-monitor\backend\cli`
5. **Settings**: Enable "If the task fails, restart every 15 minutes" (up to 2 attempts) for automatic retry on transient network errors — already-synced students are skipped automatically.
