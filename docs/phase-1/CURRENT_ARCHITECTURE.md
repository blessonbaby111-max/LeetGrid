# Current Architecture

## 1. Overview

**LeetCode Monitor** (originally by Adel Srour, MIT License) is a decoupled client-server web application built for instructors and coaches to track LeetCode submission activity across groups of students from a single dashboard.

```
┌─────────────────────────┐       HTTP POST (form-urlencoded)       ┌─────────────────────────────┐
│   React + Vite SPA      │ ──────────────────────────────────────► │  Native PHP Single Router   │
│   (frontend/)           │ ◄────────────────────────────────────── │  backend/public/api.php     │
│   Bootstrap + Axios     │             JSON Responses              └──────────────┬──────────────┘
└─────────────────────────┘                                                        │
                                                        ┌──────────────────────────┼──────────────────────────┐
                                                        ▼                          ▼                          ▼
                                            ┌───────────────────────┐  ┌───────────────────────┐  ┌───────────────────────┐
                                            │   MySQL / MariaDB     │  │   Local Temp Cache    │  │  LeetCode GraphQL API │
                                            │   Database: lcmtr     │  │   sys_get_temp_dir()  │  │  leetcode.com/graphql │
                                            │   (via PDO)           │  │   (*_lcmtr.tmp, 1h)   │  │  (via curl_multi)     │
                                            └───────────────────────┘  └───────────────────────┘  └───────────────────────┘
```

> [!NOTE]
> The local repository working tree contains uncommitted local-environment adjustments compared to `origin/main` in `backend/core/database.php`, `backend/public/api.php`, `backend/app/services/leetcode.php`, and `backend/app/services/profile.php`, plus untracked `frontend/.env` and `PHASE_1_REPORT.md`. These are documented as observed without modification.

---

## 2. Technology Stack (Verified from Source)

| Layer | Technology | Verified Version / Details | Source Reference |
| :--- | :--- | :--- | :--- |
| **Frontend UI** | React | `^19.0.0` (`react`, `react-dom`) | [package.json](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/package.json) |
| **Build Tool** | Vite | `^6.2.0` (`@vitejs/plugin-react` `^4.3.4`) | [package.json](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/package.json), [vite.config.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/vite.config.js) |
| **Routing** | React Router DOM | `^7.5.0` (`createBrowserRouter`) | [main.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.jsx) |
| **Styling & Icons** | Bootstrap & FontAwesome | `bootstrap ^5.3.3`, `@fortawesome/fontawesome-free ^6.7.2`, dark theme (`data-bs-theme="dark"`), local Fira Code `.woff2` fonts | [index.html](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/index.html), [main.css](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.css) |
| **HTTP Client** | Axios | `^1.8.4` | [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx) |
| **Notifications** | React Toastify | `^11.0.5` | [App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx) |
| **Linting** | ESLint | `^9.21.0` with `eslint-plugin-react-hooks` & `eslint-plugin-react-refresh` | [eslint.config.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/eslint.config.js) |
| **Backend Runtime** | Native PHP | No framework or Composer dependencies; relies on `pdo_mysql`, `curl`, `mbstring`, `json` | `backend/` |
| **Database** | MySQL / MariaDB | InnoDB schema `lcmtr` accessed via PHP `PDO` (`utf8mb4`) | [db_script.txt](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/db_script.txt), [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php) |
| **External API** | LeetCode Public GraphQL | `https://leetcode.com/graphql/` queried via `curl_multi` | [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php) |
| **Caching** | Local Filesystem | Temp-directory JSON file cache (`3600s` TTL) | [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php) |

---

## 3. Frontend Architecture (`frontend/`)

