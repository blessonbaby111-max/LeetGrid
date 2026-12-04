# Historical API Documentation

All historical endpoints use the existing single router [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php) (`POST`, `application/x-www-form-urlencoded`), require an `HttpOnly` `sessionID` cookie, enforce `Origin`/`Referer` validation, and verify group ownership (`viewsList.userID = :userID`).

---

## 1. `service=historySummary`

Returns group-level daily/weekly/monthly progress summaries, group timeline series, last sync log, and per-student summary deltas.

- **Controller / Model**: [historySummaryController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/historySummaryController.php) → [historySummary.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/historySummary.php)
- **Auth / CSRF**: `HttpOnly` cookie required (read-only query).
- **Parameters (`$_POST`)**:
  - `service`: `"historySummary"`
  - `viewID`: numeric group ID (`validateViewID()`)
  - `days`: optional integer (`7`–`365`, default `30`)
- **Success Response (`message`)**:
  - `viewID`, `viewName`, `rangeDays`, `migrationRequired` (`boolean`)
  - `lastSync`: latest `snapshotSyncLogs` row or `null`
  - `groupSummary`: `{ totalSnapshots, studentsWithHistory, daily, weekly, monthly }`
  - `groupTimeline`: chronological array of `{ date, capturedStudents, statsStudents, totalSolved, easySolved, mediumSolved, hardSolved, activeCount }`
  - `students`: array of `{ username, usertitle, snapshotCount, latestSnapshot, trend, daily, weekly, monthly }`

---

## 2. `service=historyStudent`

Returns chronological snapshots and progress windows for a single student belonging to an owned monitoring group.

- **Controller / Model**: [historyStudentController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/historyStudentController.php) → [historyStudent.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/historyStudent.php)
- **Auth / CSRF**: `HttpOnly` cookie required (read-only query).
- **Parameters (`$_POST`)**:
  - `service`: `"historyStudent"`
  - `viewID`: numeric group ID
  - `username`: valid LeetCode username (`/^[A-Za-z0-9_-]{3,20}$/`) belonging to the group
  - `days`: optional integer (`7`–`365`, default `30`)
- **Success Response (`message`)**:
  - `viewID`, `username`, `usertitle`, `rangeDays`, `migrationRequired`
  - `snapshots`: ascending array of `{ snapshotDate, capturedAt, totalSolved, easySolved, mediumSolved, hardSolved, totalActiveDays, currentStreak, activityStatus }`
  - `progress`: `{ daily, weekly, monthly, trend }`

---

## 3. `service=historySync`

Manually triggers snapshot synchronization for an owned monitoring group for today's UTC date.

- **Controller / Model**: [historySyncController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/historySyncController.php) → [historySync.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/historySync.php)
- **Auth / CSRF / Rate Limit**:
  - `HttpOnly` cookie required
  - `X-CSRF-Token` header required (`validateCsrfToken()`)
  - Cooldown enforced (`HISTORY_SYNC_COOLDOWN_SEC`, default `60` seconds per `(userID, viewID)`)
- **Parameters (`$_POST`)**:
  - `service`: `"historySync"`
  - `viewID`: numeric group ID
  - `force`: optional boolean (`"true"`/`"false"`, defaults to `"true"` for manual sync)
- **Success Response (`message`)**:
  - `{ success, viewID, snapshotDate, status, totalStudents, syncedCount, skippedCount, failedCount, errorSummary, finishedAt }`
