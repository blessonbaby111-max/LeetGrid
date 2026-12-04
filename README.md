# LeetGrid — Faculty LeetCode Activity Monitoring Platform

**LeetGrid** is a full-stack web application designed for faculty, instructors, and coding mentors to monitor students' LeetCode coding activity, track historical progress, identify inactive learners, compare cohort performance, and generate structured weekly and monthly reports from a unified dashboard.

> **Status:** Local and staging-ready web application (not publicly hosted).

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Project Objectives](#project-objectives)
3. [Key Features](#key-features)
4. [Technology Stack](#technology-stack)
5. [Project Architecture](#project-architecture)
6. [Windows Installation & Local Setup](#windows-installation--local-setup)
7. [Environment Configuration](#environment-configuration)
8. [Database Setup & Migration](#database-setup--migration)
9. [Running Frontend & Backend Locally](#running-frontend--backend-locally)
10. [Testing & Verification](#testing--verification)
11. [Limitations & Future Improvements](#limitations--future-improvements)
12. [Credits & License](#credits--license)

---

## Problem Statement

Supervising coding practice across cohorts of students by manually visiting individual LeetCode profiles is time-consuming, error-prone, and provides no longitudinal record. Instructors lack a single interface to see problem-solving difficulty breakdowns, spot students falling behind across recent weeks, compare sections objectively, or export periodic cohort reports.

## Project Objectives

- Provide faculty accounts with secure authentication and isolated cohort monitoring groups.
- Fetch, cache, and normalize student LeetCode profiles through a resilient backend integration.
- Record daily student progress snapshots to enable weekly and monthly delta tracking without overloading external endpoints.
- Deliver transparent, deterministic analytics—leaderboards, inactivity detection, group comparison, and printable/CSV reports—with clear handling when live or historical data is unavailable.

---

## Key Features

- **Faculty Authentication & Dashboard**: Registration and login backed by `HttpOnly` cookie sessions (`usersSessions`), HMAC-signed CSRF token protection, `Origin`/CORS allowlisting, and configurable rate limiting on authentication and sync endpoints.
- **Student Monitoring Groups**: Create, edit, refresh, and delete student monitoring views (up to 10 groups per faculty account and up to 50 students per group).
- **LeetCode Profile Tracking**: Concurrent `curl_multi` fetching from LeetCode's public GraphQL endpoint (`https://leetcode.com/graphql/`) with short-lived file caching (`Cacher`) and fallback tolerance.
- **Solved Problem Statistics**: Displays Total, Easy, Medium, and Hard solved problem counts per student and aggregated across each group.
- **Activity Calendars & Streak Tracking**: Multi-month submission calendars, active day counts, current streaks, and recent 7 / 14 / 30-day activity summaries.
- **Historical Progress Tracking**: Daily snapshot persistence (`studentSnapshots` and `snapshotSyncLogs`) via in-app refresh/sync (`historySync`) or scheduled CLI execution (`backend/cli/daily_sync.php`), visualized with weekly/monthly delta cards and SVG trend charts (`HistoricalProgress`, `TrendChart`).
- **Student Leaderboard & Transparent Scoring**: Deterministic performance scoring (`weightedSolved + progressPoints + consistencyPoints`, where `weightedSolved = easy*1 + medium*2 + hard*3`, `progressPoints = max(0, weeklyDelta)*5`, and `consistencyPoints = round((activeDays / windowDays)*50)`), returning `N/A` rather than penalizing missing data as zero.
- **Inactivity Monitoring**: Classifies students over selectable 7, 14, or 30-day windows (`active`, `no_recent_activity`, `declined`, `unavailable`).
- **Weekly & Monthly Reports**: Generates cohort reports (`analyticsReport`) with printable/PDF modal view (`PrintableReportModal`) and formula-injection-safe CSV export (`escapeCsvCellSafe`).
- **Group Comparison**: Side-by-side comparison (`groupComparison`) of solved volume, difficulty distribution, and historical activity across a faculty member's groups.
- **CSV Import & Export**: Bulk import student lists with client-side preview and validation (`CsvImportPreview`) plus CSV export for group rosters and reports.

---

## Technology Stack

- **Frontend**: React 19, Vite 6, Bootstrap 5, React Router 7, Axios, React Toastify, FontAwesome
- **Backend**: Native PHP 8.2+ (`pdo_mysql`, `curl`, `mbstring`, `json`), PDO prepared statements
- **Database**: MySQL 8.0+ / MariaDB 10.4+ (`InnoDB`, `utf8mb4`)
- **External Integration**: LeetCode public GraphQL endpoint (`https://leetcode.com/graphql/`)

---

## Project Architecture

```text
leetcode-monitor/
├── backend/
│   ├── app/
│   │   ├── controllers/       # Request handlers (auth, views, history, analytics, comparison)
│   │   ├── models/            # PDO database access and domain logic
│   │   └── services/          # leetcode.php, profile.php, cacher.php, snapshotService.php,
│   │                          # progressCalculator.php, analyticsService.php
│   ├── cli/
│   │   └── daily_sync.php     # CLI script with file lock for scheduled daily snapshots
│   ├── core/                  # env.php, database.php, model.php, csrf.php, cookies.php,
│   │                          # rateLimiter.php, validators.php, responser.php, logger.php
│   ├── database/
│   │   ├── db_script.txt      # Base schema (lcmtr: usersList, usersSessions, viewsList)
│   │   └── migrations/        # 001_phase4_historical_tracking.sql (+ rollback)
│   ├── public/
│   │   ├── .htaccess          # Security/rewrite rules for Apache deployments
│   │   └── api.php            # Single JSON API router (POST + CORS/Origin enforcement)
│   └── .env.example           # Backend configuration template
├── frontend/
│   ├── src/
│   │   ├── api/client.js      # Axios client with credentials and CSRF header handling
│   │   ├── components/
│   │   │   ├── AnalyticsSuite/     # Leaderboard, Inactivity, Reports, Group Comparison, Print modal
│   │   │   ├── CsvImportPreview/   # CSV roster import parser & preview table
│   │   │   ├── HistoricalProgress/ # Group/student historical snapshots & TrendChart
│   │   │   └── ViewCard/           # Individual student stat cards & activity calendars
│   │   ├── pages/             # Landing, Login, Signup, Home (/dashboard), Dashboard (/w/:viewID), Navbar
│   │   └── utils/             # analytics.js, csvImport.js, leetcodeStats.js
│   ├── .env.example           # Frontend Vite configuration template
│   └── package.json
├── deploy/
│   ├── local/                 # Windows local helper scripts (start_local_demo.ps1, stop_local_demo.ps1)
│   └── staging/               # Docker, Nginx/Apache templates, staging verification & load test scripts
├── docs/                      # Phase 1 through Phase 5.3 architecture, security, and verification reports
├── LICENSE
└── README.md
```

### API Services (`backend/public/api.php`)

All endpoints accept `POST` requests carrying `service` (enforcing `Origin` allowlisting, CORS, and CSRF tokens on authenticated state-changing calls):

- **Auth & Session**: `userCreate`, `userLogin`, `userLogout`, `userData`
- **Monitoring Groups**: `viewDisplay`, `viewCreate`, `viewUpdate`, `viewDelete`, `viewRefresh`
- **Historical Snapshots**: `historySummary`, `historyStudent`, `historySync`
- **Analytics & Reports**: `analyticsReport`, `groupComparison`

---

## Windows Installation & Local Setup

### Prerequisites

1. **Node.js 20+ / 22+ and npm**
2. **PHP 8.2+** with required extensions enabled in `php.ini`:
   - `pdo_mysql`, `curl`, `mbstring`, `json`, `openssl`
   - Configure `curl.cainfo` and `openssl.cafile` to a valid `cacert.pem` bundle so PHP can verify HTTPS requests to `https://leetcode.com/graphql/`.
3. **MySQL 8.0+ or MariaDB 10.4+** running locally on `127.0.0.1:3306`.

### Install Frontend Dependencies

```powershell
cd frontend
npm install
```

---

## Environment Configuration

Never commit real `.env` files or secrets. Use the provided templates:

### 1. Backend (`backend/.env`)

Copy [backend/.env.example](./backend/.env.example) to `backend/.env` and configure your local settings:

```dotenv
APP_ENV=development
APP_DEBUG=false

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=lcmtr
DB_USER=your_db_username
DB_PASS=your_db_password
DB_CHARSET=utf8mb4

CORS_ALLOWED_ORIGINS=http://localhost:5173
COOKIE_SECURE=auto
COOKIE_SAMESITE=Lax
COOKIE_DOMAIN=

# Generate a random 64-character hex secret:
# php -r "echo bin2hex(random_bytes(32));"
CSRF_SECRET=replace_with_64_char_hex_secret
```

### 2. Frontend (`frontend/.env`)

Copy [frontend/.env.example](./frontend/.env.example) to `frontend/.env`:

```dotenv
VITE_APP_TITLE="LeetGrid"
VITE_APP_URL="http://localhost:5173"
VITE_API_URL="http://localhost:8000/api.php"
```

---

## Database Setup & Migration

1. Import the base schema from [backend/database/db_script.txt](./backend/database/db_script.txt) to create the `lcmtr` database and `usersList`, `usersSessions`, and `viewsList` tables:

```powershell
mysql -h 127.0.0.1 -P 3306 -u root < backend/database/db_script.txt
```

2. Apply the Phase 4 historical snapshot migration from [backend/database/migrations/001_phase4_historical_tracking.sql](./backend/database/migrations/001_phase4_historical_tracking.sql) to add `studentSnapshots` and `snapshotSyncLogs`:

```powershell
mysql -h 127.0.0.1 -P 3306 -u root lcmtr < backend/database/migrations/001_phase4_historical_tracking.sql
```

*(A non-destructive rollback script is also provided at [backend/database/migrations/001_phase4_historical_tracking_rollback.sql](./backend/database/migrations/001_phase4_historical_tracking_rollback.sql).)*

---

## Running Frontend & Backend Locally

### Option A: Manual Two-Terminal Startup

1. **Start the PHP Backend** (from the repository root):

```powershell
php -S localhost:8000 -t backend/public
```

2. **Start the React + Vite Frontend** (in a second terminal):

```powershell
cd frontend
npm run dev
```

3. Open `http://localhost:5173/` in your browser, register a faculty account via **Sign Up**, and create your first monitoring group.

### Option B: Optional Daily Snapshot Sync CLI

To capture daily historical snapshots outside web requests (e.g., via Windows Task Scheduler or cron):

```powershell
php backend/cli/daily_sync.php
```

*(Portable MariaDB + PHP + Vite helper scripts for Windows are also included under [deploy/local/](./deploy/local/).)*

---

## Testing & Verification

- **Frontend Lint & Production Build**:

```powershell
cd frontend
npm run lint
npm run build
```

- **Staging & Security Verification Suite** (run against a staging database only):

```powershell
php deploy/staging/verify_staging.php --api=http://127.0.0.1:8000/api.php --origin=http://localhost:5173
```

- **Controlled Load Benchmark**:

```powershell
node deploy/staging/load_test.mjs --dry-run=true
```

Additional audit, security, database, staging, and runtime verification documentation is available in [docs/](./docs/).

---

## Limitations & Future Improvements

### Current Limitations
- Enforces limits of **50 students per group** and **10 monitoring groups per faculty account** (`validateUsers`, `viewCreate`) to stay polite to LeetCode's public endpoint.
- Relies on LeetCode's public unauthenticated GraphQL API (`https://leetcode.com/graphql/`), so upstream schema changes or rate limits can temporarily restrict live refreshes.
- Historical weekly/monthly progress accuracy depends on periodic snapshot captures (manual refresh or scheduled `daily_sync.php` runs).

### Future Improvements
- LeetCode contest rating and problem-topic/tag analytics integration.
- Automated email/webhook digests for inactive student alerts.
- Support for additional competitive programming platforms (e.g., Codeforces, CodeChef).

---

## Credits & License

- **Original Project**: [LeetCode Monitor](https://github.com/AdelSrour/leetcode-monitor) by **Adel Srour** (`https://github.com/AdelSrour`), licensed under the MIT License.
- **LeetGrid Enhancements**: Extended with environment configuration, CSRF/rate-limiting hardening, CSV import/export, historical snapshot tracking, cohort leaderboards, inactivity detection, group comparisons, and report generation.
- **License**: Licensed under the **MIT License** — see [LICENSE](./LICENSE) (`Copyright (c) 2025 Adel Srour`).
