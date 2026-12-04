# Phase 1 Report – Repository Setup, Codebase Analysis & Initial Execution

## 1. Repository & Project Overview

- **Source Repository:** `https://github.com/AdelSrour/leetcode-monitor`
- **Local Directory:** `C:\Users\jisha\.gemini\antigravity\scratch\leetcode-monitor`
- **Objective:** Inspect, configure, and prepare the existing LeetCode Monitor application for incremental extension into a faculty-based LeetCode student progress monitoring system (up to 100 students).

---

## 2. Repository Architecture

The application is a decoupled **React (Vite) SPA** communicating via HTTP `POST` (`application/x-www-form-urlencoded`) with a **native PHP single-entrypoint API** backed by **MySQL (PDO)** and **LeetCode's GraphQL API** (`https://leetcode.com/graphql/`).

### Backend (`backend/`)
- `backend/public/api.php`: Single API router. Sets `Content-Type: application/json` and dispatches `$_POST["service"]` (`userCreate`, `userLogin`, `userLogout`, `userData`, `viewDisplay`, `viewCreate`, `viewDelete`) to the corresponding controller.
- `backend/core/database.php`: `Database` class using PDO (`mysql:host=localhost;dbname=lcmtr;charset=utf8mb4`) with `select()`, `query()`, and `lastInsertId()`.
- `backend/core/model.php`: Base `Model` class extending `Database` with lazy `initDB()` and `db_select()`, `db_insert()`, `db_lastID()`.
- `backend/core/validators.php`: Input validators (`validateViewID`, `validateViewName`, `validateUsers`, `validateUsername`, `validateEmail`, `validatePassword`, `validateSessionID`).
  - `validateUsers()` currently enforces a **50-user limit per view** and extracts usernames from `leetcode.com/u/<username>/` URLs or raw `username,title` lines.
  - `validateViewName()` truncates view names at 20 characters.
- `backend/core/responser.php`: JSON response helpers `derror()`, `dsuccess()`, and `dauth()` (`"AUTH_ERROR"`).
- `backend/app/controllers/`: Controller scripts that validate input, authenticate `sessionID` via `UserSession`, and invoke models.
- `backend/app/models/`:
  - `userCreate.php`: Registers faculty/user accounts in `usersList` using `password_hash(..., PASSWORD_DEFAULT)`.
  - `userLogin.php`: Verifies password via `password_verify()` and creates a 24-hour session token in `usersSessions`.
  - `userLogout.php`: Destroys the session.
  - `userSession.php`: Validates `sessionID`, `HTTP_USER_AGENT`, and `expireDate > NOW()`.
  - `userData.php`: Returns the user's `username`, `email`, and up to 10 recent views from `viewsList`.
  - `viewCreate.php`: Inserts a new monitoring group into `viewsList`.
  - `viewDelete.php`: Deletes a monitoring group.
  - `viewDisplay.php`: Checks file cache (3600s TTL), otherwise loads `usersList` from `viewsList`, calls `Leetcode::initRequest()`, caches, and returns JSON.
- `backend/app/services/`:
  - `leetcode.php`: `Leetcode` extends `Profile`; uses `curl_multi` to POST `userProfileCalendar` GraphQL queries to `https://leetcode.com/graphql/` (`$rps = 5`, `$defaultMonths = 3`).
  - `profile.php`: Parses GraphQL responses into monthly `activedays`, `profileimg`, `ranking`, `solved`, `username`, `usertitle`, and `ontrack`.
  - `cacher.php`: File-based cache in `sys_get_temp_dir()` (`<viewID>_<userID>_lcmtr.tmp`).

### Frontend (`frontend/`)
- `frontend/package.json`: React `^19.0.0`, React DOM `^19.0.0`, React Router DOM `^7.5.0`, Axios `^1.8.4`, Bootstrap `^5.3.3`, FontAwesome Free `^6.7.2`, React Toastify `^11.0.5`, Vite `^6.2.0`.
- `frontend/src/main.jsx`: Routes `/` (`Landing`), `/login` (`Login`), `/signup` (`Signup`), and authenticated layout `<App />` with `/dashboard` (`Home`) and `/w/:viewID` (`Dashboard`).
- `frontend/src/App.jsx`: Checks `localStorage.getItem("sessionID")`, calls `service=userData`, redirects to `/login` on failure, and renders `Navbar` + `<Outlet />`.
- `frontend/src/pages/Login/Login.jsx` & `Signup.jsx`: Authentication forms.
- `frontend/src/pages/Navbar/Navbar.jsx`: Sidebar navigation, logout, and saved monitoring views.
- `frontend/src/pages/Home/Home.jsx`: Monitor creation form (`viewCreate`) supporting manual textarea input and `.csv` file import.
- `frontend/src/pages/Dashboard/Dashboard.jsx`: Fetches `viewDisplay`, computes `ontrack` over the last `N` days (default 3; options 1, 2, 3, 7, 14, 30), splits users into **Out of track Users** and **On Track Users**, and supports CSV export and `viewDelete`.
- `frontend/src/components/ViewCard/ViewCard.jsx`: Displays each student's avatar, title, global ranking, external LeetCode profile link, and 3-month active-day calendar grids.

