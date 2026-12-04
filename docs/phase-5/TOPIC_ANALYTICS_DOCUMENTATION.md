# Topic-Wise Analytics Documentation

## 1. Current Data Availability Assessment

Inspected [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php) and [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php):

- The application queries LeetCode's `userProfileCalendar` GraphQL operation, which returns:
  - `profile` (`realName`, `userAvatar`, `ranking`)
  - `submitStatsGlobal.acSubmissionNum` (`All`, `Easy`, `Medium`, `Hard` aggregate counts)
  - `userCalendar` (`activeYears`, `streak`, `totalActiveDays`, `dccBadges`, `submissionCalendar`)
- **Result**: Topic-level problem counts (Arrays, Strings, Hashing, Sorting and Searching, Two Pointers, Sliding Window, Linked Lists, Stacks and Queues, Trees, Graphs, Greedy Algorithms, Dynamic Programming, Backtracking, Bit Manipulation, SQL) are **NOT retrieved** by `userProfileCalendar` and **NOT stored** in `studentSnapshots`.

---

## 2. Implemented Behavior

Per project accuracy rules:
- **Zero Fabricated Data**: Topic counts are **not** estimated or inferred from aggregate Easy/Medium/Hard totals.
- **Explicit Unavailable State**: The **Topic Analytics** tab in [AnalyticsSuite.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/AnalyticsSuite/AnalyticsSuite.jsx) renders a clear informational notice explaining why topic-wise breakdowns are currently unavailable.

---

## 3. Future Integration Requirements (Phase 6+)

To add verified topic analytics in a future phase:
1. Verify LeetCode's public GraphQL `matchedUser(username) { tagProblemCounts { fundamental { tagName problemsSolved } intermediate { ... } advanced { ... } } }` endpoint in a live PHP staging environment (confirming rate limits, null-safety, and unauthenticated availability).
2. Add a non-destructive `studentTopicSnapshots` table (or JSON column) if historical topic tracking is desired.
3. Update `Leetcode` / `Profile` to batch and cache `tagProblemCounts` safely without breaking existing `userProfileCalendar` flows.
