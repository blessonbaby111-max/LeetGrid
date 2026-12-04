# Existing Features & Test Verification

## 1. Feature Inventory (All 13 Audited Capabilities)

| # | Feature | Status | Summary |
| :--- | :--- | :--- | :--- |
| 1 | User registration and login | **Implemented** | Signup & login forms with bcrypt/default hashing and 24h session tokens |
| 2 | User authentication and session management | **Implemented** | `localStorage` `sessionID` checked on `/dashboard` & `/w/:viewID`; logout deletes session |
| 3 | Creating and deleting monitoring groups | **Implemented (Partial UX)** | Create & delete supported; sidebar capped at 10 views; no edit/rename |
| 4 | Adding LeetCode usernames to groups | **Implemented (Creation Only)** | Up to 50 usernames/URLs added at creation time; no add/remove on existing groups |
| 5 | Importing usernames through CSV | **Partially Implemented** | Reads raw `.csv` file text into textarea; no CSV parser or header handling |
| 6 | Fetching LeetCode public profile info | **Implemented** | Server-side `curl_multi` POST to `https://leetcode.com/graphql/` |
| 7 | Displaying profile pictures & global rankings | **Implemented** | Avatar (`avatar.png` fallback) and formatted global ranking in `ViewCard` |
| 8 | Displaying LeetCode activity calendars | **Implemented (With Bugs)** | 3-month day-number grid; drops prior-year months in Jan/Feb; no submission counts |
| 9 | Displaying active days and streak info | **Partially Implemented** | Active/missed days per month shown; `streak` & `totalActiveDays` queried but dropped |
| 10 | Filtering students based on recent activity | **Implemented** | Client-side filter (`1, 2, 3, 7, 14, 30` consecutive days, excluding today) |
| 11 | Identifying active and inactive students | **Implemented** | Splits cards into "Out of track Users" and "On Track Users" |
| 12 | Exporting student monitoring info to CSV | **Implemented (Basic)** | Downloads `leetcode_export.csv` with status, title, username (no escaping/metrics) |
| 13 | Caching LeetCode API responses | **Implemented (Local Only)** | 3600s temp-file cache per `(viewID, userID)` in `sys_get_temp_dir()` |

---

## 2. Detailed Feature Breakdown

### 2.1 User Registration and Login
- **What it does**: Allows instructors to register with username, email, and strong password, then log in to obtain a 64-character hex `sessionID`.
- **Frontend files**: [Signup.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Signup/Signup.jsx), [Login.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Login/Login.jsx)
- **Backend files**: [userCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userCreateController.php), [userCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userCreate.php), [userLoginController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLoginController.php), [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php), [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php)
- **Database tables**: `usersList`, `usersSessions`
- **Status**: **Implemented** (note: `userLogin.php` hardcodes `lcmtr.` database prefix, and `userLoginController.php` rejects valid passwords if password policy regex changes).

### 2.2 User Authentication and Session Management
- **What it does**: Protected routes call `service=userData` on mount using `localStorage.getItem("sessionID")`. Protected backend controllers validate `sessionID` format and verify `sessionID`, `HTTP_USER_AGENT`, and `expireDate > NOW()` in `usersSessions`. Logout deletes the session row and clears `localStorage`.
- **Frontend files**: [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx), [Navbar.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Navbar/Navbar.jsx)
- **Backend files**: [userSession.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userSession.php), [userDataController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userDataController.php), [userData.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userData.php), [userLogoutController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLogoutController.php), [userLogout.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogout.php)
- **Database tables**: `usersSessions`, `usersList`
- **Status**: **Implemented** (`HttpOnly` cookie session code in `userLogin.php` is commented out in favor of `localStorage`).

### 2.3 Creating and Deleting Monitoring Groups
- **What it does**: Instructors create a named group (`viewName`, truncated to 20 chars + `...`) with a list of students, navigate to `/w/:viewID`, view up to 10 recent groups in the sidebar, and delete a group after a `confirm()` dialog.
- **Frontend files**: [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx), [Navbar.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Navbar/Navbar.jsx), [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)
- **Backend files**: [viewCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewCreateController.php), [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php), [viewDeleteController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDeleteController.php), [viewDelete.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDelete.php), [userData.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userData.php)
- **Database tables**: `viewsList`
- **Status**: **Implemented** (missing: editing/updating groups, pagination beyond 10 views, cache invalidation on delete).

### 2.4 Adding LeetCode Usernames to Monitoring Groups
- **What it does**: Accepts one entry per line (`username`, `username,custom name`, `https://leetcode.com/u/user`, or `https://leetcode.com/u/user,custom name`), encodes newlines as `{:}`, validates up to 50 usernames (`[A-Za-z0-9_-]{3,20}`), and stores `[username, userTitle]` pairs as JSON.
- **Frontend files**: [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx)
- **Backend files**: [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php) (`validateUsers`), [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php)
- **Database tables**: `viewsList` (`usersList` JSON column)
- **Status**: **Implemented at creation time only** (cannot add/remove individual students after creation; `validators.php` accesses `$user[1]` without checking existence when no comma is present).

### 2.5 Importing Usernames Through CSV
- **What it does**: Clicking "Import from CSV" opens a `.csv` file picker, reads the file as plain text via `FileReader`, and populates the textarea directly (`document.getElementById('usersList').value = text`).
- **Frontend files**: [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx) (lines 132–147)
- **Backend files**: Reuses `validateUsers()` on form submit
- **Database tables**: `viewsList`
- **Status**: **Partially implemented** — does not parse CSV syntax (headers, quoted commas, extra columns, BOM, or whitespace cleanup).

