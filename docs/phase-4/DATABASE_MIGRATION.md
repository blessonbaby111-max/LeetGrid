# Database Migration Guide (Phase 4)

## 1. Migration Overview

Phase 4 adds two InnoDB tables (`studentSnapshots` and `snapshotSyncLogs`) while preserving all existing tables (`usersList`, `usersSessions`, `viewsList`) and records.

- **Forward Migration**: [001_phase4_historical_tracking.sql](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/migrations/001_phase4_historical_tracking.sql)
- **Rollback Script**: [001_phase4_historical_tracking_rollback.sql](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/migrations/001_phase4_historical_tracking_rollback.sql)

---

## 2. Schema Details

### 2.1 `studentSnapshots`
Stores one daily snapshot per `(viewID, leetcodeUsername, snapshotDate)`.

| Column | Type | Null | Key | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `snapshotID` | `bigint` | `NO` | `PRIMARY`, `AUTO_INCREMENT` | Unique snapshot row identifier |
| `viewID` | `bigint` | `NO` | `FK` → `viewsList.viewID` (`CASCADE`) | Monitoring group ID |
| `leetcodeUsername` | `varchar(32)` | `NO` | `UNIQUE` (`viewID, leetcodeUsername, snapshotDate`) | Lowercased LeetCode handle |
| `totalSolved` | `int` | `YES` | — | Total accepted problems (`All`), `NULL` if unavailable |
| `easySolved` | `int` | `YES` | — | Easy accepted problems |
| `mediumSolved` | `int` | `YES` | — | Medium accepted problems |
| `hardSolved` | `int` | `YES` | — | Hard accepted problems |
| `totalActiveDays` | `int` | `YES` | — | LeetCode `userCalendar.totalActiveDays` |
| `currentStreak` | `int` | `YES` | — | LeetCode `userCalendar.streak` |
| `activityStatus` | `tinyint(1)` | `YES` | — | `1` = ≥1 submission on `snapshotDate` (UTC), `0` = inactive, `NULL` = unavailable |
| `snapshotDate` | `date` | `NO` | `KEY idx_snapshot_view_date`, `idx_snapshot_user_date` | UTC capture date (`YYYY-MM-DD`) |
| `capturedAt` | `datetime` | `NO` | — | UTC capture timestamp |

**Indexes & Constraints**:
- `PRIMARY KEY (snapshotID)`
- `UNIQUE KEY uq_snapshot_view_user_date (viewID, leetcodeUsername, snapshotDate)` — prevents duplicate daily snapshots per student and group while enabling idempotent retries via `ON DUPLICATE KEY UPDATE`.
- `KEY idx_snapshot_view_date (viewID, snapshotDate)` — optimizes group timeline and summary queries.
- `KEY idx_snapshot_user_date (leetcodeUsername, snapshotDate)` — optimizes per-student historical queries.
- `FOREIGN KEY (viewID) REFERENCES viewsList(viewID) ON DELETE CASCADE ON UPDATE CASCADE` — automatically removes snapshots when a group is deleted.

### 2.2 `snapshotSyncLogs`
Records each scheduled (`cli`) or manual (`manual`) synchronization attempt per group.

| Column | Type | Null | Key | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `syncID` | `bigint` | `NO` | `PRIMARY`, `AUTO_INCREMENT` | Log entry ID |
| `viewID` | `bigint` | `YES` | `FK` → `viewsList.viewID` (`CASCADE`) | Monitoring group synced |
| `triggerType` | `varchar(16)` | `NO` | — | `'cli'` or `'manual'` |
| `snapshotDate` | `date` | `NO` | `KEY idx_synclog_date` | Target UTC date |
| `status` | `varchar(16)` | `NO` | — | `'success'`, `'partial'`, or `'failed'` |
| `totalStudents` | `int` | `NO` | — | Students configured in group |
| `syncedCount` | `int` | `NO` | — | Snapshots saved/updated |
| `failedCount` | `int` | `NO` | — | Profiles that failed |
| `errorSummary` | `text` | `YES` | — | Sanitized failure summary (truncated to 2000 chars) |
| `startedAt` | `datetime` | `NO` | — | UTC start timestamp |
| `finishedAt` | `datetime` | `YES` | — | UTC completion timestamp |

---

## 3. Applying and Rolling Back

> [!IMPORTANT]
> Always take a backup (`mysqldump`) before running schema migrations in production.

### Backup Existing Database
```bash
mysqldump -h <DB_HOST> -P <DB_PORT> -u <DB_USER> -p <DB_NAME> > backup_pre_phase4.sql
```

### Apply Migration
```bash
mysql -h <DB_HOST> -P <DB_PORT> -u <DB_USER> -p <DB_NAME> < backend/database/migrations/001_phase4_historical_tracking.sql
```

### Rollback (Drops Only Phase 4 Tables)
```bash
mysql -h <DB_HOST> -P <DB_PORT> -u <DB_USER> -p <DB_NAME> < backend/database/migrations/001_phase4_historical_tracking_rollback.sql
```