---

## 3. Existing Features

- User registration (`userCreate`), login (`userLogin`), and logout (`userLogout`) with 24-hour DB-backed session tokens.
- Creating monitoring groups (`viewsList`) via textarea or `.csv` import.
- Fetching LeetCode profile & submission calendar data via GraphQL (`curl_multi`).
- 1-hour file-based caching per `(viewID, userID)`.
- Dashboard filtering by recent `N`-day activity (`On Track` vs `Out of track`) and CSV export.

---

## 4. Existing Database Structure

Defined in `backend/database/db_script.txt` (database `lcmtr`, InnoDB):

1. `usersList`
   - `userID` (`bigint`, PK, `AUTO_INCREMENT`)
   - `username` (`varchar(45)`, `NOT NULL`, `UNIQUE`)
   - `email` (`varchar(320)`, `UNIQUE`)
   - `password` (`varchar(256)`)
2. `usersSessions`
   - `sessionID` (`varchar(256)`, PK)
   - `userID` (`bigint`, FK -> `usersList.userID` `ON DELETE CASCADE ON UPDATE CASCADE`)
   - `ipAddress` (`varchar(256)`), `userAgent` (`longtext`), `creationDate` (`datetime`), `expireDate` (`datetime`)
3. `viewsList`
   - `viewID` (`bigint`, PK, `AUTO_INCREMENT`)
   - `userID` (`bigint`, FK -> `usersList.userID` `ON DELETE CASCADE ON UPDATE CASCADE`)
   - `viewName` (`mediumtext`)
   - `usersList` (`longtext` — JSON array of `[username, userTitle]` pairs)
   - `lastUpdate` (`datetime`)

---

## 5. Environment Configuration

Verified on the local Windows machine:

| Tool | Status | Version / Details |
| :--- | :--- | :--- |
| **Git** | Installed | `2.51.2.windows.1` |
| **Node.js** | Installed | `v26.1.0` |
| **npm** | Installed | `11.15.0` |
| **XAMPP (PHP + MariaDB)** | **Installed & Running** | `PHP 8.2.12` (`curl`, `pdo_mysql` enabled); XAMPP MariaDB `10.4.32` running on port `3308` |
| **MySQL (existing)** | Installed | `8.0.44` (`:3306`) and `9.6.0` (`:3307`) in `C:\Program Files\MySQL` |
| **Composer** | Not installed | Not required (no `composer.json` in `backend/`) |

---

## 6. Installation & Setup Instructions

### Database Setup
1. Start MySQL Server (or XAMPP MySQL) on port `3306`.
2. Import `backend/database/db_script.txt` into MySQL:
   ```sql
   SOURCE C:/Users/jisha/.gemini/antigravity/scratch/leetcode-monitor/backend/database/db_script.txt;
   ```
3. Configure credentials in `backend/core/database.php`:
   - `$host = 'localhost'`
   - `$db = 'lcmtr'`
   - `$user = '<your_mysql_user>'`
   - `$pass = '<your_mysql_password>'`