### Directory & File Structure
- [index.html](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/index.html): Entry HTML document setting `data-bs-theme="dark"` and mounting `#root`.
- [src/main.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.jsx): Loads Bootstrap CSS/JS, FontAwesome CSS, Fira Code fonts, global [main.css](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/main.css), and configures `createBrowserRouter`.
- [src/App.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/App.jsx): Authenticated layout wrapper. Validates `localStorage.getItem("sessionID")` via `service=userData`, redirects unauthenticated users to `/login`, and renders the responsive sidebar (`Navbar`) + `<Outlet context={{ userData, userViews, sessionRefresh }} />`.
- **Pages (`src/pages/`)**:
  - [Landing.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Landing/Landing.jsx): Immediately redirects `/` to `/dashboard` via `<Navigate to="/dashboard" replace />`.
  - [Login.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Login/Login.jsx): Sign-in form calling `service=userLogin` and storing the returned 64-char `sessionID` in `localStorage`.
  - [Signup.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Signup/Signup.jsx): Registration form validating password match client-side and calling `service=userCreate`.
  - [Navbar.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Navbar/Navbar.jsx): Sidebar displaying Dashboard link, Logout button (`service=userLogout`), and up to 10 saved monitor links (`/w/:viewID`).
  - [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx): "New monitor" creation form (`service=viewCreate`) with multiline textarea and `.csv` `FileReader` import.
  - [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx): Fetches `service=viewDisplay` for `:viewID`, computes consecutive-day `ontrack` status (`1, 2, 3, 7, 14, 30` days), splits users into **Out of track Users** and **On Track Users**, handles `exportCSV()` download, and deletes monitors (`service=viewDelete`).
- **Components (`src/components/`)**:
  - [ViewCard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/ViewCard/ViewCard.jsx): Renders each student's avatar (or fallback `src/assets/avatar.png`), title, global ranking, clickable `/username` link to `https://leetcode.com/u/<username>/`, and 3-month active-day grids.

### Frontend Routing
| Path | Component | Auth Behavior |
| :--- | :--- | :--- |
| `/` | `Landing` | Redirects to `/dashboard` |
| `/login` | `Login` | Public |
| `/signup` | `Signup` | Public |
| `/dashboard` | `App` → `Home` | Redirects to `/login` if `sessionID` missing or `userData` fails |
| `/w/:viewID` | `App` → `Dashboard` | Redirects to `/login` if `sessionID` missing or `userData` fails |
| `*` (errorElement) | `<Navigate to="/" replace />` | Redirects unknown routes to `/` |

### Environment Configuration
`frontend/.env` uses Vite `import.meta.env` variables:
- `VITE_APP_TITLE` — Browser document title prefix
- `VITE_APP_URL` — Application base URL (defined in `.env`, not referenced in `src/`)
- `VITE_API_URL` — Full URL of backend `api.php` endpoint

---

## 4. Backend Architecture (`backend/`)

The backend follows a lightweight custom MVC-like pattern with a single front-controller router.

### Directory & File Structure
- **Public Entrypoint (`backend/public/`)**:
  - [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php): Loads `core/*`, sets CORS headers (`Access-Control-Allow-Origin: *`, `POST, OPTIONS`) and `Content-Type: application/json`, and routes `$_POST["service"]` via a `switch` statement to one of 7 controllers.
- **Core Layer (`backend/core/`)**:
  - [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php): `Database` class managing PDO connection (`mysql:host=...;port=...;dbname=...;charset=utf8mb4`) with prepared statements (`ATTR_EMULATE_PREPARES => false`), `select()`, `query()`, and `lastInsertId()`.
  - [model.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/model.php): Base `Model` class extending `Database` (and also lazily instantiating `$this->database = new Database()` via `initDB()`), providing `db_select()`, `db_insert()`, and `db_lastID()`.
  - [responser.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/responser.php): JSON helpers `derror($msg)`, `dsuccess($msg)`, and `dauth()` (`message: "AUTH_ERROR"`).
  - [validators.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/validators.php): Procedural validation functions (`validateViewID`, `validateViewName`, `validateUsers`, `validateUsername`, `validateEmail`, `validatePassword`, `validateSessionID`) that call `die(derror(...))` or `die(dauth())` on failure.
- **Controllers (`backend/app/controllers/`)**:
  - `userCreateController.php`, `userLoginController.php`, `userLogoutController.php`, `userDataController.php`, `viewCreateController.php`, `viewDeleteController.php`, `viewDisplayController.php`.
  - Authenticated controllers validate `sessionID`, instantiate `UserSession($sessionID)`, verify `$session->auth() === true`, extract `$session->userID`, and invoke the target model.
- **Models (`backend/app/models/`)**:
  - `userCreate.php`, `userLogin.php`, `userLogout.php`, `userSession.php`, `userData.php`, `viewCreate.php`, `viewDelete.php`, `viewDisplay.php`.
