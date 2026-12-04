# Historical Tracking Architecture

## 1. Overview

Phase 4 adds persistent daily historical progress tracking to **LeetCode Monitor** on top of the existing React 19 + Vite 6 + Bootstrap 5 / Native PHP + PDO / MySQL stack, preserving all Phase 1–3 security controls (`HttpOnly` cookies, CSRF/Origin checks, CORS allowlisting, rate limiting) and limits (`50` students per group, `10` recent groups in sidebar).

```
┌─────────────────────────────────┐
│ Scheduled CLI (daily_sync.php)  │ ──┐
└─────────────────────────────────┘   │
┌─────────────────────────────────┐   │   ┌───────────────────────────┐     ┌───────────────────────┐
│ Manual Sync (service=historySync│ ──┼─► │ SnapshotService           │ ──► │ MySQL:                │
└─────────────────────────────────┘   │   │ (snapshotService.php)     │     │ - studentSnapshots    │
┌─────────────────────────────────┐   │   │ Reuses Leetcode curl_multi│     │ - snapshotSyncLogs    │
│ Passive Hook (viewDisplay /     │ ──┘   └───────────────────────────┘     └───────────┬───────────┘
│ viewRefresh on valid fetches)   │                                                     │
└─────────────────────────────────┘                                                     ▼
                                          ┌───────────────────────────┐     ┌───────────────────────┐
                                          │ ProgressCalculator        │ ◄── │ historySummary /      │
                                          │ (progressCalculator.php)  │     │ historyStudent APIs   │
                                          └─────────────┬─────────────┘     └───────────────────────┘
                                                        ▼
                                          ┌───────────────────────────┐
                                          │ React HistoricalProgress  │
                                          │ + SVG TrendChart          │
                                          └───────────────────────────┘
```

---

## 2. Key Design Decisions

1. **Additive, Non-Destructive Schema**: Introduces `studentSnapshots` and `snapshotSyncLogs` via [001_phase4_historical_tracking.sql](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/migrations/001_phase4_historical_tracking.sql) without touching `usersList`, `usersSessions`, or `viewsList`.
2. **Graceful Pre-Migration Compatibility**: `SnapshotService::hasSnapshotTables()` checks table existence before writing; `viewDisplay` and `viewRefresh` continue working normally even before the migration is applied, and `historySummary`/`historyStudent` report `migrationRequired: true` cleanly.
3. **No Fabricated Values**:
   - Failed LeetCode lookups or missing fields never write `0`s and never overwrite valid same-day snapshots (`COALESCE(VALUES(...), existing)`).
   - `activityStatus` is derived strictly from LeetCode's UTC `submissionCalendar` for the exact `snapshotDate` (`1` = ≥1 submission on that UTC date, `0` = 0 submissions, `NULL` = profile unavailable).
4. **Deduplicated Fetch Within Sync Runs**: `SnapshotService::syncView()` skips students already captured for `snapshotDate` (unless `--force`), and `daily_sync.php` shares an in-memory `$sharedProfileCache` across groups within a single CLI run to minimize LeetCode GraphQL requests.
5. **Zero-Dependency SVG Charts**: [TrendChart.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/HistoricalProgress/TrendChart.jsx) renders responsive dark-theme SVG trend lines (`Total`, `Easy`, `Medium`, `Hard`) directly in React without adding external charting packages.
