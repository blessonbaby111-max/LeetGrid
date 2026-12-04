# Bugs Fixed During Phase 5.1 Verification

## 1. Stale Group State When Switching Monitoring Views (`/w/:viewID`)
- **Cause**: React Router reuses the mounted `<Dashboard />`, `<HistoricalProgress />`, and `<AnalyticsSuite />` component instances when navigating between `/w/1` and `/w/2`. Local state (`historyStudents`, `inspectedRow`, `reportData`, `selectedUsername`, `studentHistory`) persisted briefly or until manually reloaded, risking displaying Group 1's inspector/report state while viewing Group 2.
- **Affected File**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)
- **Impact**: Prevented cross-group UI state leakage when switching monitoring groups.
- **Fix**: Reset `historyStudents` (`setHistoryStudents([])`) inside `displayView()` and added `key={`hist-${viewID}`}` and `key={`analytics-${viewID}`}` on `<HistoricalProgress />` and `<AnalyticsSuite />`.
- **Verification**: `npm run lint` (`0` errors/warnings) and `npm run build` (**PASSED**).

## 2. Initial Frontend JS Bundle Exceeded 500 kB Warning Threshold
- **Cause**: [main.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.jsx) eagerly imported all page bundles (`Landing`, `Login`, `Signup`, `Home`, `Dashboard`, `AnalyticsSuite`, `HistoricalProgress`, `CsvImportPreview`) into a single `503.65 kB` initial bundle.
- **Affected File**: [main.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.jsx)
- **Impact**: Reduced initial JS payload from `503.65 kB` to `422.20 kB` (`136.04 kB` gzipped) and eliminated Vite's bundle size warning while preserving all routes, auth, and loading states with zero new dependencies.
- **Fix**: Switched route page imports to built-in `React.lazy()` wrapped in `<Suspense>`.
- **Verification**: `npm run build` (**PASSED**, zero warnings) and `vite preview` served `/` and split assets (`HTTP 200`).

## 3. Backend Analytics Fallback Alignment for Pre-Phase-5 Cache Files
- **Cause**: Frontend `getActiveDaysInWindow()` fell back to `activedays[]` when reading older cached profiles without `recentActivity`, whereas [analyticsService.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/analyticsService.php) did not, which could cause temporary `insufficient_data` classifications in reports until the 1-hour cache expired.
- **Affected File**: [analyticsService.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/analyticsService.php)
- **Impact**: Aligns backend `analyticsReport` and `groupComparison` activity classifications with the frontend for legacy cached profiles.
- **Fix**: Added `deriveRecentActivityFromMonths()` fallback in `AnalyticsService::getCachedProfilesMap()`.
- **Verification**: Static PHP path/case/syntax review (**PASSED**; PHP runtime execution **BLOCKED** by missing PHP binary).
