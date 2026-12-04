# Hosting Provider Evaluation (Staging)

## 1. Required Staging Stack Capabilities

Any staging host for **LeetCode Monitor** must support:
- **PHP `8.2+`** with extensions `pdo_mysql`, `curl`, `mbstring`, and `json`
- **MySQL `8.0+` or MariaDB `10.4+`**
- **HTTPS** (required for `COOKIE_SECURE=true` `HttpOnly` cookies)
- **Web root isolation** (`backend/public/` only) + SPA fallback rewrite for React Router
- **Environment variables** (or secure non-public `.env`)
- **Cron / scheduled background tasks** for `php backend/cli/daily_sync.php` at `23:45 UTC`

---

## 2. Hosting Option Comparison

| Option | Fit for Stack | Same-Origin Cookie Simplicity | Cron / CLI Support | Cost / Trade-offs |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (Recommended): Single Low-Cost Linux VPS** (Ubuntu 24.04 with Nginx + PHP 8.2-FPM + MySQL 8.0 / MariaDB + Let's Encrypt, e.g., Hetzner Cloud, DigitalOcean Droplet, AWS Lightsail, Linode) | **Best** | **High** — serves `frontend/dist/` and `/api.php` on one HTTPS domain (`SameSite=Lax`) | **Full** (`crontab`, systemd, local logs/cache) | Lowest operational friction; requires basic Linux SSH setup; ~$4–$6/month typical entry tier |
| **Option B: Docker-Capable Staging Host / Local Docker Desktop** using [docker-compose.staging.yml](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/deploy/staging/docker-compose.staging.yml) | **Very Good** | **High** — `staging-web` proxies `/api.php` to `staging-backend` | **Full** (`docker compose exec` + host cron) | Reproducible; zero OS setup locally if Docker Desktop is installed (free locally) |
| **Option C: Managed PHP/MySQL Shared Hosting** (cPanel/DirectAdmin with PHP 8.2, MySQL, SSH/Cron) | **Good** | **High** (same domain) | **Varies** (check SSH + PHP CLI cron availability) | Simple GUI; verify `DocumentRoot` can isolate `backend/public/` and PHP 8.2 CLI exists |
| **Option D: Split Hosting** (Netlify/Vercel/Cloudflare Pages frontend + separate PHP/MySQL host) | **Moderate** | **Lower** — cross-domain requires `COOKIE_SAMESITE=None; Secure`, strict CORS, and risks third-party cookie blocking | Depends on backend host | Avoid unless both sit under subdomains of the same registrable domain (e.g., `staging.domain.com` + `api-staging.domain.com`) |

---

## 3. Recommendation

- **For free local/team staging verification**: Install **Docker Desktop** or **XAMPP (PHP 8.2+ & MariaDB)** on a staging workstation and run `deploy/staging/docker-compose.staging.yml`.
- **For real HTTPS remote staging**: Provision **Option A (1 small Ubuntu 24.04 VPS)** using `deploy/staging/nginx.staging.conf.example` and `deploy/staging/deploy_staging.sh` — simplest same-origin HTTPS architecture with zero third-party cookie issues and native cron support.

*(No hosting account was created and no payment was made, awaiting explicit user provisioning/approval.)*
