# Phase 3 Feature Implementation Summary

## 1. Overview

Phase 3 completed the partially implemented monitoring features and upgraded the faculty dashboard while preserving the React 19 / Vite 6 / Bootstrap 5 frontend, native PHP + PDO backend, MySQL `lcmtr` schema, `50`-student / `10`-group limits, `HttpOnly` cookie sessions, CSRF/Origin checks, CORS allowlisting, and MIT license/attribution.

A backup checkpoint (`phase2.1-backup/`) was captured before any Phase 3 modifications. **No database schema changes were required or applied.**

---

## 2. Features Implemented

### Feature 1 & Feature 2 — Solved Statistics, Streak & Total Active Days
- **Backend** ([profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)):
  - Normalized `submitStatsGlobal.acSubmissionNum` into `solvedStats` (`total`, `easy`, `medium`, `hard`), preserving `null` when unavailable rather than inventing `0`.
  - Extracted `userCalendar.streak` (`streak`) and `userCalendar.totalActiveDays` (`totalActiveDays`) directly from LeetCode's `userProfileCalendar` response (`null` when unavailable).
  - Preserved legacy `solved` and 3-month `activedays` structures for backward compatibility.
- **Frontend** ([leetcodeStats.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/leetcodeStats.js), [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx), [ViewCard/styles.css](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/styles.css)):
  - Displays **Problems Solved** (`All`, `Easy`, `Med`, `Hard`) clearly separated from **Activity Metrics** (`Streak` in days, `Active Days` total) and the existing 3-month activity calendar.

### Feature 3 — Improved CSV Student Import with Preview
- **Frontend** ([csvImport.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/csvImport.js), [CsvImportPreview.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/CsvImportPreview/CsvImportPreview.jsx), [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx), [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)):
  - RFC 4180 CSV parser supporting quoted fields, commas inside quotes, escaped quotes (`""`), UTF-8 BOM, blank lines, and `\r\n` / `\n` / `\r` endings.
  - Interactive preview table showing valid/invalid rows, error explanations, optional header skip toggle, and `50`-student limit checks before loading into the group list.

### Feature 4 — Edit Existing Monitoring Groups
- **Backend** ([api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php), [viewUpdateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewUpdateController.php), [viewUpdate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewUpdate.php), [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php)):
  - Added `service=viewUpdate` protected by `HttpOnly` session auth, `X-CSRF-Token`, ownership checks (`viewID` + `userID`), `validateViewName()`, and `validateUsers()` (`50`-user limit).
  - Invalidates the group cache file upon saving edits.
  - Updated `viewDisplay` response to include `storedUsers` and `cachedAt` so the editor preserves original `[username, customTitle]` pairs.
- **Frontend** ([Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)):
  - Added an **Edit Group** panel supporting renaming, removing individual students, adding students manually, or importing via CSV preview.

### Feature 5 — Manual LeetCode Profile Refresh
- **Backend** ([api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php), [viewRefreshController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewRefreshController.php), [viewRefresh.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewRefresh.php), [rateLimiter.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/rateLimiter.php)):
  - Added `service=viewRefresh` supporting both **full-group refresh** (invalidates cache and re-fetches in batches of 5) and **single-student refresh** (`username` parameter: makes 1 GraphQL request and patches the cached entry in place).
  - Protected by session auth, ownership check, `X-CSRF-Token`, and server-side cooldowns (`REFRESH_GROUP_COOLDOWN_SEC=30`, `REFRESH_USER_COOLDOWN_SEC=10`).
- **Frontend** ([Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx), [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx)):
  - Added group **Refresh** button and per-card refresh icon button with loading spinners.

### Feature 6 — Improved Faculty Monitoring Dashboard
- **Frontend** ([Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx), [Dashboard/styles.css](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/styles.css)):
  - Added monitor header with group title and last synced timestamp.
  - Added KPI summary row from real loaded data: Monitored Students, On Track (Active), Out of Track (Inactive), and Group Problems Solved (`Total`, `E`, `M`, `H`).
  - Added empty-state boxes when either On-Track or Out-of-Track section has 0 students, alongside existing skeleton loading and error/retry states.
  - Enriched CSV export with solved counts, streak, active days, and ranking columns.
