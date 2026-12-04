# Production Deployment Readiness

## 1. Frontend Hosting Requirements

- **Build Output**: Static assets compiled by `npm run build` (`vite build`) into `frontend/dist/`.
- **Environment Variables (Build-Time)**: Set `VITE_APP_TITLE`, `VITE_APP_URL`, and `VITE_API_URL` in CI/build environment before running `vite build`. Do not place private secrets in `VITE_*` variables.
- **SPA Routing Fallback (Required)**: Because `createBrowserRouter` uses HTML5 History routes (`/login`, `/signup`, `/dashboard`, `/w/:viewID`), static hosts must rewrite unknown non-file paths to `/index.html` (HTTP `200`):
  - **Nginx**:
    ```nginx
    location / {
        try_files $uri $uri/ /index.html;
    }
    ```
  - **Apache (`.htaccess` inside `dist/`)**:
    ```apache
    RewriteEngine On
    RewriteBase /
    RewriteRule ^index\.html$ - [L]
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /index.html [L]
    ```
  - **Netlify (`_redirects` in publish dir)**: `/* /index.html 200`
  - **Vercel (`vercel.json`)**: `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`

---

## 2. Backend Hosting Requirements (PHP)

- **PHP Version**: PHP `8.2+` (Nginx + PHP-FPM or Apache).
- **Required PHP Extensions**:
  - `pdo_mysql`
  - `curl`
  - `mbstring`
  - `json`
- **Document Root Isolation**: Point the web server's `DocumentRoot` / `root` **strictly to `backend/public/`**. Do **not** expose `backend/app/`, `backend/core/`, `backend/database/`, `backend/storage/`, or `backend/.env` over HTTP.
- **Apache Indexing**: [backend/public/.htaccess](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/public/.htaccess) disables directory listing (`Options -Indexes`) and dotfile access.
- **Nginx Example**:
  ```nginx
  root /var/www/leetcode-monitor/backend/public;
  index api.php;

  location / {
      try_files $uri $uri/ =404;
  }

  location ~ \.php$ {
      include fastcgi_params;
      fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
      fastcgi_pass unix:/run/php/php8.2-fpm.sock;
  }
  ```

---

## 3. MySQL Hosting Requirements

- **Database Engine**: MySQL `8.0+` or MariaDB `10.4+` (InnoDB, `utf8mb4`).
- **Remote Connectivity**: [database.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/core/database.php) reads `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, and `DB_CHARSET` from environment variables (no hardcoded localhost/port/credentials).
- **Schema Import**: Import [db_script.txt](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/database/db_script.txt) into the managed database. If your hosting provider assigns a custom database name other than `lcmtr`, import the three `CREATE TABLE` statements (`usersList`, `usersSessions`, `viewsList`) into that database and set `DB_NAME` accordingly (all queries no longer hardcode `lcmtr.`).

---

## 4. Domain, HTTPS, CORS & Cookie Configuration

- **HTTPS**: Mandatory in production for `HttpOnly` session cookies and credential protection.
- **Same-Site vs Cross-Site Topology**:
  - **Preferred**: Host frontend and API under the same domain or subdomains (e.g., `https://app.example.com` and `https://api.example.com`), set `CORS_ALLOWED_ORIGINS=https://app.example.com`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=Lax` (or `None` if subdomains/ports differ and cross-site XHR requires it), and `COOKIE_DOMAIN=.example.com` if needed.
  - **Different Registrable Domains**: Set `COOKIE_SAMESITE=None`, `COOKIE_SECURE=true`, and exact `CORS_ALLOWED_ORIGINS=https://your-frontend.com`. (Note: browsers blocking third-party cookies may reject `SameSite=None` cookies across completely unrelated domains—prefer same-site reverse proxy or subdomains).

---

## 5. Caching Evaluation (`sys_get_temp_dir()`)

- **Current Mechanism**: [cacher.php](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/backend/app/services/cacher.php) stores 1-hour JSON caches in `<CACHE_DIR or sys_get_temp_dir()>/lcmtr_cache/<viewID>_<userID>_lcmtr.tmp`, isolating files per `(viewID, userID)` and removing them on `viewDelete`.
- **Production Limitations**:
  1. **Single-Host Ephemeral Storage**: Temp files are not shared across multiple backend instances/containers and are wiped on container redeploys or OS `/tmp` sweeps.
  2. **Permissions on Shared Hosting**: If multiple tenants share `/tmp`, setting `CACHE_DIR` to a private, non-web-accessible app directory (e.g. `backend/storage/cache` with `0750`) is strongly recommended.
  3. **No Manual Invalidation UI**: Instructors must wait up to 1 hour to refresh active student data.

---

## 6. Remaining Deployment Blockers

1. **Runtime Verification Pending on PHP + MySQL Host**: PHP and MySQL are not installed on the current audit machine, so backend syntax (`php -l`), DB connectivity, `HttpOnly` cookie round-trip, and live LeetCode GraphQL execution must be verified on a target PHP 8.2+ / MySQL environment before go-live.
2. **External LeetCode GraphQL Dependency**: `https://leetcode.com/graphql/` is an unauthenticated third-party endpoint; cloud datacenter egress IPs can still encounter Cloudflare challenges or HTTP `429` throttling under heavy concurrent usage.
3. **Same-Site Domain Planning**: Deploying frontend and backend on completely unrelated domains (e.g. `vercel.app` + `render.com`) risks browser third-party cookie blocking; plan a reverse proxy or custom domain with `api.` subdomain.
