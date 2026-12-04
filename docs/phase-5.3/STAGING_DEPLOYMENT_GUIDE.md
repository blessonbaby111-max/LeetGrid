# Staging Deployment Guide

## Option 1: Ubuntu 24.04 VPS Staging Deployment

1. **Provision VPS & Install Stack**:
   ```bash
   sudo apt update
   sudo apt install -y nginx mysql-server php8.2-fpm php8.2-cli php8.2-mysql php8.2-curl php8.2-mbstring certbot python3-certbot-nginx nodejs npm
   ```
2. **Clone Repository & Configure Secrets**:
   ```bash
   sudo mkdir -p /var/www/leetcode-monitor
   # Upload or clone repo into /var/www/leetcode-monitor
   cp deploy/staging/.env.backend.staging.example backend/.env
   cp deploy/staging/.env.frontend.staging.example frontend/.env
   # Edit backend/.env and frontend/.env with staging domain, DB credentials & 64-hex CSRF_SECRET
   ```
3. **Initialize Staging Database**:
   Follow [STAGING_DATABASE_SETUP.md](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/docs/phase-5.3/STAGING_DATABASE_SETUP.md).
4. **Configure Nginx & HTTPS**:
   ```bash
   sudo cp deploy/staging/nginx.staging.conf.example /etc/nginx/sites-available/leetcode-monitor-staging
   # Replace staging.example.com with your actual staging domain
   sudo ln -s /etc/nginx/sites-available/leetcode-monitor-staging /etc/nginx/sites-enabled/
   sudo certbot --nginx -d staging.example.com
   ```
5. **Deploy & Verify**:
   ```bash
   STAGING_URL="https://staging.example.com" sudo -E bash deploy/staging/deploy_staging.sh
   ```
6. **Verify Daily Sync Scheduler**:
   ```bash
   php backend/cli/daily_sync.php
   php backend/cli/daily_sync.php   # confirm skippedCount increments and zero duplicates
   ```

---

## Option 2: Docker Staging Stack (Fastest Reproducible Local/VM Staging)

1. Build frontend first:
   ```bash
   cd frontend && npm ci && npm run build
   ```
2. Update `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `DB_PASS`, and `CSRF_SECRET` in `deploy/staging/docker-compose.staging.yml`.
3. Launch containers:
   ```bash
   docker compose -f deploy/staging/docker-compose.staging.yml up -d --build
   ```
4. Execute verification inside `staging-backend`:
   ```bash
   docker compose -f deploy/staging/docker-compose.staging.yml exec staging-backend php /var/www/html/deploy/staging/verify_staging.php --api=http://localhost/api.php --origin=http://localhost:8080 --live-leetcode
   ```
