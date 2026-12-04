# LeetCode Integration Verification

## 1. Static Code Inspection ([leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php), [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php))

- **Endpoint & Query**: `POST https://leetcode.com/graphql/` (`userProfileCalendar` operation requesting `profile`, `submitStatsGlobal.acSubmissionNum`, `userCalendar`).
- **Batching & Timeouts**: Incremental `curl_multi` batches of `$rps = 5` with `250ms` inter-batch delay, `CURLOPT_CONNECTTIMEOUT = 10`, `CURLOPT_TIMEOUT = 20`, and `CURLM_CALL_MULTI_PERFORM` handling.
- **Error & Unavailable Profile Handling**:
  - Checks per-handle `curl_errno($ch)`, HTTP status codes (`< 200 || >= 300`), empty bodies, and `json_last_error()`.
  - Sets `hadTransportFailure = true` on network/403/429/5xx failures so transient outages do **not** poison the 1-hour `Cacher` file.
  - Unavailable profiles (`matchedUser === null`) keep `solvedStats`, `streak`, `totalActiveDays`, `activeToday`, and `recentActivity` as `null` (never fabricated `0`s).
- **Year-Boundary Calendar Fix**: `Profile::genProfile()` sets UTC before date calculations and keys 3-month buckets by `YYYY-MM`.

---

## 2. External API Limitations & Runtime Status

- **Live GraphQL Execution Status**: **BLOCKED** (PHP + `php-curl` not installed on this machine, and sandbox restricts external network access).
- **Documented Limitations**:
  1. `leetcode.com/graphql/` is an unofficial, unauthenticated endpoint subject to Cloudflare challenges, IP rate limiting (HTTP `429`), and unannounced schema changes.
  2. `userProfileCalendar` does **not** return individual problem submissions or topic tags.
  3. Staging verification must test live public profile retrieval (`neal_wu`, `lee215`, plus a non-existent handle) from the target PHP host's egress IP.
