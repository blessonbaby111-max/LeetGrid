# Security Runtime Test Results

## 1. Executed Security Checks

| Check | Status | Evidence |
| :--- | :--- | :--- |
| CSV Formula Injection Protection (`=`, `+`, `-`, `@`, `\t`, `\r`) | **PASSED** | Unit-tested in `test_analytics.mjs` (`ALL_PHASE5_ANALYTICS_UNIT_TESTS_PASSED`). |
| Frontend Bundle Secret Scan | **PASSED** | Verified zero DB passwords/ports in `frontend/dist/assets/*.js`. |

---

## 2. Live Staging Security Tests (Blocked by Unavailable PHP / MySQL / Staging Host)

All runtime HTTP security assertions are automated in [verify_staging.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/verify_staging.php) and await staging execution:

| Security Test | Status | Expected Staging Assertion |
| :--- | :--- | :--- |
| `HttpOnly` cookie & expiry (`Set-Cookie`) | **BLOCKED** | `Set-Cookie: sessionID=...; HttpOnly; SameSite=Lax` (plus `Secure` on HTTPS) |
| Missing / invalid `X-CSRF-Token` rejection | **BLOCKED** | HTTP `403` on state-changing routes |
| Disallowed `Origin` `OPTIONS` & `POST` rejection | **BLOCKED** | HTTP `403` |
| Cross-faculty group/report access isolation | **BLOCKED** | Faculty B denied on Faculty A's `viewID` (`viewDisplay`, `viewUpdate`, `analyticsReport`) |
| Auth & refresh rate limiting | **BLOCKED** | HTTP `429` after threshold |
| SQL injection payload handling | **BLOCKED** | Bound PDO parameters neutralize payloads safely |
| Private files inaccessible via HTTP | **BLOCKED** | Verify `GET /.env`, `GET /backend/core/database.php` return `404`/`403` under `backend/public/` DocumentRoot |
