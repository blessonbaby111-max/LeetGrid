# Monitoring Group Management Documentation

## 1. Overview

Faculty can now create, view, **edit** (rename, add students, remove students), refresh, and delete monitoring groups while preserving the `50`-student-per-group limit, `10`-recent-group sidebar limit, `lcmtr` database schema, session cookies, and CSRF validation.

---

## 2. Backend API Additions & Updates

### `POST /api.php` — `service=viewUpdate` (New)
- **Controller**: [viewUpdateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewUpdateController.php)
- **Model**: [viewUpdate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewUpdate.php)
- **Security Checks**:
  - `enforceRequestOrigin()` in [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php)
  - `validateSessionID()` + `UserSession::auth()` (`HttpOnly` cookie)
  - `validateCsrfToken($sessionID)` (`X-CSRF-Token` header)
  - Ownership verification (`SELECT viewID FROM viewsList WHERE viewID = :viewID AND userID = :userID LIMIT 1`)
- **Parameters (`$_POST`)**:
  - `service`: `"viewUpdate"`
  - `viewID`: numeric monitor ID (`validateViewID()`)
  - `viewName`: non-empty group name, truncated at 20 chars + `...` if longer (`validateViewName()`)
  - `usersList`: `{:}`-delimited entries (`validateUsers()`, max `50` students)
- **Side Effects**:
  - Updates `viewName`, `usersList`, and `lastUpdate = NOW()` in `viewsList`.
  - Deletes `<viewID>_<userID>_lcmtr.tmp` cache file via `Cacher::delcache()` so the dashboard reflects changes immediately.
- **Responses**:
  - Success: `{ "success": true, "message": { "viewID": "...", "viewName": "..." } }`
  - Unauthorized/Not Found: `{ "success": false, "message": "Monitor not found or you do not have permission to edit it." }`
  - Auth/CSRF error: `AUTH_ERROR` or HTTP `403` CSRF JSON error.

### `POST /api.php` — `service=viewDisplay` (Additive Metadata)
- [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php) now includes `storedUsers` (the exact `[username, customTitle]` array from `viewsList.usersList`) and `cachedAt` (UTC ISO timestamp) alongside `viewID`, `viewName`, and `data`.

---

## 3. Frontend Group Editing Flow ([Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx))

1. Clicking **Edit Group** opens an inline editor pre-populated with `viewName` and `storedUsers`.
2. **Rename Group**: Updates `editViewName` input.
3. **Remove Students**: Each student chip provides a remove (`×`) button; live counter displays `X / 50 students`.
4. **Add Students**:
   - Manual textarea supporting `username`, `username,Display Name`, and `https://leetcode.com/u/username` formats.
   - Embedded **Import CSV** button opening [CsvImportPreview.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/CsvImportPreview/CsvImportPreview.jsx) (`Append` or `Replace`).
5. **Save Changes**: Calls `service=viewUpdate`, refreshes the sidebar list (`sessionRefresh()`) so renamed groups update in [Navbar.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Navbar/Navbar.jsx), and reloads `viewDisplay`.
