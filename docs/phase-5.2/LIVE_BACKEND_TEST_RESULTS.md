# Live Backend Test Results

## 1. Local Static & Build Checks (Executed)

| Check | Status | Measured Result |
| :--- | :--- | :--- |
| Frontend ESLint (`npm run lint`) | **PASSED** | `exit 0` (`0` errors, `0` warnings) |
| Frontend Production Build (`npm run build`) | **PASSED** | `exit 0` (`188` modules in `2.55s`, main chunk `422.20 kB`) |
| Unit Tests (`test_analytics.mjs`, `test_csv_import.mjs`, `test_stats.mjs`) | **PASSED** | All assertions passed (`node v22.21.1`) |

---

## 2. Live PHP API Endpoint Matrix (14 Endpoints)

All live HTTP tests are **BLOCKED** on this host because PHP `8.2+`, MySQL/MariaDB, and a staging server are unavailable. Run [verify_staging.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/verify_staging.php) on staging to execute all 14 endpoints automatically:

| # | Service | Status | Blocking Reason |
| :--- | :--- | :--- | :--- |
| 1 | `userCreate` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 2 | `userLogin` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 3 | `userLogout` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 4 | `userData` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 5 | `viewCreate` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 6 | `viewDisplay` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 7 | `viewUpdate` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 8 | `viewRefresh` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 9 | `viewDelete` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 10 | `historySummary` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 11 | `historyStudent` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 12 | `historySync` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 13 | `analyticsReport` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
| 14 | `groupComparison` | **BLOCKED** | No PHP 8.2+ / MySQL runtime |
