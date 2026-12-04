# Environment Setup Guide

## 1. Required Software

- **Node.js** `18+` (verified locally with `v22.21.1`) and **npm** (`10.9.4`)
- **PHP** `8.2+` with required extensions enabled in `php.ini`:
  - `pdo_mysql`
  - `curl`
  - `mbstring`
  - `json`
- **MySQL** `8.0+` or **MariaDB** `10.4+`

---

## 2. Database Setup

1. Start your MySQL or MariaDB server.
2. Import the existing schema file [db_script.txt](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/db_script.txt):
   ```sql
   SOURCE /path/to/leetcode-monitor/backend/database/db_script.txt;
   ```
   Or via CLI:
   ```bash
   mysql -h 127.0.0.1 -P 3306 -u <db_user> -p < backend/database/db_script.txt
   ```
3. Ensure the configured database user has `SELECT`, `INSERT`, `UPDATE`, and `DELETE` privileges on `lcmtr` (or your configured production database name).

---

## 3. Environment Variables

### Backend (`backend/.env`)
Copy [backend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/.env.example) to `backend/.env` and populate values for your environment (never commit `backend/.env` to Git):

| Variable | Description | Example (Local) | Example (Production) |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | Environment identifier | `development` | `production` |
| `APP_DEBUG` | Reserved debug flag (`display_errors` remains `0` on API) | `false` | `false` |
| `DB_HOST` | MySQL hostname or IP | `127.0.0.1` | `<managed-db-host>` |
| `DB_PORT` | MySQL port | `3306` | `3306` |
| `DB_NAME` | Database schema name | `lcmtr` | `<prod_db_name>` |
| `DB_USER` | Database username | `<local_user>` | `<prod_user>` |
| `DB_PASS` | Database password | `<local_pass>` | `<strong_password>` |
| `DB_CHARSET` | PDO connection charset | `utf8mb4` | `utf8mb4` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` | `https://app.yourdomain.com` |
| `COOKIE_SECURE` | `true`, `false`, or `auto` (HTTPS detection) | `auto` | `true` |
| `COOKIE_SAMESITE` | `Lax`, `Strict`, or `None` | `Lax` | `Lax` (same-site) or `None` (cross-site HTTPS) |
| `COOKIE_DOMAIN` | Optional cookie domain | *(empty)* | `.yourdomain.com` (if subdomains) |
| `RATE_LIMIT_LOGIN_MAX` | Max login attempts per window | `10` | `10` |
| `RATE_LIMIT_SIGNUP_MAX` | Max signup attempts per window | `5` | `5` |
| `RATE_LIMIT_WINDOW_SEC` | Rate-limit window in seconds | `300` | `300` |
| `CACHE_DIR` | Optional base directory for file cache & rate limits | *(empty = system temp)* | `/var/tmp/lcmtr` |

> [!NOTE]
> Hosting platforms that inject environment variables directly (Docker, Nginx/PHP-FPM `env[...]`, systemd, cloud PaaS) take precedence over `backend/.env`.

### Frontend (`frontend/.env`)
Copy [frontend/.env.example](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/.env.example) to `frontend/.env` (never commit `frontend/.env`; never put backend secrets in `VITE_*` variables because Vite embeds them in public JS bundles):

| Variable | Description | Example (Local) | Example (Production) |
| :--- | :--- | :--- | :--- |
| `VITE_APP_TITLE` | Page title prefix | `"LeetCode Monitor"` | `"LeetCode Monitor"` |
| `VITE_APP_URL` | Public frontend URL | `"http://localhost:5173"` | `"https://app.yourdomain.com"` |
| `VITE_API_URL` | Backend `api.php` endpoint | `"http://localhost:8000/api.php"` | `"https://api.yourdomain.com/api.php"` |

---

## 4. Running Locally

### Backend (PHP Built-in Server)
Serve strictly from `backend/public/` so `app/`, `core/`, `storage/`, and `.env` remain outside the web root:
```bash
cd backend/public
php -S localhost:8000
```

### Frontend (Vite Dev Server)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.
