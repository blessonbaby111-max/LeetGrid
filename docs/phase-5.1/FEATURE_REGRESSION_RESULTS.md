# Feature Regression Results (Phases 3–5)

## 1. Executed Regression Tests

| Feature / Check | Status | Verification Scope |
| :--- | :--- | :--- |
| Frontend ESLint & Vite Production Build (after Phase 5.1 fixes) | **PASSED** | `npm run lint` (`0` errors/warnings), `npm run build` (`188` modules, `0` chunk warnings). |
| Solved Stats Normalization (`All`, `Easy`, `Medium`, `Hard`, `null` handling) | **PASSED** | Unit-tested in `test_stats.mjs`. |
| CSV Parsing, Quoted Commas, CRLF/LF/CR, BOM, Header Toggle & Validation | **PASSED** | Unit-tested in `test_csv_import.mjs`. |
| Leaderboard Ranking (`1, 1, 3` ties, `null`-last, sorting) | **PASSED** | Unit-tested in `test_analytics.mjs`. |
| Transparent Performance Score & Missing-Data Rules | **PASSED** | Unit-tested in `test_analytics.mjs`. |
| Activity Classification (`active`, `no_recent_activity`, `declined`, `insufficient_data`) | **PASSED** | Unit-tested in `test_analytics.mjs`. |
| CSV Formula Injection Neutralization (`=`, `+`, `-`, `@`) | **PASSED** | Unit-tested in `test_analytics.mjs`. |
| Topic-Wise Analytics Unavailable State | **PASSED (Inspection)** | Verified no fabricated topic data; displays explicit unavailable explanation in `AnalyticsSuite.jsx`. |

---

## 2. Live Runtime & E2E Feature Matrix (Blocked by Missing PHP / MySQL)

All live runtime end-to-end feature tests requiring PHP + MySQL are **BLOCKED**:
- **Auth**: Registration, login, refresh persistence, logout, unauthorized rejection → **BLOCKED**
- **Phase 3**: Live streak/active days/solved counts display, CSV import preview in browser, `viewUpdate` (rename, add/remove students, 50-user cap), `viewRefresh` (individual + group), CSV download in browser → **BLOCKED**
- **Phase 4**: First snapshot creation, same-day duplicate prevention, `daily_sync.php`, daily/weekly/monthly deltas, missing-date handling, manual `historySync` → **BLOCKED**
- **Phase 5**: Live `analyticsReport` (weekly/monthly), `groupComparison` (ownership + 10-group limit), Print-to-PDF browser dialog → **BLOCKED**
