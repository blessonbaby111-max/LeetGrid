# Security Improvements

## 1. Previous Security Issues (Phase 1 Audit)

1. **Hardcoded Database Credentials & Schema Prefix**: Credentials lived in `backend/core/database.php`, and `userLogin.php` hardcoded `lcmtr.`.
2. **Session Token in `localStorage`**: `sessionID` was returned in JSON and stored in `localStorage`, making it readable by any XSS script.
3. **Wildcard CORS (`Access-Control-Allow-Origin: *`)**: Any third-party site could issue requests against the API.
4. **Raw Database Errors Returned to Clients**: `database.php`, `userLogin.php`, and `viewCreate.php` exposed PDO exception messages in API JSON responses.
5. **No Rate Limiting**: `userLogin` and `userCreate` allowed unlimited brute-force and registration attempts.
6. **Login-Time Password Complexity Regex**: `userLoginController.php` leaked password rules and risked rejecting legacy accounts.
7. **Missing Input Guards**: Controllers accessed `$_POST[...]` keys directly, and `validators.php` accessed `$user[1]` without bounds checking.
8. **Brittle User-Agent Locking & Unbounded Session Table**: `UserSession::auth()` broke on browser minor-version updates and expired rows in `usersSessions` were never cleaned up.

---

## 2. Changes Implemented

### Session Security (`HttpOnly` Cookies)
- **Cookie-Based Transport**: [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php) now issues the 64-character CSPRNG `sessionID` (`bin2hex(random_bytes(32))`) exclusively in an `HttpOnly` cookie via [cookies.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/cookies.php) and no longer returns the raw token in the JSON response body.
- **Cookie Attributes**:
  - `httponly => true` (blocks `document.cookie` access)
  - `secure` controlled by `COOKIE_SECURE` (`auto` enables `Secure` automatically on HTTPS or `X-Forwarded-Proto: https`; production `.env` should set `true`)
  - `samesite` configurable via `COOKIE_SAMESITE` (default `Lax`; automatically enforces `Secure` if `None`)
- **Frontend Cleanup**: Removed all `localStorage.getItem`/`setItem` session handling across `App.jsx`, `Login.jsx`, `Navbar.jsx`, `Home.jsx`, and `Dashboard.jsx` (and clears any legacy `localStorage.sessionID` token on load/login/logout). All Axios calls use `withCredentials: true` via [client.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/api/client.js).
- **Session Lifecycle**:
  - `UserSession::auth()` ([userSession.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userSession.php)) enforces `expireDate > NOW()` and opportunistically purges expired rows from `usersSessions`.
  - Removed rigid exact `HTTP_USER_AGENT` matching so legitimate users are not logged out by browser auto-updates, while continuing to record `ipAddress` and `userAgent` on session creation.
  - `userLogout.php` deletes the server-side DB row and clears the `sessionID` cookie; failed auth checks also clear stale cookies.

### CORS Configuration
- [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php) validates `$_SERVER['HTTP_ORIGIN']` against the `CORS_ALLOWED_ORIGINS` allowlist.
- Emits `Access-Control-Allow-Origin: <matched origin>`, `Vary: Origin`, and `Access-Control-Allow-Credentials: true` only for allowlisted origins.
- Rejects disallowed `OPTIONS` preflight origins with HTTP `403`, allows valid preflights with HTTP `204`, and rejects non-`POST` methods with HTTP `405`.

### Credential Handling & Error Privacy
- Moved DB credentials out of source code into environment variables via [env.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/env.php) and excluded `.env` files in [.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/.gitignore).
- Disabled PHP error display (`ini_set('display_errors', '0')`) on `api.php` and added [logger.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/logger.php) to write detailed PDO exceptions privately server-side while returning generic error strings to clients.

### Rate Limiting & Input Validation
- Added [rateLimiter.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/rateLimiter.php) protecting `userLogin` (default 10 attempts / 300s per IP) and `userCreate` (default 5 attempts / 300s per IP), returning HTTP `429` with a JSON error message.
- Added safe `?? ''` checks on all `$_POST` parameters, strict `ctype_digit()` on `viewID`, `validateLoginPassword()` on login, and RFC 4180 CSV cell quoting in [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx).

---

## 3. Remaining Security Risks

1. **CSRF on Cookie-Authenticated `POST` Requests**: Using `SameSite=Lax` blocks cross-site form/fetch cookie transmission in modern browsers across different sites, **unless** `COOKIE_SAMESITE=None` is used for cross-domain deployments (where an explicit CSRF token / Origin check should be added). Even with `Lax`, adding explicit `Origin`/`Referer` enforcement on state-changing `POST` endpoints or a double-submit CSRF token is recommended in Phase 3.
2. **Account Enumeration on Registration**: `userCreate.php` still returns distinct messages for existing username vs existing email (preserved for UX compatibility).
3. **File-Based Rate Limiter Scope**: Local file rate limiting is per-server-instance; behind a reverse proxy, `REMOTE_ADDR` may be the proxy IP unless trusted `X-Forwarded-For` handling is configured, and multi-instance deployments would need shared storage (DB or Redis).
4. **No Rate Limiting on `viewDisplay`**: Authenticated users can trigger uncached `viewDisplay` LeetCode fetches repeatedly for newly created monitors.
5. **No Automated Security/Penetration Test Execution Locally**: Because PHP and MySQL are not installed on this host, live runtime tests of cookies, CORS headers, and rate limits remain to be verified on a PHP/MySQL environment.
