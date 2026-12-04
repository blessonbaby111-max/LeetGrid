# Backend & Database Test Results

## 1. Execution Status Overview

| Test Group | Status | Details |
| :--- | :--- | :--- |
| **PHP Syntax Validation (`php -l`)** | **Blocked (Not Executed)** | PHP runtime is not installed on this machine. |
| **Environment Loading (`env.php`)** | **Blocked (Not Executed)** | Verified by static inspection; requires PHP CLI/server execution. |
| **Database Connection & PDO Reuse** | **Blocked (Not Executed)** | MySQL / MariaDB server and `php` with `pdo_mysql` are not available locally. |
| **Database Schema & Data Preservation** | **Verified by Inspection Only** | No schema modifications were made; `backend/database/db_script.txt` is unchanged. |
| **Prepared Statements & Error Masking** | **Verified by Inspection Only** | All queries use bound PDO parameters; raw `$e->getMessage()` is logged via `appLogError()` and never returned. |
| **Public Web Root Isolation** | **Verified by Inspection Only** | `api.php` and `.htaccess` reside in `backend/public/`; `app/`, `core/`, `storage/`, `.env` remain outside `public/`. |

---

## 2. Exact Test Procedure for Target PHP 8.2+ / MySQL Environment

Run the following steps on a machine with PHP 8.2+ (`pdo_mysql`, `curl`, `mbstring`, `json`) and MySQL/MariaDB:

### Step 1: Verify PHP Version, Extensions & Syntax
```powershell
php -v
php -m | Select-String -Pattern "pdo_mysql|curl|mbstring|json"
Get-ChildItem -Path backend -Filter *.php -Recurse | ForEach-Object { php -l $_.FullName }
```
Expected: All files report `No syntax errors detected`.

### Step 2: Verify Environment Loading & Single PDO Connection
```powershell
php -r "require 'backend/core/env.php'; require 'backend/core/logger.php'; require 'backend/core/responser.php'; require 'backend/core/database.php'; require 'backend/core/model.php'; \$m1 = new Model(); \$m2 = new Model(); var_dump(\$m1->db_select('SELECT 1 AS ok')); var_dump(\$m2->db_select('SHOW TABLES'));"
```
Expected: `ok => 1` and existing tables (`usersList`, `usersSessions`, `viewsList`) listed without creating duplicate connections.

### Step 3: Verify Database Failure Masking (Negative Test)
Temporarily pass an invalid `DB_PASS` in process environment (`$env:DB_PASS='wrong'; php -r ...`) without editing `.env`:
Expected: Response JSON contains generic `"Database service is temporarily unavailable. Please try again later."` and raw PDO error is written only to `backend/storage/logs/app.log`.

### Step 4: Start Backend & Verify Functional Database Lifecycle
```powershell
cd backend/public
php -S localhost:8000
```
Use a dedicated test faculty account (do **not** reset/truncate existing tables; delete only the temporary test user/view rows afterward):
1. `POST service=userCreate` → verify `success: true`, verify `usersList` row created with hashed password.
2. `POST service=userLogin` with `-c cookies.txt` → verify `Set-Cookie: sessionID=...; HttpOnly; SameSite=Lax`, JSON includes `csrfToken` (and does **not** return `sessionID`), and `usersSessions` row exists with 24h `expireDate`.
3. `POST service=viewCreate` with `-b cookies.txt` and `X-CSRF-Token` → verify `viewsList` row created with `[username, userTitle]` JSON (including a username without a comma to verify zero PHP warnings).
4. `POST service=viewDisplay` with `-b cookies.txt` → verify live LeetCode fetch and temp cache file creation.
5. `POST service=viewDelete` with `-b cookies.txt` and `X-CSRF-Token` → verify DB row and `.tmp` cache file are both removed.
6. `POST service=userLogout` with `-b cookies.txt` and `X-CSRF-Token` → verify `usersSessions` row deleted and cookie cleared.
7. Clean up the temporary test user from `usersList`.
