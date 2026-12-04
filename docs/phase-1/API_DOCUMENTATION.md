# API Documentation

## 1. General API Conventions

- **Single Endpoint**: `POST /api.php` (configured via `VITE_API_URL`, implemented in [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php))
- **Request Content-Type**: `application/x-www-form-urlencoded` (uses PHP `$_POST` superglobal; JSON request bodies are **not** parsed)
- **Dispatch Field**: `service` (required `$_POST["service"]`)
- **CORS Headers** (present in local working tree [api.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/api.php)):
  - `Access-Control-Allow-Origin: *`
  - `Access-Control-Allow-Methods: POST, OPTIONS`
  - `Access-Control-Allow-Headers: Content-Type, Accept`
  - `OPTIONS` requests return HTTP `200` and exit immediately.
- **Response Content-Type**: `application/json`
- **Standard Response Envelope** ([responser.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/responser.php)):
  - Success: `{ "success": true, "message": <string|object|null> }`
  - Error: `{ "success": false, "message": "<error description>" }`
  - Auth Failure (`dauth()`): `{ "success": false, "message": "AUTH_ERROR" }`
  - Unknown `service`: `{ "success": false, "message": "Requested service doesn't exist" }`

> [!NOTE]
> All endpoints return HTTP status `200` regardless of validation, authentication, or database errors; callers inspect `response.data.success`.

---

## 2. Endpoint Reference

### 2.1 `userCreate` — Register Account
- **HTTP Method**: `POST`
- **Authentication**: None (public)
- **Controller / Model**: [userCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userCreateController.php) → [userCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userCreate.php)
- **Parameters (`$_POST`)**:
  - `service`: `"userCreate"`
  - `username`: string, trimmed & lowercased, must match `/^[a-zA-Z0-9]{2,32}$/` (`validateUsername`)
  - `email`: string, trimmed & lowercased, valid email via `FILTER_VALIDATE_EMAIL` (`validateEmail`)
  - `password`: string, 8–64 chars with ≥1 lowercase, ≥1 uppercase, ≥1 digit, ≥1 special char (`validatePassword`)
- **Responses**:
  - Success: `{ "success": true, "message": "Account created successfully!" }`
  - Duplicate username: `{ "success": false, "message": "Username already exists. Please choose another username!" }`
  - Duplicate email: `{ "success": false, "message": "Email address already registered with another account, please choose another email!" }`
  - Validation error: `{ "success": false, "message": "<validator message>" }`
  - Other DB error: `{ "success": false, "message": "We have encountered an Unknown error while trying to create your account, please try again later!" }`

---

### 2.2 `userLogin` — Authenticate & Create Session
- **HTTP Method**: `POST`
- **Authentication**: None (public)
- **Controller / Model**: [userLoginController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLoginController.php) → [userLogin.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogin.php)
- **Parameters (`$_POST`)**:
  - `service`: `"userLogin"`
  - `username`: string, validated by `validateUsername()`
  - `password`: string, validated by `validatePassword()`
- **Responses**:
  - Success: `{ "success": true, "message": "<64-char hex sessionID>" }` (creates a 24-hour session in `usersSessions`)
  - Invalid credentials: `{ "success": false, "message": "Username or Password are incorrect!" }`
  - Validation error: `{ "success": false, "message": "<validator message>" }`
  - Session insert failure: `{ "success": false, "message": "We were unable to login you in at this time, please try again later!<PDO errorMsg>" }`

---

### 2.3 `userLogout` — Destroy Active Session
- **HTTP Method**: `POST`
- **Authentication**: Required (`sessionID` validated by `validateSessionID()` + `UserSession::auth()` checking `sessionID`, `HTTP_USER_AGENT`, `expireDate > NOW()`)
- **Controller / Model**: [userLogoutController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userLogoutController.php) → [userLogout.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userLogout.php)
- **Parameters (`$_POST`)**:
  - `service`: `"userLogout"`
  - `sessionID`: 64-char lowercase hex string
- **Responses**:
  - Success: `{ "success": true, "message": "Logged out successfully" }`
  - Auth error: `{ "success": false, "message": "AUTH_ERROR" }`
  - DB error: `{ "success": false, "message": "Couldn't log you out at the moment, please try again later!" }`

---

### 2.4 `userData` — Fetch Profile & Monitor List
- **HTTP Method**: `POST`
- **Authentication**: Required (`sessionID` + `UserSession::auth()`)
- **Controller / Model**: [userDataController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/userDataController.php) → [userData.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/userData.php)
- **Parameters (`$_POST`)**:
  - `service`: `"userData"`
  - `sessionID`: 64-char lowercase hex string
- **Responses**:
  - Success:
    ```json
    {
      "success": true,
      "message": "{\"username\":\"faculty1\",\"email\":\"f@example.com\",\"views\":\"[{\\\"viewName\\\":\\\"CS101\\\",\\\"viewID\\\":1}]\"}"
    }
    ```
    Note: `message` is a JSON-encoded string whose `views` property is also a JSON-encoded string (up to `10` rows ordered by `lastUpdate DESC`).
  - Auth error: `{ "success": false, "message": "AUTH_ERROR" }`
  - DB error: `{ "success": false, "message": "We are unable to display your views at the moment, please try again later!" }`

