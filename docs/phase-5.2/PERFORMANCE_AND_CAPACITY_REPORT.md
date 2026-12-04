# Performance and Capacity Report

## 1. Concurrency Benchmark Tooling Prepared

Created [load_test.mjs](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/load_test.mjs) (verified locally with `node --check` and `--dry-run` → `LOAD_TEST_SCRIPT_READY` using `Node.js v22.21.1`).

The script logs in `N` concurrent faculty sessions (`10`, `25`, `50`), exercises cached/DB-backed endpoints (`userData`, `historySummary`, `analyticsReport`, `groupComparison`) without hammering LeetCode, cleans up all test sessions via `userLogout`, and prints:
- Total requests, error count, error rate (`%`)
- Throughput (`RPS`)
- Latency distribution (`min`, `avg`, `p95`, `max` ms)

---

## 2. Concurrency Test Results

| Test Tier | Target Concurrency | Status | Measured Latency / Error Rate / CPU / Memory / DB Load |
| :--- | :--- | :--- | :--- |
| Tier 1 | `10` concurrent faculty sessions | **BLOCKED** | Not executed — no live PHP + MySQL staging server available. |
| Tier 2 | `25` concurrent faculty sessions | **BLOCKED** | Not executed — no live PHP + MySQL staging server available. |
| Tier 3 | `50` concurrent faculty sessions | **BLOCKED** | Not executed — no live PHP + MySQL staging server available. |

> [!IMPORTANT]
> Per project rules, no capacity numbers or latency metrics are claimed or estimated prior to executing `load_test.mjs` against an actual staging server.

---

## 3. Commands to Execute on Staging
```bash
node deploy/staging/load_test.mjs --api=https://staging.example.com/api.php --origin=https://staging.example.com --username=<test_faculty> --password=<test_pw> --viewId=1 --concurrency=10 --requests=100
node deploy/staging/load_test.mjs --api=https://staging.example.com/api.php --origin=https://staging.example.com --username=<test_faculty> --password=<test_pw> --viewId=1 --concurrency=25 --requests=250
node deploy/staging/load_test.mjs --api=https://staging.example.com/api.php --origin=https://staging.example.com --username=<test_faculty> --password=<test_pw> --viewId=1 --concurrency=50 --requests=500
```
