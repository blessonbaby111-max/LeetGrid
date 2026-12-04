# Security Test Results

## 1. Executed Static & Bundle Security Checks

| Check | Status | Observed Result |
| :--- | :--- | :--- |
| **Bundle Secret Exposure Check** | **PASSED** | Built `frontend/dist/assets/index-*.js` (`437,343` bytes) checked for `DB_PASS` / `db_password` / `3308` → `False`. |
| **Frontend Session Token Storage Removal** | **PASSED** | Confirmed zero `localStorage.getItem` / `localStorage.setItem` calls for `sessionID` in `frontend/src/`. |
| **Credentialed Requests & CSRF Header in Bundle** | **PASSED** | Confirmed `withCredentials` and `X-CSRF-Token` are compiled into `frontend/dist/assets/index-*.js`. |
| **CSRF & Origin Protection Audit** | **FIXED & VERIFIED IN CODE** | Added [csrf.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/csrf.php) + `api.php` `Origin`/`Referer` enforcement + HMAC `X-CSRF-Token` validation on `userLogout`, `viewCreate`, `viewDelete`. |

---

## 2. Runtime Security Tests Blocked by Missing PHP / MySQL

The following live HTTP security tests could **not** be executed because PHP and MySQL are unavailable on this host:

| Security Test Case | Status | Verification Command (Run on PHP 8.2+ / MySQL Host) |
| :--- | :--- | :--- |
| **HttpOnly Cookie Issuance** | **Not Executed (Blocked)** | `curl -i -c cookies.txt -X POST http://localhost:8000/api.php -d "service=userLogin&username=...&password=..."` → inspect `Set-Cookie: sessionID=...; HttpOnly; SameSite=Lax` (and `Secure` under HTTPS). |
| **Session Persistence & Logout Invalidation** | **Not Executed (Blocked)** | Call `service=userData` with `-b cookies.txt`, then `service=userLogout` with `X-CSRF-Token`, then retry `service=userData` with the same cookie → expect `{"success":false,"message":"AUTH_ERROR"}`. |
| **Expired Session Rejection** | **Not Executed (Blocked)** | Set `expireDate = DATE_SUB(NOW(), INTERVAL 1 MINUTE)` on test session row, call `service=userData` → expect `AUTH_ERROR`. |
| **Unauthenticated Request Rejection** | **Not Executed (Blocked)** | `curl -X POST http://localhost:8000/api.php -d "service=userData"` → expect `AUTH_ERROR`. |
| **CSRF Token Enforcement** | **Not Executed (Blocked)** | Call `service=viewCreate` / `service=viewDelete` / `service=userLogout` with valid cookie **without** `X-CSRF-Token` → expect HTTP `403` `"Invalid or missing CSRF token..."`. |
| **Allowed vs Disallowed CORS Origin & Preflight** | **Not Executed (Blocked)** | `curl -i -X OPTIONS -H "Origin: http://localhost:5173" http://localhost:8000/api.php` → expect `204` + `Access-Control-Allow-Origin: http://localhost:5173`; `-H "Origin: https://evil.example"` → expect `403`. |
| **Disallowed `POST` Origin/Referer Rejection** | **Not Executed (Blocked)** | `curl -i -X POST -H "Origin: https://evil.example" http://localhost:8000/api.php -d "service=userData"` → expect HTTP `403`. |
| **Login / Signup Rate Limiting** | **Not Executed (Blocked)** | Send `11` rapid invalid `userLogin` POSTs (or `6` `userCreate` POSTs) → expect HTTP `429` `"Too many attempts..."`. |
| **Malformed / Missing Input Handling** | **Not Executed (Blocked)** | Send empty `POST` body, invalid `viewID=abc`, `GET /api.php` (expect `405`), and `usersList` without commas → verify valid JSON with zero PHP HTML warnings. |