- **Services (`backend/app/services/`)**:
  - [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php): `Leetcode` extends `Profile`; constructs concurrent cURL requests to LeetCode GraphQL in batches of `$rps = 5`.
  - [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php): `Profile::genProfile()` parses raw GraphQL JSON into normalized frontend-ready profile and 3-month active-day objects.
  - [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php): `Cacher` reads/writes `<viewID>_<userID>_lcmtr.tmp` in `sys_get_temp_dir()`.

---

## 5. API Communication & Request Lifecycle

1. Every frontend request is an HTTP `POST` to `VITE_API_URL` (`api.php`) with `Content-Type: application/x-www-form-urlencoded` and `Accept: application/json`.
2. `service` parameter in the form body selects the controller; `sessionID` is passed in the form body (never in cookies or `Authorization` headers).
3. Responses always return HTTP `200` (even for auth or validation failures) with JSON `{ "success": boolean, "message": string | object }`.
4. Note that `userData` returns a **double-JSON-encoded** `message` string (`dsuccess(json_encode($userInfo))` where `$userInfo["views"]` is itself `json_encode($viewList->data)`), requiring two `JSON.parse()` calls in `App.jsx`.

---

## 6. LeetCode Integration Architecture

- **Endpoint**: `https://leetcode.com/graphql/` (HTTP `POST`, `Content-Type: application/json`).
- **Headers**: Spoofs Firefox 136 browser headers (`User-Agent`, `Sec-Fetch-*`, `DNT`, `Sec-GPC`) with `CURLOPT_ENCODING = ""` (letting cURL negotiate supported compression).
- **GraphQL Operation**: `userProfileCalendar`
  ```graphql
  query userProfileCalendar($username: String!, $year: Int) {
    matchedUser(username: $username) {
      profile { realName userAvatar ranking }
      submitStats: submitStatsGlobal { acSubmissionNum { difficulty count } }
      userCalendar(year: $year) {
        activeYears
        streak
        totalActiveDays
        dccBadges { timestamp badge { name icon } }
        submissionCalendar
      }
    }
  }
  ```
- **Variables sent**: `['username' => $username]` (`$year` is omitted, so LeetCode defaults to the current rolling/calendar behavior).
- **Batching**: `Leetcode::initRequest()` adds one cURL handle per student (up to 50 per monitor) into a `curl_multi` handle, then `execRequest()` splices batches of `$rps = 5` and executes `curl_multi_exec` / `curl_multi_select` per batch (without any `sleep()` between batches).
- **Data Classification**:
  - **Retrieved & Displayed**: `userAvatar` (`profileimg`), `ranking`, `realName` (fallback when custom `usertitle` is empty), and `submissionCalendar` (mapped into last 3 months' active days).
  - **Retrieved & Returned in API, NOT Displayed in UI**: `submitStatsGlobal.acSubmissionNum` (returned as `solved` array containing All/Easy/Medium/Hard counts).
  - **Retrieved in GraphQL Query, Dropped by `Profile::genProfile()`**: `activeYears`, `streak`, `totalActiveDays`, `dccBadges`.
  - **Not Retrieved / Not Implemented**: Individual accepted submission history (problem titles, timestamps, languages, difficulty per problem), recent submissions list (`recentAcSubmissionList`), contest ratings, or topic tags.
- **Error Handling**: If `matchedUser` is `null` (invalid/private username), GraphQL `errors[0]->message` is present, or `curl_multi_errno` returns an error, `Profile::genProfile()` marks that individual user item `success: false` with `message`, allowing other valid users in the same monitor to still render.

---

## 7. Database Connectivity

- `Database` opens a non-persistent PDO connection (`ATTR_PERSISTENT => false`, `ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION`, `ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC`, `ATTR_EMULATE_PREPARES => false`).
- Connection settings are hardcoded as class properties in [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php).
- **Quirk in `Model`**: `Model extends Database` *and* holds `protected $database` initialized lazily in `initDB()`. Because `Model` does not define `__construct()`, instantiating any model subclass (`userCreate`, `userLogin`, etc.) **immediately invokes `Database::__construct()`** (opening one PDO connection on the parent) *and* `initDB()` opens a **second** PDO connection on `$this->database` the first time `db_select()`/`db_insert()` is called.
