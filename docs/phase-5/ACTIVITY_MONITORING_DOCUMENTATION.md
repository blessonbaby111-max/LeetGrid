# Activity Monitoring & Inactive Student Identification

Implemented in [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php) (`recentActivity`), [analyticsService.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/analyticsService.php) (`classifyActivityStatus()`), [analytics.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/analytics.js) (`classifyStudentActivity()`), and the **Activity Monitoring** tab in [AnalyticsSuite.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/AnalyticsSuite.jsx).

---

## 1. UTC Activity Window Extraction

When `Profile::genProfile()` parses LeetCode's UTC `submissionCalendar`, it computes exact UTC active-day counts (`recentActivity`) across trailing windows inclusive of today (UTC):
- `last7Days` vs `prior7Days`
- `last14Days` vs `prior14Days`
- `last30Days` vs `prior30Days`
- `lastActiveDate` (most recent UTC date with ≥1 submission, or `null`)

If an older pre-Phase-5 cache entry is loaded, `getActiveDaysInWindow()` falls back cleanly to counting trailing days in `activedays[]`.

---

## 2. Classification Rules (`7`, `14`, or `30` Days)

| Status | Classification Rule | Missing-Data Protection |
| :--- | :--- | :--- |
| **Insufficient Data** (`insufficient_data`) | Profile lookup failed (`success !== true`) and `< 2` snapshots / no calendar data | **Unavailable profiles are NEVER labeled inactive.** |
| **Declined** (`declined`) | Historical snapshots show a negative solved-count delta, OR verified active days dropped to `0` after `> 0` in the prior window, OR active days dropped by `≥ 50%` from `≥ 3` prior active days | Requires verified calendar or snapshot comparison. |
| **No Recent Activity** (`no_recent_activity`) | Verified profile (`success === true`) with **`0` active days** recorded in the selected `7` / `14` / `30`-day UTC window | Explicitly distinguished from unavailable profiles. |
| **Active** (`active`) | Verified profile with `≥ 1` active day in the selected UTC window and no decline trigger | Shows exact active-day count and `lastActiveDate`. |

---

## 3. Filters & Inspection

Faculty can switch between `7`, `14`, and `30` UTC days, filter by `All`, `Active`, `No Recent Activity`, `Declined`, and `Insufficient Data`, and see the exact human-readable reason for every classification. No automatic notifications or disciplinary actions are triggered.
