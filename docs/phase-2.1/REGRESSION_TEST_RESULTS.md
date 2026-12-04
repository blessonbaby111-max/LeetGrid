# Regression Test Results

## 1. Frontend Regression Checks (Executed)

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| **ESLint** | `npm run lint` | **PASSED** (`exit 0`) | 0 errors, 0 warnings after Phase 2.1 CSRF/auth updates. |
| **Production Build** | `npm run build` | **PASSED** (`exit 0`) | 177 modules bundled cleanly in `2.99s`. |
| **Vite Dev Server & Routes** | `vite --port 5173` + `curl.exe` | **PASSED** | `/`, `/login`, `/signup`, `/dashboard`, `/w/1` all returned HTTP `200`. |

---

## 2. End-to-End & Feature Regression Matrix (13 Core Features)

Because PHP, MySQL, and a live browser-to-backend connection are unavailable on this host, **live E2E execution of the 13 features could not be performed**. Each feature's code-level readiness after Phase 2.1 edits is tracked below:

| # | Feature | Code-Level Verification | Live E2E Status |
| :--- | :--- | :--- | :--- |
| 1 | Faculty registration | `Signup.jsx` → `apiPost` → `userCreate` | **Not Executed (Blocked: No PHP/MySQL)** |
| 2 | Faculty login | `Login.jsx` → `HttpOnly` cookie + in-memory `csrfToken` | **Not Executed (Blocked: No PHP/MySQL)** |
| 3 | Faculty logout | `Navbar.jsx` → `userLogout` + `X-CSRF-Token` + cookie/token clear | **Not Executed (Blocked: No PHP/MySQL)** |
| 4 | Monitoring group creation | `Home.jsx` → `viewCreate` + `X-CSRF-Token` (50-user cap preserved) | **Not Executed (Blocked: No PHP/MySQL)** |
| 5 | Monitoring group listing | `App.jsx` → `userData` → `Navbar.jsx` (10-view limit preserved) | **Not Executed (Blocked: No PHP/MySQL)** |
| 6 | Adding LeetCode usernames | `Home.jsx` + `validateUsers()` (comma-optional fixed) | **Not Executed (Blocked: No PHP/MySQL)** |
| 7 | LeetCode profile fetching | `viewDisplay` → `Leetcode` batched `curl_multi` | **Not Executed (Blocked: No PHP/MySQL)** |
| 8 | Profile picture & ranking display | `ViewCard.jsx` (safe `N/A` fallback for missing ranking) | **Not Executed (Blocked: No PHP/MySQL)** |
| 9 | Activity calendar display | `Profile::genProfile()` UTC + `YYYY-MM` buckets → `ViewCard.jsx` | **Not Executed (Blocked: No PHP/MySQL)** |
| 10 | Recent activity filtering | `Dashboard.jsx` `updateOnTrackStatus()` (`1, 2, 3, 7, 14, 30` days) | **Not Executed (Blocked: No PHP/MySQL)** |
| 11 | CSV import | `Home.jsx` `FileReader` → `usersList.current.value` | **Not Executed (Blocked: No PHP/MySQL)** |
| 12 | CSV export | `Dashboard.jsx` `exportCSV()` with RFC 4180 quoting & `revokeObjectURL` | **Not Executed (Blocked: No PHP/MySQL)** |
| 13 | Monitoring group deletion | `Dashboard.jsx` → `viewDelete` + `X-CSRF-Token` + cache delete | **Not Executed (Blocked: No PHP/MySQL)** |
