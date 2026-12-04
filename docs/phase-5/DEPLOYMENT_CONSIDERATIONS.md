# Phase 5 Deployment Considerations

## 1. Zero New Infrastructure or Dependencies
- No Redis, queues, PDF server binaries (`dompdf`), or JS charting/PDF libraries were added.
- No database migration beyond Phase 4 (`001_phase4_historical_tracking.sql`) is required.

## 2. Query Performance & GraphQL Load Control
- `analyticsReport` and `groupComparison` **never** call LeetCode's external GraphQL API. They read exclusively from indexed `viewsList` (`userView_idx1`), indexed `studentSnapshots` (`idx_snapshot_view_date`), and existing local file caches (`Cacher`, up to 24h read fallback for analytics enrichment).
- `groupComparison` is bounded by the preserved `LIMIT 10` groups × `50` students ceiling, keeping per-request query counts small and predictable.

## 3. Production Bundle Size Note
- `vite build` noted that `dist/assets/index-*.js` reached `503.65 kB` (`155.68 kB` gzipped), slightly above Vite's default `500 kB` chunk warning threshold because Bootstrap JS, Axios, React Router, Toastify, and all pages bundle into one chunk. Route-based `React.lazy()` code-splitting can reduce initial bundle size in Phase 6 if desired.

## 4. Security & Export Safety
- `analyticsReport` and `groupComparison` enforce `HttpOnly` cookie auth, `Origin`/`Referer` checks, PDO prepared statements, and strict `userID` ownership filtering.
- CSV exports neutralize leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters on non-numeric cells to prevent spreadsheet formula injection.
- Print-to-PDF renders through React JSX (`@media print`) without server-side temp files or memory spikes.

## 5. Pre-Production Gate
- Complete the full PHP 8.2+ + MySQL staging runtime verification across Phases 2.1, 3, 4, and 5 before deploying to production.
