# Phase 5 API Documentation

All endpoints are dispatched via `POST /api.php` (`application/x-www-form-urlencoded`), require an `HttpOnly` `sessionID` cookie (`UserSession::auth()`), and enforce `Origin`/`Referer` allowlisting.

---

## 1. `service=analyticsReport`

Generates a Weekly or Monthly group performance report using stored snapshots and cached profiles.

- **Controller / Model**: [analyticsReportController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/analyticsReportController.php) → [analyticsReport.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/analyticsReport.php)
- **Ownership Check**: `viewsList.viewID = :viewID AND viewsList.userID = :userID`
- **Parameters (`$_POST`)**:
  - `service`: `"analyticsReport"`
  - `viewID`: numeric group ID (`validateViewID()`)
  - `period`: `"weekly"` | `"monthly"` (defaults to `"weekly"`)
  - `activityDays`: `"7"` | `"14"` | `"30"` (defaults to `"7"` for weekly, `"30"` for monthly)
- **Success Response (`message`)**:
  - `viewID`, `viewName`, `period`, `activityDays`, `generatedAt`, `hasSnapshotTables`
  - `summary`: `{ totalStudents, statsAvailableCount, activeCount, noRecentActivityCount, declinedCount, insufficientDataCount, totalSolved, easySolved, mediumSolved, hardSolved, periodProgress }`
  - `topImprovers` (up to 10), `inactiveStudents`, `declinedStudents`, `insufficientDataStudents`
  - `timeline`: group snapshot timeline points
  - `students`: full per-student metrics, activity classification, progress windows, and `performanceScore`

---

## 2. `service=groupComparison`

Compares all monitoring groups (up to `10`) owned by the authenticated faculty member.

- **Controller / Model**: [groupComparisonController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/groupComparisonController.php) → [groupComparison.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/groupComparison.php)
- **Ownership Check**: `viewsList.userID = :userID LIMIT 10`
- **Parameters (`$_POST`)**:
  - `service`: `"groupComparison"`
  - `activityDays`: `"7"` | `"14"` | `"30"` (defaults to `"7"`)
- **Success Response (`message`)**:
  - `activityDays`, `generatedAt`, `methodology`
  - `groups`: array of `{ viewID, viewName, studentCount, statsAvailableCount, activeCount, inactiveCount, unavailableCount, totalSolved, avgSolvedPerStudent, easySolved, mediumSolved, hardSolved, weeklyProgress, monthlyProgress }`

---

## 3. Additive Field in Existing Profile Payload (`Profile::genProfile`)

[profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php) now appends `recentActivity` (or `null` if unavailable) to each profile returned by `viewDisplay` and `viewRefresh`:
```json
"recentActivity": {
  "last7Days": 4,
  "prior7Days": 3,
  "last14Days": 7,
  "prior14Days": 6,
  "last30Days": 13,
  "prior30Days": 11,
  "lastActiveDate": "2026-12-03"
}
```
