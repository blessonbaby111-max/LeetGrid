# LeetCode Live Integration Test Results

## 1. Execution Status

| Test Case | Status | Reason / Notes |
| :--- | :--- | :--- |
| Public LeetCode GraphQL profile retrieval (`userProfileCalendar`) | **BLOCKED** | PHP + `php-curl` unavailable on host and sandbox has no external network access. |
| Batched requests (`rps = 5`, `250ms` pacing) & timeouts | **BLOCKED** | Static inspection **PASSED**; live execution requires staging PHP egress. |
| 1-hour `Cacher` hit/miss & `viewRefresh` cooldowns | **BLOCKED** | Requires live PHP staging runtime. |
| Unavailable / invalid profile isolation (other students still render) | **BLOCKED** | Requires live PHP staging runtime; automated check included under `--live-leetcode` in [verify_staging.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/verify_staging.php). |
| No student LeetCode passwords requested or stored | **PASSED (Inspection)** | Verified schema (`viewsList`, `studentSnapshots`) and `Home`/`Dashboard`/`leetcode.php` store only public usernames/URLs. |
