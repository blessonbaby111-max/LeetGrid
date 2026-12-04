# Student Leaderboard Documentation

## 1. Overview

The Student Leaderboard ([AnalyticsSuite.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/AnalyticsSuite.jsx), powered by `buildLeaderboardRows()` in [analytics.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/analytics.js)) ranks students strictly within their monitoring group using verified LeetCode statistics and Phase 4 historical snapshots. Global LeetCode ranking is **not** used as a substitute for group performance.

---

## 2. Displayed Columns

- **Rank**: Standard competition rank (`1, 1, 3`) or `—` when the active sort metric is unavailable.
- **Student**: Custom display title (or LeetCode name) and `/username`.
- **Solved Breakdown**: Total (`All`), `Easy`, `Medium`, and `Hard` counts.
- **Current Streak**: Consecutive active days from `userCalendar.streak` (`N/A` when unavailable).
- **Activity Status**: `Active`, `No Recent Activity`, `Declined`, or `Insufficient Data`.
- **Period Δ**: Historical solved-count delta (`fromDate → toDate`) from Phase 4 snapshots (`N/A` if `< 2` snapshots or outside window).
- **Performance Score**: Transparent combined score (`N/A` if solved stats are unavailable).
- **Inspect Action**: Opens an inline profile summary card with component score breakdown and external link to LeetCode.

---

## 3. Sorting & Tie Handling Rules

### Supported Sort Metrics
1. **Total Solved** (`totalSolved`)
2. **Recent Historical Progress** (`recentProgress`: monthly delta when window ≥ 30d and available, else weekly/daily delta)
3. **Recent Activity** (`activity`: UTC active days in the selected `7` / `14` / `30`-day window)
4. **Performance Score** (`performanceScore`)

### Tie Handling & Missing Values
- **Null-Last Ordering**: Students whose selected sort metric is `null` (unavailable profile or missing snapshot history) are always placed at the bottom of the leaderboard with rank `—` — missing statistics are **never** treated as `0`.
- **Standard Competition Ranking (`1, 1, 3`)**: Students with identical non-null primary metric values share the same rank number (`#1`, `#1`, `#3`), with deterministic secondary ordering by Total Solved descending, then `username` ascending.
