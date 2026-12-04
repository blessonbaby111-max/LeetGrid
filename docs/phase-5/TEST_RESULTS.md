# Phase 5 Test Results

## 1. Executed & Passed Tests (Local Environment: Node.js v22.21.1, npm 10.9.4)

| Test | Command / Target | Result | Details |
| :--- | :--- | :--- | :--- |
| **ESLint (`npm run lint`)** | `npm run lint` in `frontend/` | **PASSED** (`exit 0`) | `0` errors, `0` warnings across all Phase 5 components and utilities. |
| **Vite Production Build (`npm run build`)** | `npm run build` | **PASSED** (`exit 0`) | 187 modules bundled in `2.60s`; CSS `314.72 kB`, JS `503.65 kB`. |
| **Vite Dev Server SPA Routes** | `vite --port 5173` + `curl.exe` | **PASSED** | `/`, `/login`, `/dashboard`, `/w/1` all returned HTTP `200`. |
| **Production Bundle Inspection** | `frontend/dist/assets/index-*.js` | **PASSED** | Confirmed `analyticsReport` and `groupComparison` compiled; zero DB credentials. |
| **Phase 5 Analytics Unit Tests** | `test_analytics.mjs` | **PASSED** | Verified `computePerformanceScore()` (exact formula + null on missing stats), `classifyStudentActivity()` (`active`, `no_recent_activity`, `declined`, `insufficient_data`), `buildLeaderboardRows()` (`1, 1, 3` ties + unavailable null-last), and `escapeCsvCellSafe()` (formula-injection neutralization for `=`, `+`, `-`, `@`). |
| **Phase 3/4 Unit Tests** | `test_csv_import.mjs`, `test_stats.mjs` | **PASSED** | `ALL_CSV_UNIT_TESTS_PASSED`, `ALL_STATS_UNIT_TESTS_PASSED`. |

---

## 2. Tests Failed

- None among the executed frontend lint, build, bundle, SPA route, and JS unit checks.

---

## 3. Tests Not Executed (Blocked by Unavailable PHP 8.2+ & MySQL Runtime)

Because **PHP** and **MySQL/MariaDB** are not installed on this Windows host, the following backend and live E2E tests are **NOT EXECUTED**:

- PHP syntax checks (`php -l`) for `analyticsService.php`, `analyticsReport*.php`, `groupComparison*.php`, `profile.php`, and `api.php`.
- MySQL aggregation queries in `analyticsReport` and `groupComparison`, empty-group handling, and missing-snapshot fallback behavior.
- Group ownership enforcement (`userID` isolation) on `analyticsReport` and `groupComparison`.
- Auth (`HttpOnly` cookie), CSRF, and invalid parameter rejection on new endpoints.
- Live browser E2E testing of Leaderboard sorting, Activity Monitoring filters, Weekly/Monthly Report views, Group Comparison table, CSV export download, and Print-to-PDF modal against live PHP/MySQL data.

---

## 4. Staging Test Procedure (For Target PHP 8.2+ / MySQL Environment)

1. Run `php -l` recursively on `backend/`.
2. Log in as Faculty A and Faculty B in separate cookie jars; verify Faculty B cannot call `service=analyticsReport` for Faculty A's `viewID` (`"This monitor doesn't exist or you do not have access to it!"`), and `service=groupComparison` returns only the caller's own groups.
3. Call `service=analyticsReport` with `period=weekly`, `period=monthly`, and invalid `viewID=abc`, plus an empty group and a group with `< 2` snapshots.
4. Open the dashboard in a browser, verify all 5 tabs in **Faculty Analytics & Reports**, export CSV, and test **Print / Save PDF**.
