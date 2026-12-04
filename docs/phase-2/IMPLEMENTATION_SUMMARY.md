# Phase 2 Implementation Summary

## 1. Overview

Phase 2 stabilized the existing **LeetCode Monitor** application (React 19 + Vite 6 + Bootstrap 5 frontend, native PHP + PDO backend, MySQL `lcmtr` database, LeetCode GraphQL integration) without altering the database schema, tech stack, UI design, or existing `50`-student and `10`-group limits.

A full pre-Phase-2 backup checkpoint was captured prior to modifications.

---

## 2. Configuration & Environment Changes

- Added [env.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/env.php) (`loadEnvFile()`, `appEnv()`, `appEnvBool()`) to load `backend/.env` without overriding hosting-provided environment variables.
- Added [backend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/.env.example) and [frontend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.env.example) with placeholder-only settings.
- Updated root [.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/.gitignore) and [frontend/.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.gitignore) to exclude `.env`, `.env.*`, and `backend/storage/`, while keeping `!.env.example` tracked.

---

## 3. Files Created and Modified

### New Files
- [backend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/.env.example) — Safe placeholder backend environment template.
- [backend/core/env.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/env.php) — Environment variable loader.
- [backend/core/logger.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/logger.php) — Private server-side error logger (`appLogError()`).
- [backend/core/cookies.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/cookies.php) — `HttpOnly` session cookie helper (`setSessionCookie()`, `clearSessionCookie()`).
- [backend/core/rateLimiter.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/rateLimiter.php) — File-backed fixed-window IP rate limiter (`enforceRateLimit()`).
- [backend/public/.htaccess](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/.htaccess) — Disables Apache directory indexing and dotfile access.
- [frontend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.env.example) — Safe placeholder frontend environment template.
- [frontend/src/api/client.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/api/client.js) — Shared Axios POST helper with `withCredentials: true` and normalized error extraction.

### Modified Files
- **Ignore rules**: [.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/.gitignore), [frontend/.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.gitignore)
- **Backend Core**: [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php), [model.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/model.php), [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php)
- **Backend Entrypoint**: [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php)
- **Backend Controllers**: [userCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userCreateController.php), [userLoginController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLoginController.php), [userLogoutController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLogoutController.php), [userDataController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userDataController.php), [viewCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewCreateController.php), [viewDeleteController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDeleteController.php), [viewDisplayController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDisplayController.php)
- **Backend Models**: [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php), [userSession.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userSession.php), [userLogout.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogout.php), [userData.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userData.php), [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php), [viewDelete.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDelete.php), [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php)
- **Backend Services**: [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php), [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php), [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Frontend**: [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx), [Landing.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Landing/Landing.jsx), [Login.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Login/Login.jsx), [Signup.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Signup/Signup.jsx), [Navbar.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Navbar/Navbar.jsx), [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx), [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx), [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx)

---

## 4. Bugs Fixed

1. **Duplicate PDO Connections**: `Database` now shares a single lazy PDO instance per request (`Database::getInstance()`), and `Model` composes `Database::getInstance()` instead of extending `Database` and creating a second connection.
2. **Hardcoded Schema Prefix in Login**: Removed hardcoded `lcmtr.` table prefixes in [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php).
3. **Raw SQL/PDO Error Exposure**: Removed raw `$e->getMessage()` and `$errorMsg` output from [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php), [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php), and [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php), logging errors privately via `appLogError()`.
4. **PHP 8 Undefined Array Key in `validateUsers()`**: Used `explode(",", $user, 2)` with `isset($parts[1])` and blank-line filtering in [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php).
5. **View Name Truncation & Double-Escaping**: Fixed `> 20` length check before `mb_substr()` in `validateViewName()` and removed redundant `htmlspecialchars()` in JSON responses (`viewDisplay.php`, `profile.php`, `validators.php`).
6. **Year-Boundary & Timezone Bug in `Profile::genProfile()`**: Set UTC timezone before computing dates and keyed 3-month calendar buckets by `YYYY-MM` in [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php) so January/February views preserve prior-year November/December activity.
7. **LeetCode Batching & Error Handling**: Fixed [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php) so batches of 5 are actually added and executed incrementally with `250ms` pacing, `10s` connect timeout, `20s` request timeout, per-handle `curl_errno()` + HTTP status validation, and transient transport-failure detection to avoid poisoning cache.
8. **Cache Cleanup on Delete & Path Sanitization**: Wired `Cacher::delcache()` into [viewDelete.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDelete.php), added `file_exists()` guard, and sanitized cache filenames in [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php).
9. **`userData` Null Crash & Missing POST Guards**: Replaced `dsuccess(NULL)` on missing user with `dauth()`, added `?? ''` guards for all `$_POST` inputs, and added null/JSON safety in [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx).
10. **Frontend ESLint, CSV Export & Error State**: Fixed all 5 ESLint errors and 4 warnings, added RFC 4180 CSV cell quoting, removed `console.log`, added `URL.revokeObjectURL()`, and added an error + retry state in [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx).

---

## 5. Security Improvements Summary

- Migrated browser session handling from `localStorage` to `HttpOnly` cookies (`SameSite` and `Secure` configurable via environment).
- Replaced wildcard CORS (`*`) with environment-driven origin allowlisting (`CORS_ALLOWED_ORIGINS`) and `Access-Control-Allow-Credentials: true`.
- Removed strict `HTTP_USER_AGENT` exact-match locking that broke sessions across browser updates, while preserving 256-bit CSPRNG tokens and 24-hour DB expiry + periodic expired-session cleanup.
- Added IP-based fixed-window rate limiting on `userLogin` and `userCreate`.
- Prevented login-time password regex leakage via `validateLoginPassword()`.
