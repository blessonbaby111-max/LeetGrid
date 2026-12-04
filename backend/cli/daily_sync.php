<?php
/**
 * Daily LeetCode Snapshot Synchronization CLI Script
 * Intended for scheduled daily execution via Linux cron or Windows Task Scheduler.
 *
 * Usage:
 *   php backend/cli/daily_sync.php
 *   php backend/cli/daily_sync.php --date=2026-12-03 --view=1 --force
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("Forbidden: CLI execution only.\n");
}

require_once __DIR__ . '/../core/env.php';
require_once __DIR__ . '/../core/logger.php';
require_once __DIR__ . '/../core/responser.php';
require_once __DIR__ . '/../core/database.php';
require_once __DIR__ . '/../core/model.php';
require_once __DIR__ . '/../app/services/snapshotService.php';

$options = getopt('', ['date::', 'view::', 'force', 'delay-ms::']);

$snapshotDate = isset($options['date']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$options['date'])
    ? (string)$options['date']
    : gmdate('Y-m-d');

$targetViewId = isset($options['view']) && ctype_digit((string)$options['view'])
    ? (int)$options['view']
    : null;

$force = array_key_exists('force', $options);
$groupDelayMs = isset($options['delay-ms']) && is_numeric($options['delay-ms'])
    ? max(0, (int)$options['delay-ms'])
    : 500;

# Acquire non-blocking exclusive job lock to prevent overlapping cron/Task Scheduler executions
$lockBase = (string)appEnv('CACHE_DIR', '');
if ($lockBase === '') {
    $lockBase = sys_get_temp_dir();
}
$lockPath = rtrim($lockBase, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'lcmtr_daily_sync.lock';
$lockFp = @fopen($lockPath, 'c+');
if ($lockFp === false) {
    $msg = "Unable to open daily_sync lock file at {$lockPath}.";
    appLogError('daily_sync', $msg);
    fwrite(STDERR, "[ERROR] $msg\n");
    exit(1);
}
if (!flock($lockFp, LOCK_EX | LOCK_NB)) {
    fwrite(STDOUT, "[" . gmdate('Y-m-d H:i:s') . " UTC] [SKIP] Another daily_sync process is already running.\n");
    fclose($lockFp);
    exit(0);
}
register_shutdown_function(function () use ($lockFp) {
    if (is_resource($lockFp)) {
        @flock($lockFp, LOCK_UN);
        @fclose($lockFp);
    }
});

$service = new SnapshotService();
if (!$service->hasSnapshotTables()) {
    $msg = "Snapshot tables (studentSnapshots / snapshotSyncLogs) not found. Apply backend/database/migrations/001_phase4_historical_tracking.sql first.";
    appLogError('daily_sync', $msg);
    fwrite(STDERR, "[ERROR] $msg\n");
    exit(1);
}

$sql = 'SELECT `viewID`, `viewName` FROM `viewsList`';
$params = [];
if ($targetViewId !== null) {
    $sql .= ' WHERE `viewID` = :viewID';
    $params[':viewID'] = $targetViewId;
}
$sql .= ' ORDER BY `viewID` ASC';

$viewsRes = $service->db_select($sql, $params);
if (!$viewsRes->success) {
    $msg = "Failed to load viewsList for daily sync.";
    appLogError('daily_sync', $msg);
    fwrite(STDERR, "[ERROR] $msg\n");
    exit(1);
}

$views = $viewsRes->data;
$totalGroups = count($views);
$sharedProfileCache = [];
$totals = [
    'synced' => 0,
    'skipped' => 0,
    'failed' => 0,
];

fwrite(STDOUT, "[" . gmdate('Y-m-d H:i:s') . " UTC] Starting daily sync for {$snapshotDate} ({$totalGroups} group(s))\n");

foreach ($views as $idx => $viewRow) {
    $viewID = (int)$viewRow['viewID'];
    $res = $service->syncView($viewID, null, 'cli', $snapshotDate, $force, $sharedProfileCache);

    if (empty($res['success'])) {
        fwrite(STDERR, "  [View #{$viewID}] ERROR: " . ($res['message'] ?? 'Unknown error') . "\n");
        appLogError('daily_sync', "View #{$viewID}: " . ($res['message'] ?? 'Unknown error'));
        continue;
    }

    $totals['synced'] += (int)$res['syncedCount'];
    $totals['skipped'] += (int)$res['skippedCount'];
    $totals['failed'] += (int)$res['failedCount'];

    fwrite(
        STDOUT,
        sprintf(
            "  [View #%d] status=%s synced=%d skipped=%d failed=%d\n",
            $viewID,
            $res['status'],
            $res['syncedCount'],
            $res['skippedCount'],
            $res['failedCount']
        )
    );

    if ($idx < $totalGroups - 1 && $groupDelayMs > 0) {
        usleep($groupDelayMs * 1000);
    }
}

fwrite(
    STDOUT,
    sprintf(
        "[%s UTC] Finished daily sync: groups=%d synced=%d skipped=%d failed=%d\n",
        gmdate('Y-m-d H:i:s'),
        $totalGroups,
        $totals['synced'],
        $totals['skipped'],
        $totals['failed']
    )
);
exit(0);