### Backend Startup (PHP)
1. Install **XAMPP** (https://www.apachefriends.org/) or **PHP 8.x** with `pdo_mysql` and `curl` enabled in `php.ini`.
2. Start the PHP built-in server from `backend/public/`:
   ```powershell
   cd C:\Users\jisha\.gemini\antigravity\scratch\leetcode-monitor\backend\public
   php -S localhost:8000
   ```
   *(Note: If running Vite on `http://localhost:5173` and PHP on `http://localhost:8000`, CORS headers may need to be checked/added during live testing if browser requests are blocked.)*

### Frontend Setup & Startup
1. `frontend/.env` has been created with:
   ```env
   VITE_APP_TITLE="LeetCode Monitor"
   VITE_APP_URL="http://localhost:5173"
   VITE_API_URL="http://localhost:8000/api.php"
   ```
2. Install dependencies and start Vite:
   ```powershell
   cd C:\Users\jisha\.gemini\antigravity\scratch\leetcode-monitor\frontend
   npm install
   npm run dev
   ```

---

## 7. Issues Discovered & Fixed

1. **Missing PHP Runtime:** Installed **XAMPP 8.2.12** (`C:\xampp\php\php.exe` with `pdo_mysql` and `curl`).
2. **MySQL Port Conflict (`3306` & `3307`):** Ports `3306` and `3307` were already in use by existing MySQL `8.0.44` and `9.6.0` instances. Configured XAMPP MariaDB on port **`3308`** in `C:\xampp\mysql\bin\my.ini` and imported `backend/database/db_script.txt` into `lcmtr`.
3. **PHP 8.2 `private __destruct()` Warning:** `Database::__destruct()` in `backend/core/database.php` was `private`, causing PHP 8.2 to emit an HTML warning that corrupted JSON API responses. Changed to `public function __destruct()`.
4. **CORS Headers:** Added `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`, and `Access-Control-Allow-Headers: Content-Type, Accept` (plus `OPTIONS` preflight handling) in `backend/public/api.php` for Vite (`http://localhost:5173`) -> PHP (`http://localhost:8000`).
5. **LeetCode cURL Compression (`zstd`/`br`):** `backend/app/services/leetcode.php` sent `Accept-Encoding: gzip, deflate, br, zstd` while XAMPP PHP cURL could not decode `zstd`, yielding `null` JSON. Switched to `CURLOPT_ENCODING = ""` and fixed `while (!empty($this->mh_handlers))` batching.
6. **PHP 8.2 Null-Safety & TypeError in `profile.php`:** Added null-coalescing guards in `backend/app/services/profile.php`, fixed `submitStats` path (`$response->data->matchedUser->submitStats->acSubmissionNum`), and removed `htmlspecialchars()` on the `$solved` array.
7. **npm Registry `ECONNRESET`:** `https://registry.npmjs.org/` reset connections on this machine; installed all 155 `frontend` packages using `https://registry.npmmirror.com`.

---

## 8. Changes Made

- Cloned `https://github.com/AdelSrour/leetcode-monitor` into `C:\Users\jisha\.gemini\antigravity\scratch\leetcode-monitor`.
- Created `frontend/.env` (`VITE_APP_TITLE`, `VITE_APP_URL`, `VITE_API_URL`).
- Updated `backend/core/database.php` (`127.0.0.1:3308`, `lcmtr`, `root`, empty password, `public __destruct()`).
- Updated `backend/public/api.php` (added CORS headers and `OPTIONS` handling).
- Updated `backend/app/services/leetcode.php` (fixed `CURLOPT_ENCODING` and `curl_multi` batch loop).
- Updated `backend/app/services/profile.php` (PHP 8.2 null-safety and `$solved` array handling).
- Created `PHASE_1_REPORT.md`.

---

## 9. Tests Performed & Results

| Check / Test | Result | Details |
| :--- | :--- | :--- |
| Database import (`db_script.txt`) | **Passed** | Imported into `lcmtr` on `127.0.0.1:3308`; verified `userslist`, `userssessions`, `viewslist` |
| PHP Backend Server (`:8000`) | **Passed** | `PHP 8.2.12 Development Server` running at `http://localhost:8000` |
| `userCreate` & `userLogin` | **Passed** | Created `faculty1` and verified 64-char `sessionID` returned |
| `userData` & `viewCreate` | **Passed** | Created monitoring group `CS101 Test` (`viewID = 1`) with `neal_wu`, `lee215`, `awice` |
| `viewDisplay` (LeetCode GraphQL) | **Passed** | Retrieved live profiles: `neal_wu` (ranking `661273`), `lee215` (ranking `98552`), `awice` (ranking `275`) |
| `npm install` & `npm run build` | **Passed** | Installed 155 packages; `vite build` succeeded (`176 modules`, `2.56s`) |
| Vite Dev Server (`:5173`) | **Passed** | Serving `http://localhost:5173/` (`HTTP 200`) |
| Automated Browser UI E2E | **Not Run (Tool Unavailable)** | `chrome_devtools` MCP is unavailable in this session; verify `http://localhost:5173/login` in your browser |

---

## 10. Remaining Issues

- Interactive browser UI verification was not automated because `chrome_devtools` MCP is unavailable in this session; open `http://localhost:5173/login` in your browser (`faculty1` / `Password123!`) to visually confirm.
