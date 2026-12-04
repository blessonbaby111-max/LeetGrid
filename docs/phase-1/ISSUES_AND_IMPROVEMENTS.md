# Issues, Deployment Blockers, and Recommended Improvements

> [!IMPORTANT]
> Per Phase 1 instructions, **no existing source files or database schemas were modified**. Every item below is documented from direct source inspection and local test runs, with impact and recommended fixes for later phases.

---

## 1. Existing Bugs

### 1.1 Year-Boundary Bug in 3-Month Activity Calendar
- **Location**: [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php#L39-L53)
- **Description**: `genProfile()` filters submissions with `if (($year == $currYear) && isset($months[$subMonth]))`. In January or February, the 3-month window includes November/December of the **previous** year, so all submissions from those prior-year months are discarded. Additionally, `$currentDate`, `$currYear`, and `$currMonth` are computed *before* `date_default_timezone_set('UTC')` inside the loop.
- **Impact**: Students appear to have `0` active days in November/December during January/February, causing inaccurate "Out of track" classifications and incorrect `missedDays`.
- **Suggested Solution**: Set `date_default_timezone_set('UTC')` once before reading `$currentDate`, key `$months` by `"YYYY-MM"` (not month name alone), and check exact `"Y-m"` keys.

### 1.2 Undefined Array Key Warning When Importing Plain Usernames (No Comma)
- **Location**: [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php#L43-L48)
- **Description**: `validateUsers()` runs `$user = explode(",", $user);` and immediately accesses `$userTitle = trim($user[1]);` without checking `isset($user[1])`.
- **Impact**: In PHP 8.x, every line without a comma (e.g., `neal_wu` or `https://leetcode.com/u/neal_wu`) emits `Warning: Undefined array key 1`. If `display_errors` is enabled, HTML warning text prepends to the JSON response and breaks `axios` JSON parsing.
- **Suggested Solution**: Use `$userTitle = isset($user[1]) ? trim($user[1]) : '';`.

### 1.3 View Name Truncation Appends `...` at Exactly 20 Characters & Double-Escaping
- **Location**: [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php#L17-L22), [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php#L56)
- **Description**: `validateViewName()` truncates to 20 chars and checks `mb_strlen(...) >= 20` (so a 20-char name gets `...` appended). It also calls `htmlspecialchars()` before DB insert, and `viewDisplay.php` calls `htmlspecialchars()` *again* on read.
- **Impact**: Names containing `&`, `'`, or `"` are double-encoded (e.g., `&amp;amp;`) in JSON and rendered literally in React.
- **Suggested Solution**: Store raw validated text in DB (relying on PDO prepared statements for SQLi safety and React JSX escaping for XSS safety), and apply `mb_strlen()` length check before truncating.

### 1.4 CSV Export Corrupts Commas/Quotes and Exports HTML Entities
- **Location**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx#L178-L209)
- **Description**: `exportCSV()` builds CSV lines via raw string interpolation (`` `OFF-TRACK,${user.usertitle},${user.username}` ``) without RFC 4180 quoting, leaves a `console.log(user)` call, never revokes `URL.createObjectURL(blob)`, and outputs HTML-escaped `usertitle` values from `profile.php` (e.g., `&#039;`).
- **Impact**: Names with commas break column alignment in Excel/Sheets; apostrophes/ampersands appear as HTML entities.
- **Suggested Solution**: Implement proper RFC 4180 CSV cell quoting, stop HTML-encoding JSON strings in `profile.php`, remove `console.log`, and call `URL.revokeObjectURL()`.

### 1.5 Unhandled `null` on `userData` Miss & Missing POST Field Guards
- **Location**: [userData.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userData.php#L48), [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx#L63-L65), all controllers
- **Description**: `userData::listAll()` returns `dsuccess(NULL)` if no user matches; `App.jsx` passes `null` to `JSON.parse(userData)` and reads `userData.views`, throwing an uncaught `TypeError`. Controllers also access `$_POST[...]` without `isset()` / `?? ''`.
- **Impact**: Crashes the React render tree on edge-case DB states and triggers PHP warnings on malformed requests.
- **Suggested Solution**: Return `dauth()` or `derror(...)` when user row is missing; validate required POST keys cleanly before reading them.

### 1.6 Per-Handle cURL Error & HTTP Status Checking Bug
- **Location**: [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php#L94-L99)
- **Description**: Checks `curl_multi_errno($this->mh)` instead of per-request `curl_errno($ch)` and HTTP status code (`curl_getinfo($ch, CURLINFO_HTTP_CODE)`), and sets no `CURLOPT_TIMEOUT` / `CURLOPT_CONNECTTIMEOUT`.
- **Impact**: HTTP `429` (rate limit) or `403` (Cloudflare block) responses yield `null` JSON with no clear error message, and hung connections can exhaust PHP `max_execution_time`.
- **Suggested Solution**: Inspect `curl_errno($ch)` and HTTP status per handle, and configure explicit connect/request timeouts.

### 1.7 `viewDelete` Does Not Invalidate Cache and Always Reports Success
- **Location**: [viewDelete.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDelete.php#L16-L28), [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php#L22-L24)
- **Description**: Deleting a monitor never calls `Cacher::delcache()` (and `delcache()` lacks `file_exists()` before `unlink()`). Also `delete()` checks `$delete->success` (query execution) rather than `rowCount()`.
- **Impact**: Orphaned cache `.tmp` files remain in `sys_get_temp_dir()`, and deleting a non-existent `viewID` reports success.
- **Suggested Solution**: Remove the cache file on delete (with `file_exists()` guard) and verify affected rows where appropriate.

### 1.8 ESLint Failures and Missing React Hook Dependencies
- **Location**: `frontend/src/` (5 errors, 4 warnings reported by `npm run lint`)
- **Description**: Unused imports/variables (`useEffect` in `ViewCard.jsx`, `navg` in `Landing.jsx`, `useOutletContext` in `Login.jsx` & `Signup.jsx`, `useContext` in `Signup.jsx`), `useEffect` dependency warnings, and missing React `key` on `<>...</>` fragment inside `Navbar.jsx` `.map()`. Also `Landing.jsx` prevents direct access to any public landing page by immediately redirecting to `/dashboard`.
- **Impact**: Blocks CI lint gates and risks subtle React state/re-render issues.
- **Suggested Solution**: Clean up unused imports, stabilize callbacks with `useCallback` or appropriate effect deps, and fix JSX keys.

### 1.9 `Model` Opens Duplicate PDO Connections
- **Location**: [model.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/model.php#L2-L11)
- **Description**: `Model extends Database` *and* maintains a separate `$this->database = new Database()`.
- **Impact**: Every model instantiation opens two MySQL connections per HTTP request (one unused on `$this`, one on `$this->database`), doubling connection pool pressure under concurrent users.
- **Suggested Solution**: Either share a singleton PDO instance or use composition (`Model` does not extend `Database`) instead of both inheritance and composition.

---

## 2. Security Weaknesses

| Severity | Finding | Location | Impact & Suggested Solution |
| :--- | :--- | :--- | :--- |
| **High** | **Hardcoded DB credentials & no `.env` config** | [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php#L7-L12) | Credentials live directly in source code. Move DB config to environment variables (`getenv()`/`$_ENV`) outside version control. |
| **High** | **Session token stored in `localStorage`** | [Login.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Login/Login.jsx#L78), [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx#L32) | Any XSS vulnerability can steal `sessionID`. Prefer `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cookies (plus CSRF tokens if cross-site). |
| **High** | **Permissive Wildcard CORS** | [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php#L9) | `Access-Control-Allow-Origin: *` (added in working tree) permits any origin to invoke the API. Restrict to explicit allowed origin(s) via configuration. |
| **Medium** | **Raw PDO/SQL errors leaked to clients** | [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php#L30), [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php#L65), [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php#L32) | Exposes internal DB host/port/table/SQL errors to attackers. Log detailed exceptions server-side and return generic error messages. |
| **Medium** | **No rate limiting / brute-force protection** | `api.php`, `userLogin`, `userCreate`, `viewDisplay` | Enables credential stuffing, account enumeration (distinct duplicate username/email messages), and LeetCode API quota abuse. Add IP/account rate limiting. |
| **Medium** | **Password policy applied on login** | [userLoginController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLoginController.php#L5) | Calling `validatePassword()` on login leaks policy rules and locks out legacy accounts if rules ever change. Only validate non-empty string on login. |
| **Low** | **Stale `usersSessions` rows never purged; User-Agent lock** | [userSession.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userSession.php#L18-L23) | Expired sessions accumulate indefinitely; strict `HTTP_USER_AGENT` equality breaks sessions on browser auto-updates and crashes if header is absent. |
| **Low** | **`frontend/.env` not gitignored** | [.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/.gitignore), [frontend/.gitignore](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.gitignore) | Only `*.local` is ignored, risking accidental commit of environment-specific URLs (no secrets currently in `.env`, only `VITE_*` public vars). |

---

## 3. Missing Functionality & Technical Limitations

1. **Unused Retrieved LeetCode Metrics**:
   - `streak`, `totalActiveDays`, `activeYears`, `dccBadges` are fetched in GraphQL (`leetcode.php`) but discarded by `profile.php` and not displayed.
   - `solved` (`All`, `Easy`, `Medium`, `Hard` counts) is returned in `viewDisplay` JSON but never rendered in `ViewCard.jsx` or exported in CSV.
2. **No Individual Submission History**: `userProfileCalendar` only gives daily aggregate submission counts (`submissionCalendar`). Problem names, timestamps, difficulties, and submission statuses are not fetched.
3. **No Group Editing / Student Management**: Cannot rename a monitor, add/remove individual students, or edit student display titles after creation.
4. **Hard Limits**:
   - Maximum **50 students per monitor** (`validateUsers()`), limiting larger class cohorts.
   - Sidebar shows only **10 most recent monitors** (`LIMIT 10` in `userData.php`).
5. **Weak CSV Import**: `Home.jsx` dumps raw file text into the textarea without CSV parsing, header skipping, or format validation feedback.
6. **Inflexible "On Track" Logic**: `Dashboard.jsx` requires solving at least one problem *every single day* for `N` consecutive days (excluding today). Instructors cannot filter by "active at least once in last N days" or "minimum X problems solved".
7. **No Manual Refresh / Force Sync**: Users must wait up to 1 hour (`3600s`) for cached `viewDisplay` data to expire.
8. **Data Model Limitation**: Storing students as JSON inside `viewsList.usersList` prevents SQL-level querying, historical analytics, deduplication, or per-student metadata.

---

## 4. Deployment Readiness Assessment

**Current Verdict: NOT READY for production deployment without configuration and code fixes.**

### Deployment Blockers
1. **Hardcoded Local Database Config & Schema Prefix**:
   - `backend/core/database.php` hardcodes `127.0.0.1:3308`, `lcmtr`, `root`, empty password.
   - `backend/app/models/userLogin.php` hardcodes `lcmtr.usersList` and `lcmtr.usersSessions`, which fails if a managed MySQL host assigns a different database name.
2. **Missing Backend Environment Configuration**: No `.env` or environment-variable support for DB credentials, CORS allowed origin, debug mode, or cache directory.
3. **Ephemeral Temp-File Caching (`sys_get_temp_dir()`)**: Unsuitable for multi-instance, containerized (without shared volume), or serverless PHP deployments, and caches partial/failed LeetCode responses for 1 hour.
4. **SPA Routing Fallback Required**: `createBrowserRouter` uses clean paths (`/login`, `/dashboard`, `/w/:viewID`). Static hosting without rewrite fallback to `index.html` will return `404` on page refresh.
5. **External LeetCode GraphQL Fragility**:
   - `leetcode.com/graphql/` is an unofficial, unauthenticated endpoint subject to Cloudflare/WAF challenges and rate limits.
   - `$rps = 5` batches 5 concurrent requests with **zero delay between batches**; large groups or multiple simultaneous instructors can trigger HTTP 429/403 blocks from the server's shared IP.
6. **No Automated Tests or CI/CD**: No PHP unit/integration tests, no frontend tests, and `npm run lint` currently fails.

### Required Hosting Environment (Current Stack)
- **Frontend**: Static web hosting / CDN (Nginx, Apache, Vercel, Netlify, Cloudflare Pages) serving `frontend/dist/` built via Node.js (`npm run build`), configured with SPA fallback to `index.html` and HTTPS.
- **Backend**: PHP `8.2+` (with `pdo_mysql`, `curl`, `mbstring`, `json`) behind Nginx + PHP-FPM or Apache (`mod_php` / FPM), with document root pointed strictly to `backend/public/` so `backend/app/` and `backend/core/` are not publicly accessible (note: `backend/database/` should also be excluded from web root).
- **Database**: Managed MySQL `8.x` or MariaDB `10.4+` with `lcmtr` schema imported and TLS/credentials injected via environment variables.

---

## 5. Recommended Future Phases (Post–Phase 1)

- **Phase 2 — Stabilization, Security & Config Externalization (Pre-Deployment)**:
  - Externalize backend DB/CORS/app settings via environment variables; remove hardcoded `lcmtr.` prefixes in `userLogin.php`.
  - Fix PHP 8 warnings (`validators.php`), year-boundary calendar bug (`profile.php`), double `htmlspecialchars` encoding, duplicate PDO connections (`model.php`), and raw DB error leakage.
  - Fix ESLint errors, add `vite.config.js` / hosting SPA rewrite rules, and review session security (`HttpOnly` cookies or hardened token handling + rate limiting).
- **Phase 3 — Core Feature Completion (Without Changing Stack)**:
  - Expose already-fetched `solved` (Easy/Medium/Hard) counts, `streak`, and `totalActiveDays` in `profile.php` and `ViewCard.jsx`.
  - Add proper CSV parser for import and RFC 4180 escaping + metric columns for CSV export.
  - Add monitor editing (rename, add/remove students), remove arbitrary `LIMIT 10` / 50-user constraints cleanly (with paced LeetCode throttling + manual refresh button).
- **Phase 4 — Production Deployment & Observability**:
  - Replace/upgrade `sys_get_temp_dir()` caching (persistent DB/Redis cache or controlled app cache dir with cache invalidation on edit/delete), add structured server logging, and deploy frontend + PHP backend + managed MySQL with smoke tests.
