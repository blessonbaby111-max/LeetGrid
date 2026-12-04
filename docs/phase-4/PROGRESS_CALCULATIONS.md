# Historical Progress Calculations

Implemented in [progressCalculator.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/progressCalculator.php).

## 1. Guiding Principles

1. **Zero Fabrication**: Deltas are calculated strictly from real rows in `studentSnapshots`. If either endpoint value is `NULL`, that metric's delta is `null` (`N/A` in UI).
2. **Insufficient Data Handling**:
   - `0` snapshots → `available: false`, `"No historical snapshots available yet."`
   - `1` snapshot → `available: false`, `"Insufficient historical data (only 1 snapshot stored)."` (`trend: "insufficient_data"`).
3. **Explicit Comparison Dates**: Every available comparison returns exact `fromDate`, `toDate`, `daysBetween`, and `exactMatch`.

---

## 2. Window Selection Rules

Given a student's snapshots sorted ascending by `snapshotDate` with `$latest` at index `N - 1`:

- **Daily (`minDaysAgo = 1`)**:
  - Selects the most recent snapshot on or before `latestDate - 1 day` (equivalent to the immediately preceding snapshot).
  - If yesterday's snapshot was missed (e.g., 2-day gap), compares against the closest earlier snapshot and marks `exactMatch: false` with `daysBetween: 2`.
- **Weekly (`minDaysAgo = 7`)**:
  - Selects the most recent snapshot with `snapshotDate <= latestDate - 7 days`.
  - If the earliest snapshot is fewer than 7 days prior to `latestDate`, returns `available: false` with `"Need at least 7 days of snapshot history (earliest: YYYY-MM-DD)."` instead of mislabeling a short window as weekly progress.
- **Monthly (`minDaysAgo = 30`)**:
  - Selects the most recent snapshot with `snapshotDate <= latestDate - 30 days`.
  - If history spans fewer than 30 days, returns `available: false` with `"Need at least 30 days of snapshot history (earliest: YYYY-MM-DD)."`.

---

## 3. Per-Student Metrics Computed

For each available window (`baseline` → `latest`):
- `totalSolvedDelta = latest.totalSolved - baseline.totalSolved`
- `easySolvedDelta = latest.easySolved - baseline.easySolved`
- `mediumSolvedDelta = latest.mediumSolved - baseline.mediumSolved`
- `hardSolvedDelta = latest.hardSolved - baseline.hardSolved`
- `activeDaysDelta = latest.totalActiveDays - baseline.totalActiveDays`
- `streakChange = latest.currentStreak - baseline.currentStreak`
- **Trend**: Derived from weekly delta (falling back to daily if weekly is unavailable): `improving` (`> 0`), `steady` (`=== 0`), `declined` (`< 0`), or `unavailable`.

---

## 4. Group-Level Aggregation

`ProgressCalculator::aggregateGroupWindows()` sums deltas across only those students in the group who have `available: true` for that window and records `includedStudents`, `earliestFromDate`, and `latestToDate` so faculty always know exact coverage.
