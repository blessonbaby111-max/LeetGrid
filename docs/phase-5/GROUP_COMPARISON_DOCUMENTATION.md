# Group Comparison Documentation

Implemented in [groupComparisonController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/groupComparisonController.php), [groupComparison.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/groupComparison.php), and the **Group Comparison** tab of [AnalyticsSuite.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/AnalyticsSuite.jsx).

---

## 1. Security & Ownership Scoping

- Queries `viewsList` strictly with `WHERE userID = :userID ORDER BY lastUpdate DESC LIMIT 10` (preserving the 10-group limit and isolating each faculty member's data).
- Requires `HttpOnly` `sessionID` cookie authentication and `Origin`/`Referer` validation.

---

## 2. Comparison Metrics & Averaging Methodology

For each owned monitoring group:
- **Student Count**: Total students configured in `viewsList.usersList` (up to `50`).
- **Active / Inactive / Unavailable Counts**: Classified via `AnalyticsService::classifyActivityStatus()` using the selected `7` / `14` / `30`-day UTC window.
- **Total & Difficulty Solved Counts**: Summed across students with verified statistics (`statsAvailableCount`). Returns `null` (`N/A`) when no verified statistics exist (never `0` for empty/unloaded groups).
- **Average Solved per Student**:
  $$\text{Avg Solved} = \text{round}\left(\frac{\text{Total Solved}}{\text{statsAvailableCount}}, 1\right)$$
  Divides strictly by `statsAvailableCount` (the count of students with valid numeric solved totals, displayed alongside the average as `n=...`) so differing group sizes and unavailable profiles do not skew comparisons.
- **Weekly & Monthly Progress**: Aggregated via `ProgressCalculator::aggregateGroupWindows()` from stored `studentSnapshots`.
- **Zero External Requests**: Uses stored `studentSnapshots` and cached `viewDisplay` data (`Cacher`) only.
