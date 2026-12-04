# Staging Database Setup

## 1. Create Separate Staging Database & Least-Privilege User

```sql
CREATE DATABASE IF NOT EXISTS `lcmtr_staging` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'lcmtr_staging_user'@'localhost' IDENTIFIED BY '<STRONG_STAGING_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE ON `lcmtr_staging`.* TO 'lcmtr_staging_user'@'localhost';
FLUSH PRIVILEGES;
```

*(Note: Do not use `root` for application runtime connections and never reuse production credentials or import personal/production student data.)*

---

## 2. Schema Initialization

Import the base tables (`usersList`, `usersSessions`, `viewsList`) and Phase 4 historical tables (`studentSnapshots`, `snapshotSyncLogs`) into `lcmtr_staging`:

```bash
# If db_script.txt creates `lcmtr`, import only the table DDL or run inside `lcmtr_staging`:
sed 's/`lcmtr`/`lcmtr_staging`/g' backend/database/db_script.txt | mysql -u root -p
mysql -u root -p lcmtr_staging < backend/database/migrations/001_phase4_historical_tracking.sql
```

Verify tables, indexes, and foreign keys:
```sql
USE `lcmtr_staging`;
SHOW TABLES;
SHOW INDEX FROM `studentSnapshots`;
SHOW CREATE TABLE `studentSnapshots`;
SHOW CREATE TABLE `snapshotSyncLogs`;
```

Expected tables: `usersList`, `usersSessions`, `viewsList`, `studentSnapshots`, `snapshotSyncLogs`.

---

## 3. Initial Synthetic Test Data Policy

- Use only synthetic faculty accounts (`staging_faculty1`, `staging_faculty2`) created via `verify_staging.php` or the `/signup` page.
- Use only explicitly authorized public LeetCode handles (e.g., `neal_wu`, `lee215`) for controlled profile verification.
