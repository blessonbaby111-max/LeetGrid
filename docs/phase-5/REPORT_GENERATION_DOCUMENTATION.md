# Weekly & Monthly Report Generation & Export

## 1. Weekly & Monthly Reports (`service=analyticsReport`)

Implemented in [analyticsReportController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/analyticsReportController.php) and [analyticsReport.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/analyticsReport.php).

- **Data Reuse (Zero Extra GraphQL Calls)**: Reuses stored `studentSnapshots` (21-day lookback for Weekly, 60-day lookback for Monthly) and existing cached `viewDisplay` data (`Cacher`) without calling LeetCode's API during report generation.
- **Weekly Report Contents**:
  - Total monitored students, active/inactive/declined/insufficient-data counts
  - Aggregate Total, Easy, Medium, and Hard solved counts
  - Verified weekly solved-count delta with exact `earliestFromDate → latestToDate` and student coverage
  - Top verified progress improvers, students with no recent activity, declined students, and insufficient-data students
- **Monthly Report Contents**:
  - Monthly (`30d+`) solved-count and difficulty-wise changes, student consistency breakdown, top improvers, declined students, and 60-day timeline chart (`TrendChart`).

---

## 2. CSV Report Export (Formula-Injection Safe)

- **Quick Dashboard Export** ([Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)) and **Weekly/Monthly Report Export** ([AnalyticsSuite.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/AnalyticsSuite.jsx)) both use `escapeCsvCellSafe()` from [analytics.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/analytics.js).
- **Fields Included in Report CSV**: Group Name, Report Period, Report Date Range, Student Name, LeetCode Username, Total Solved, Easy, Medium, Hard, Activity Status, Current Streak, Total Active Days, Period Progress, and Performance Score.
- **Spreadsheet Formula Injection Protection**: Non-numeric values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` before RFC 4180 double-quote escaping.

---

## 3. PDF Report Export (Zero-Dependency Print-to-PDF)

- **Implementation**: [PrintableReportModal.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/PrintableReportModal.jsx) + `@media print` rules in [AnalyticsSuite/styles.css](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/styles.css).
- **Dependency Decision**: Chosen over adding `jspdf` or `dompdf` so **zero third-party PDF dependencies** are introduced and report content renders through React JSX (XSS-safe).
- **Included Sections**: Report title, monitoring group name & ID, UTC generation timestamp, selected period & comparison dates, group summary cards, full student performance table, and missing-data/scoring notes.
