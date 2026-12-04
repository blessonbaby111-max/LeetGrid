# Phase 2 Test Results

## 1. Environment Summary

- **Machine OS**: Windows
- **Installed & Available**: Node.js `v22.21.1`, npm `10.9.4`, Git
- **Not Installed on This Machine**: PHP (`php.exe`), MySQL / MariaDB server

---

## 2. Tests Performed & Observed Results

### Frontend Checks
| Test | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| **ESLint (`npm run lint`)** | `npm run lint` in `frontend/` | **PASSED** (`exit 0`) | 0 errors, 0 warnings (down from 5 errors, 4 warnings in Phase 1). |
| **Production Build (`npm run build`)** | `npm run build` (`vite build`) | **PASSED** (`exit 0`) | 177 modules transformed in `2.09s`; produced `dist/index.html`, CSS (`309.87 kB`), JS (`436.93 kB`), and font assets. |
| **Dev Server & SPA Route Check** | `vite --port 5173` + `curl.exe` | **PASSED** | `/`, `/login`, and `/dashboard` all returned HTTP `200`. |

### Static Code Verification
| Check | Result | Details |
| :--- | :--- | :--- |
| **Debug `console.log` / `localStorage` Token Check** | **PASSED** | Verified zero `console.log` calls and zero `localStorage.getItem`/`setItem` session calls remain in `frontend/src/`. |
| **Hardcoded Credential / Schema Check** | **PASSED** | Verified zero hardcoded ports (`3308`), passwords, or `lcmtr.` schema prefixes remain in `backend/` PHP files. |
| **`.gitignore` Verification** | **PASSED** | `git status` confirms `backend/.env` and `frontend/.env` are excluded from Git while `.env.example` templates are present. |

---

## 3. Tests That Could Not Be Performed

Because **PHP** and **MySQL/MariaDB** are not installed on this local machine, the following tests could **not** be executed and are **not claimed as passing**:

1. **Backend PHP Syntax Validation** (`php -l` across `backend/`).
2. **Database Connection & Schema Verification** (`Database` PDO connection via `backend/.env` to MySQL `lcmtr`).
3. **API & Authentication Tests**:
   - `userCreate`, `userLogin` (`HttpOnly` cookie issuance + rate limit), `userData`, `userLogout`
   - CORS `OPTIONS` preflight and disallowed-origin rejection
   - Protected endpoint rejection (`AUTH_ERROR`) when cookie is missing, malformed, or expired
4. **End-to-End Functional & Error-Case Tests**:
   - Creating a monitoring group (`viewCreate`), adding LeetCode usernames, CSV import
   - Live LeetCode profile fetch (`viewDisplay`), 3-month calendar rendering, activity filter (`1–30` days), CSV export
   - Error cases: invalid login, expired session, invalid LeetCode username, unavailable LeetCode API / HTTP `429`, DB connection failure, missing/malformed `$_POST` parameters

---

## 4. Remaining Bugs / Verification Items

- **Live Runtime Smoke Test Required**: Once PHP `8.2+` (with `pdo_mysql`, `curl`, `mbstring`, `json`) and MySQL/MariaDB are available (e.g., via XAMPP, Laragon, Docker, or staging server), run `php -l` on all PHP files and execute the 10 functional tests plus error-case checks listed in Section 3.
- **Unverified External LeetCode Behavior Under Staging IP**: Live response handling (`200`, `429`, `403`, `matchedUser: null`) needs live verification from the target runtime environment.
