# Transparent Performance Scoring

Implemented identically in [analyticsService.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/analyticsService.php) (`AnalyticsService::computePerformanceScore()`) and [analytics.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/analytics.js) (`computePerformanceScore()`).

---

## 1. Exact Formula

When a student's `Easy`, `Medium`, and `Hard` solved counts are available:

$$\text{Performance Score} = \text{Weighted Solved} + \text{Progress Points} + \text{Consistency Points}$$

Where:
1. **Weighted Solved (Difficulty Distribution & Total Volume)**:
   $$\text{Weighted Solved} = (\text{Easy} \times 1) + (\text{Medium} \times 2) + (\text{Hard} \times 3)$$
2. **Weekly Progress Points (Verified Recent Improvement)**:
   $$\text{Progress Points} = \max(0, \text{Weekly Solved }\Delta) \times 5$$
   *(Uses verified `weekly.totalSolvedDelta` from `studentSnapshots`; defaults to `0` if weekly history is not yet available.)*
3. **Consistency Points (Verified Activity in Selected `7` / `14` / `30`-Day UTC Window)**:
   $$\text{Consistency Points} = \text{round}\left(\min\left(1, \frac{\text{Active Days in Window}}{\text{Window Days}}\right) \times 50\right)$$
   *(Bounded between `0` and `50` points.)*

---

## 2. Fairness & Missing-Data Rules

- **Unavailable Profiles**: If `Easy`, `Medium`, or `Hard` solved counts are `null`, the Performance Score returns **`null` (`N/A`)** so unavailable profiles are never ranked or penalized as `0`.
- **New Groups Without Weekly History**: Missing weekly snapshot comparisons contribute `0` bonus points rather than negative penalties, and the UI displays the exact component breakdown (`Weighted + Progress + Consistency`).
- **Explainability**: Hovering over any score in the Leaderboard or clicking **Inspect** displays the exact three component numbers (`diff + prog + cons`) so faculty can immediately verify why one student ranks above another.
