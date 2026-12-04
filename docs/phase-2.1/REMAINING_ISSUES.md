# Remaining Issues (Post–Phase 2.1)

## 1. Environment & Verification Blockers
1. **PHP 8.2+ and MySQL/MariaDB Runtime Missing on Local Audit Host**:
   - **Impact**: `php -l`, PDO connectivity, `HttpOnly` cookie round-trip, `X-CSRF-Token` enforcement, CORS headers, rate limiting, and all 13 live E2E flows remain unverified at runtime.
   - **Next Action**: Execute the test procedures in [BACKEND_TEST_RESULTS.md](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/docs/phase-2.1/BACKEND_TEST_RESULTS.md) and [SECURITY_TEST_RESULTS.md](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/docs/phase-2.1/SECURITY_TEST_RESULTS.md) on a host with PHP 8.2+ and MySQL/MariaDB before starting Phase 3.

## 2. Architectural & Security Items Deferred to Phase 3+
1. **Cross-Tab CSRF Token Bootstrap Behavior**:
   - `csrfToken` is stored in JS memory per browser tab; on page reload or opening a new tab, `App.jsx` automatically fetches `csrfToken` via `userData` before rendering `Home`/`Dashboard`/`Navbar`, so authenticated tabs always obtain a valid token. No action needed unless unauthenticated pages ever call CSRF-protected actions.
2. **Multi-Instance `CSRF_SECRET`, Cache & Rate Limiter Storage**:
   - If `CSRF_SECRET` is omitted from environment variables, [csrf.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/csrf.php) generates `backend/storage/csrf.key` on the local disk; multi-node deployments must configure a shared `CSRF_SECRET` environment variable.
   - File-based caching (`cacher.php`) and file-based rate limiting (`rateLimiter.php`) are single-host mechanisms.
3. **Unaddressed Feature Gaps (Out of Scope for Phase 2 / 2.1)**:
   - `solved` (Easy/Medium/Hard) counts, `streak`, and `totalActiveDays` are still not displayed in `ViewCard.jsx`.
   - Monitor editing (rename / add / remove students), true CSV import parsing, manual cache refresh button, and lifting the 50-user / 10-group limits remain scheduled for Phase 3.
4. **Automated Test Suite**:
   - The project still lacks an automated PHPUnit / integration test suite and headless browser E2E suite.