---

### 2.5 `viewCreate` — Create Monitoring Group
- **HTTP Method**: `POST`
- **Authentication**: Required (`sessionID` + `UserSession::auth()`)
- **Controller / Model**: [viewCreateController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewCreateController.php) → [viewCreate.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewCreate.php)
- **Parameters (`$_POST`)**:
  - `service`: `"viewCreate"`
  - `sessionID`: 64-char lowercase hex string
  - `viewName`: string, HTML-escaped and truncated to 20 chars (`...` appended if `>= 20` chars) via `validateViewName()`
  - `usersList`: `{:}`-delimited entries (`<leetcode_url_or_username>[,<custom_title>]`), max `50` entries, username validated against `/^[A-Za-z0-9_-]{3,20}$/` via `validateUsers()`
- **Responses**:
  - Success: `{ "success": true, "message": "<new viewID>" }`
  - Auth error: `{ "success": false, "message": "AUTH_ERROR" }`
  - Validation errors:
    - `> 50` entries: `{ "success": false, "message": "You have too many leetcode users in your list! Max users per view is 50 users." }`
    - `0` valid users: `{ "success": false, "message": "There is no leetcode users found in your list!" }`
  - DB error: `{ "success": false, "message": "<PDO errorMsg>" }`

---

### 2.6 `viewDisplay` — Fetch Monitoring Group & LeetCode Activity
- **HTTP Method**: `POST`
- **Authentication**: Required (`sessionID` + `UserSession::auth()`)
- **Controller / Model**: [viewDisplayController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDisplayController.php) → [viewDisplay.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDisplay.php)
- **Services Used**: [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php), [leetcode.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/leetcode.php), [profile.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/profile.php)
- **Parameters (`$_POST`)**:
  - `service`: `"viewDisplay"`
  - `sessionID`: 64-char lowercase hex string
  - `viewID`: numeric ID (`validateViewID()`)
- **Responses**:
  - Success (cached for 3600s in `<viewID>_<userID>_lcmtr.tmp`):
    ```json
    {
      "success": true,
      "message": {
        "viewID": "1",
        "viewName": "CS101",
        "data": [
          {
            "activedays": [
              {
                "monthName": "October",
                "monthDays": 31,
                "activeDays": [1, 3, 5],
                "missedDays": 28
              }
            ],
            "success": true,
            "username": "neal_wu",
            "usertitle": "Neal Wu",
            "profileimg": "https://...",
            "ranking": "661273",
            "solved": [
              { "difficulty": "All", "count": 500 },
              { "difficulty": "Easy", "count": 100 },
              { "difficulty": "Medium", "count": 250 },
              { "difficulty": "Hard", "count": 150 }
            ],
            "ontrack": false
          }
        ]
      }
    }
    ```
  - Per-user failure inside `data[]`: `"success": false`, `"message": "<GraphQL or cURL error>"`
  - Monitor not found or not owned by user: `{ "success": false, "message": "This monitor you are trying to watch doesn't exist!" }`
  - Auth error: `{ "success": false, "message": "AUTH_ERROR" }`

---

### 2.7 `viewDelete` — Delete Monitoring Group
- **HTTP Method**: `POST`
- **Authentication**: Required (`sessionID` + `UserSession::auth()`)
- **Controller / Model**: [viewDeleteController.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/controllers/viewDeleteController.php) → [viewDelete.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/models/viewDelete.php)
- **Parameters (`$_POST`)**:
  - `service`: `"viewDelete"`
  - `sessionID`: 64-char lowercase hex string
  - `viewID`: numeric ID (`validateViewID()`)
- **Responses**:
  - Success: `{ "success": true, "message": "Monitor removed successfully" }` (scoped by `viewID` and `userID`; does not delete cache file)
  - Auth error: `{ "success": false, "message": "AUTH_ERROR" }`
  - DB error: `{ "success": false, "message": "Couldn't remove your monitor at the moment, please try again later!" }`

---

## 3. Summary Table

| Service | Auth Required | Controller | Model | Primary Tables |
| :--- | :--- | :--- | :--- | :--- |
| `userCreate` | No | `userCreateController.php` | `userCreate.php` | `usersList` |
| `userLogin` | No | `userLoginController.php` | `userLogin.php` | `usersList`, `usersSessions` |
| `userLogout` | Yes | `userLogoutController.php` | `userLogout.php` | `usersSessions` |
| `userData` | Yes | `userDataController.php` | `userData.php` | `usersList`, `viewsList`, `usersSessions` |
| `viewCreate` | Yes | `viewCreateController.php` | `viewCreate.php` | `viewsList`, `usersSessions` |
| `viewDisplay` | Yes | `viewDisplayController.php` | `viewDisplay.php` | `viewsList`, `usersSessions` |
| `viewDelete` | Yes | `viewDeleteController.php` | `viewDelete.php` | `viewsList`, `usersSessions` |