### 2.6 Fetching LeetCode Public Profile Information
- **What it does**: On `viewDisplay`, loads student pairs from `viewsList` and sends concurrent GraphQL `userProfileCalendar` POST requests to `https://leetcode.com/graphql/` in batches of 5.
- **Frontend files**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)
- **Backend files**: [viewDisplayController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDisplayController.php), [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php), [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php), [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Database tables**: `viewsList`
- **Status**: **Implemented** (note: Easy/Medium/Hard solved counts are retrieved into `solved` and returned in JSON, but unused by the frontend).

### 2.7 Displaying Profile Pictures and Global Rankings
- **What it does**: Displays each student's LeetCode `userAvatar` (or local `avatar.png` fallback), display title (custom title or LeetCode `realName`), formatted global `ranking`, and external link to `https://leetcode.com/u/<username>/`.
- **Frontend files**: [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx)
- **Backend files**: [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Database tables**: None (live/cached API data)
- **Status**: **Implemented**.

### 2.8 Displaying LeetCode Activity Calendars
- **What it does**: `Profile::genProfile()` converts `submissionCalendar` UNIX timestamps into day numbers for the current and preceding 2 months (`$defaultMonths = 3`). `ViewCard` renders each month as a grid of day numbers `1..monthDays` highlighting active days.
- **Frontend files**: [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx)
- **Backend files**: [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Database tables**: None
- **Status**: **Implemented with bugs** (drops previous-year active days in January/February because of `$year == $currYear` check; does not display per-day submission counts).

### 2.9 Displaying Active Days and Streak Information
- **What it does**: Shows active days visually in the 3-month grid plus a per-month missed-day counter (`X days` or `onTrack`).
- **Frontend files**: [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx)
- **Backend files**: [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php), [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Database tables**: None
- **Status**: **Partially implemented** — active/missed days per month work, **but `streak`, `totalActiveDays`, `activeYears`, and `dccBadges` are requested in the GraphQL query in `leetcode.php` yet completely ignored in `profile.php` and absent from the UI**.

### 2.10 Filtering Students Based on Recent Activity
- **What it does**: `Dashboard.jsx` lets the user choose `1`, `2`, `3` (default), `7`, `14`, or `30` days (`updateOnTrackStatus(data, lastNDays)`). Walking backward from yesterday (`totalDays - 1`), a student is marked `ontrack = true` only if they had at least one submission on **every single day** in that `N`-day window.
- **Frontend files**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx) (lines 138–175, 266–276)
- **Backend files**: None (purely client-side re-computation; backend sets an unused default `ontrack` on line 87 of `profile.php`)
- **Database tables**: None
- **Status**: **Implemented**.

### 2.11 Identifying Active and Inactive Students
- **What it does**: Renders two separate card sections: **Out of track Users** (`user.ontrack == false`) at the top and **On Track Users** (`user.ontrack == true`) below.
- **Frontend files**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx) (lines 257–319)
- **Backend files**: None (computed on frontend from `activedays`)
- **Database tables**: None
- **Status**: **Implemented**.

### 2.12 Exporting Student Monitoring Information to CSV
- **What it does**: Clicking "Export" runs `exportCSV(users)`, generating a client-side `Blob` CSV (`leetcode_export.csv`) grouping `OFF-TRACK` and `ON-TRACK` students with `Status`, `Name`, and `Leetcode Profile` columns.
- **Frontend files**: [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx) (lines 178–209)
- **Backend files**: None
- **Database tables**: None
- **Status**: **Implemented** (lacks CSV field quoting/escaping, exports HTML-encoded titles, omits ranking/solved/active-day metrics).

### 2.13 Caching LeetCode API Responses
- **What it does**: `viewDisplay.php` checks `Cacher::getcache(3600)`. On hit, returns cached JSON string directly; on miss, queries LeetCode and stores the full `dsuccess(...)` response in `sys_get_temp_dir() . "/" . $viewID . "_" . $userID . "_lcmtr.tmp"`.
- **Frontend files**: None
- **Backend files**: [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php), [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php)
- **Database tables**: None
- **Status**: **Implemented** (no manual cache-bust/refresh endpoint; `delcache()` is never called).

---

## 3. Local Environment Testing Results

Tested on Windows (`Node.js v22.21.1`, `npm 10.9.4`) without modifying any source code:

| Test Case | Result | Observed Output / Notes |
| :--- | :--- | :--- |
| **Frontend Lint (`npm run lint`)** | **Failed (exit 1)** | 5 ESLint errors (`useEffect`, `navg`, `useOutletContext`, `useContext` unused vars) and 4 `react-hooks/exhaustive-deps` warnings across `App.jsx`, `ViewCard.jsx`, `Dashboard.jsx`, `Home.jsx`, `Landing.jsx`, `Login.jsx`, `Signup.jsx`. |
| **Frontend Production Build (`vite build`)** | **Passed** | Built 176 modules in `2.04s` (tested to scratch `--outDir` to preserve repo state); outputs `index.html`, JS (`436.50 kB`), CSS (`309.87 kB`), and font assets. |
| **Frontend Dev Server (`vite --port 5173`)** | **Passed** | Ready in `313 ms`; `GET http://localhost:5173/` returned HTTP `200`. |
| **Backend PHP Server Startup** | **Not Tested (Unavailable)** | PHP runtime (`php.exe`) is not installed on this machine. |
| **Database Connection & Schema Import** | **Not Tested (Unavailable)** | MySQL / MariaDB server is not installed or running on this machine. |
| **End-to-End Flows** (Register, Login, Create Group, Add Usernames, Live LeetCode Fetch, Activity Filters, CSV Import/Export, Logout) | **Not Tested (Blocked by Missing PHP & MySQL)** | Could not execute live API or browser E2E flows without PHP and MySQL; behavior documented from full source inspection. |
