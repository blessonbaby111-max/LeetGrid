# LeetCode Statistics & Manual Refresh Documentation

## 1. Data Sources (LeetCode GraphQL API)

All statistics come exclusively from LeetCode's public GraphQL endpoint (`https://leetcode.com/graphql/`) via the existing `userProfileCalendar` query in [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php):

- `matchedUser.profile`: `realName`, `userAvatar`, `ranking`
- `matchedUser.submitStatsGlobal.acSubmissionNum`: `difficulty` (`All`, `Easy`, `Medium`, `Hard`), `count`
- `matchedUser.userCalendar`: `streak`, `totalActiveDays`, `submissionCalendar`

No synthetic, estimated, or placeholder statistics are ever generated.

---

## 2. Solved Statistics (`solvedStats`)

- Extracted in [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php) into:
  ```json
  "solvedStats": {
    "total": 450,
    "easy": 200,
    "medium": 180,
    "hard": 70
  }
  ```
- Displayed on each student card in [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx) under **Problems Solved** (`All`, `Easy`, `Med`, `Hard`) and aggregated across valid loaded profiles in the **Group Problems Solved** KPI card in [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx).
- [leetcodeStats.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/leetcodeStats.js) falls back to `userData.solved` if reading an older Phase 2 cache entry.
- Unavailable or failed profiles retain `null` values and render as `N/A`.

---

## 3. Streak & Total Active Days

- **Backend**: `Profile::genProfile()` reads `userCalendar.streak` and `userCalendar.totalActiveDays` when numeric (`null` otherwise; never inferred from partial calendar data).
- **Frontend**: Displayed in a separate **Activity Metrics** box (`Streak: Xd`, `Active Days: Y`) clearly distinguished from **Problems Solved**, alongside the existing 3-month active-day calendar grid.

---

## 4. Manual Refresh & Caching (`service=viewRefresh`)

- **Controller / Model**: [viewRefreshController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewRefreshController.php) → [viewRefresh.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewRefresh.php)
- **Modes**:
  1. **Full Group Refresh** (omitted `username`): Deletes `<viewID>_<userID>_lcmtr.tmp`, fetches all group members in batches of `5` (`250ms` delay between batches), and updates cache (unless `hadTransportFailure` occurred). Enforces `REFRESH_GROUP_COOLDOWN_SEC` (default `30s`).
  2. **Single-Student Refresh** (`username` provided): Verifies `username` belongs to the authenticated user's monitor, sends **1** GraphQL request, patches that student's entry in the existing cache file if present, and updates `cachedAt`. Enforces `REFRESH_USER_COOLDOWN_SEC` (default `10s`).
- **Security**: Requires `HttpOnly` `sessionID` cookie, `UserSession::auth()`, `X-CSRF-Token`, `Origin`/`Referer` validation, and SQL `userID` ownership scoping.

---

## 5. Missing or Unsupported LeetCode Information

- **Individual Problem Submission History** (problem titles, timestamps, accepted/rejected submission list, language): Not requested by `userProfileCalendar` and **not available** in this architecture.
- **Historical Months Beyond 3 Months**: The activity calendar intentionally displays the trailing 3 months (`$defaultMonths = 3`), while `totalActiveDays` reflects LeetCode's returned calendar total.
- **Private / Non-Existent Profiles**: When `matchedUser` is `null`, LeetCode returns no stats/calendar; cards display `"Unavailable"` and `"LeetCode profile not found or unavailable"`.
