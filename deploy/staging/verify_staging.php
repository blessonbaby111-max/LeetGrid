<?php
/**
 * Phase 5.2 Staging Verification Suite (Run ONLY against a staging environment, NEVER production)
 *
 * Usage:
 *   php deploy/staging/verify_staging.php --api=http://127.0.0.1:8000/api.php --origin=http://localhost:5173
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only\n");
}

$opts = getopt('', ['api::', 'origin::', 'live-leetcode', 'skip-db-rollback']);
$apiUrl = $opts['api'] ?? 'http://127.0.0.1:8000/api.php';
$allowedOrigin = $opts['origin'] ?? 'http://localhost:5173';
$runLiveLeetcode = array_key_exists('live-leetcode', $opts);
$skipRollback = array_key_exists('skip-db-rollback', $opts);

$rootDir = realpath(__DIR__ . '/../..');
require_once $rootDir . '/backend/core/env.php';
require_once $rootDir . '/backend/core/logger.php';
require_once $rootDir . '/backend/core/responser.php';
require_once $rootDir . '/backend/core/database.php';
require_once $rootDir . '/backend/core/model.php';

$passed = 0;
$failed = 0;

function record(string $name, bool $ok, string $detail = ''): void
{
    global $passed, $failed;
    if ($ok) {
        $passed++;
        echo "[PASS] {$name}" . ($detail !== '' ? " — {$detail}" : "") . "\n";
    } else {
        $failed++;
        echo "[FAIL] {$name}" . ($detail !== '' ? " — {$detail}" : "") . "\n";
    }
}

function httpRequest(string $url, array $post = [], array $headers = [], ?string $cookieJar = null, string $method = 'POST'): array
{
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HEADER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 25);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
    }
    if (!empty($headers)) {
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    }
    if ($cookieJar !== null) {
        curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieJar);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieJar);
    }
    $raw = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $hdrSize = (int)curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        return ['status' => 0, 'headers' => '', 'body' => '', 'json' => null, 'error' => $err];
    }
    $respHeaders = substr($raw, 0, $hdrSize);
    $body = substr($raw, $hdrSize);
    return [
        'status' => $status,
        'headers' => $respHeaders,
        'body' => $body,
        'json' => json_decode($body, true),
        'error' => '',
    ];
}

echo "=== Phase 5.2 Staging Verification ===\n";
echo "PHP Version: " . PHP_VERSION . "\n";
record('PHP >= 8.2', version_compare(PHP_VERSION, '8.2.0', '>='));

foreach (['pdo_mysql', 'curl', 'mbstring', 'json'] as $ext) {
    record("Extension: {$ext}", extension_loaded($ext));
}

# 1. PHP Syntax Check across all backend PHP files
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($rootDir . '/backend'));
$lintErrors = [];
$phpCount = 0;
foreach ($it as $file) {
    if ($file->isFile() && strtolower($file->getExtension()) === 'php') {
        $phpCount++;
        $out = [];
        $code = 0;
        exec(escapeshellarg(PHP_BINARY) . ' -l ' . escapeshellarg($file->getPathname()) . ' 2>&1', $out, $code);
        if ($code !== 0) {
            $lintErrors[] = $file->getPathname() . ': ' . implode(' ', $out);
        }
    }
}
record("PHP syntax check ({$phpCount} files)", count($lintErrors) === 0, implode(' | ', $lintErrors));

# 2. Database & Migration Verification
$model = new Model();
$tablesRes = $model->db_select('SHOW TABLES', []);
record('Staging DB connection & SHOW TABLES', $tablesRes->success === true);
$tableNames = array_map(fn($r) => strtolower((string)array_values($r)[0]), $tablesRes->data ?? []);
foreach (['usersList', 'usersSessions', 'viewsList', 'studentSnapshots', 'snapshotSyncLogs'] as $tbl) {
    record("Table exists: {$tbl}", in_array(strtolower($tbl), $tableNames, true));
}

if (!$skipRollback) {
    # Disposable DB migration + rollback test
    $dsnHost = (string)appEnv('DB_HOST', '127.0.0.1');
    $dsnPort = (string)appEnv('DB_PORT', '3306');
    $dbUser = (string)appEnv('DB_USER', '');
    $dbPass = (string)appEnv('DB_PASS', '');
    try {
        $tmpPdo = new PDO("mysql:host={$dsnHost};port={$dsnPort};charset=utf8mb4", $dbUser, $dbPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
        $testDb = 'lcmtr_test_rollback_' . date('YmdHis');
        $tmpPdo->exec("CREATE DATABASE `{$testDb}`");
        $tmpPdo->exec("USE `{$testDb}`");
        $baseSql = file_get_contents($rootDir . '/backend/database/db_script.txt');
        $baseSql = preg_replace('/CREATE DATABASE.*?;/i', '', $baseSql);
        $baseSql = preg_replace('/use\s+`?lcmtr`?;/i', '', $baseSql);
        $tmpPdo->exec($baseSql);
        $tmpPdo->exec(file_get_contents($rootDir . '/backend/database/migrations/001_phase4_historical_tracking.sql'));
        $tmpPdo->exec(file_get_contents($rootDir . '/backend/database/migrations/001_phase4_historical_tracking_rollback.sql'));
        $remaining = array_map('strtolower', $tmpPdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN));
        $tmpPdo->exec("DROP DATABASE `{$testDb}`");
        $rollbackOk = in_array('userslist', $remaining, true) && !in_array('studentsnapshots', $remaining, true);
        record('Disposable test DB migration + rollback', $rollbackOk);
    } catch (Throwable $e) {
        record('Disposable test DB migration + rollback', false, $e->getMessage());
    }
}

# 3. API, Auth, CSRF, CORS, Ownership & All 14 Endpoints
$cookieA = tempnam(sys_get_temp_dir(), 'lcmtr_a_');
$cookieB = tempnam(sys_get_temp_dir(), 'lcmtr_b_');
$suffix = substr(bin2hex(random_bytes(4)), 0, 6);
$userA = "qausera{$suffix}";
$userB = "qauserb{$suffix}";
$pass = 'StagingPass123!';

# CORS preflight checks
$optOk = httpRequest($apiUrl, [], ["Origin: {$allowedOrigin}"], null, 'OPTIONS');
record('CORS preflight allowed origin (204)', $optOk['status'] === 204);
$optBad = httpRequest($apiUrl, [], ['Origin: https://evil.example'], null, 'OPTIONS');
record('CORS preflight disallowed origin (403)', $optBad['status'] === 403);

# Unauthenticated rejection
$unauth = httpRequest($apiUrl, ['service' => 'userData'], ["Origin: {$allowedOrigin}"]);
record('Unauthenticated userData rejected (AUTH_ERROR)', ($unauth['json']['message'] ?? '') === 'AUTH_ERROR');

# Register Faculty A & B
$regA = httpRequest($apiUrl, ['service' => 'userCreate', 'username' => $userA, 'email' => "{$userA}@example.com", 'password' => $pass], ["Origin: {$allowedOrigin}"]);
record('Faculty A registration', !empty($regA['json']['success']));
$regB = httpRequest($apiUrl, ['service' => 'userCreate', 'username' => $userB, 'email' => "{$userB}@example.com", 'password' => $pass], ["Origin: {$allowedOrigin}"]);
record('Faculty B registration', !empty($regB['json']['success']));

# Invalid login
$badLogin = httpRequest($apiUrl, ['service' => 'userLogin', 'username' => $userA, 'password' => 'WrongPass1!'], ["Origin: {$allowedOrigin}"]);
record('Invalid login rejected', ($badLogin['json']['success'] ?? true) === false);

# Login A & B
$logA = httpRequest($apiUrl, ['service' => 'userLogin', 'username' => $userA, 'password' => $pass], ["Origin: {$allowedOrigin}"], $cookieA);
$csrfA = (string)($logA['json']['csrfToken'] ?? '');
$hasHttpOnly = stripos($logA['headers'], 'HttpOnly') !== false;
record('Faculty A login + HttpOnly cookie + csrfToken', !empty($logA['json']['success']) && $csrfA !== '' && $hasHttpOnly);

$logB = httpRequest($apiUrl, ['service' => 'userLogin', 'username' => $userB, 'password' => $pass], ["Origin: {$allowedOrigin}"], $cookieB);
$csrfB = (string)($logB['json']['csrfToken'] ?? '');
record('Faculty B login', !empty($logB['json']['success']) && $csrfB !== '');

# Disallowed Origin POST rejection
$badOriginPost = httpRequest($apiUrl, ['service' => 'userData'], ['Origin: https://evil.example'], $cookieA);
record('Disallowed POST Origin rejected (403)', $badOriginPost['status'] === 403);

# Missing CSRF rejection
$noCsrf = httpRequest($apiUrl, ['service' => 'viewCreate', 'viewName' => 'TestGrp', 'usersList' => 'neal_wu,Neal'], ["Origin: {$allowedOrigin}"], $cookieA);
record('Missing CSRF token rejected (403)', $noCsrf['status'] === 403);

# Create view for A
$createA = httpRequest($apiUrl, ['service' => 'viewCreate', 'viewName' => 'StagingGrp', 'usersList' => 'neal_wu,Neal Wu{:}lee215'], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfA}"], $cookieA);
$viewIdA = (string)($createA['json']['message'] ?? '');
record('viewCreate (with comma-optional line)', !empty($createA['json']['success']) && ctype_digit($viewIdA));

# Cross-faculty isolation: B tries to view, update, refresh, report, delete A's view
$crossDisplay = httpRequest($apiUrl, ['service' => 'viewDisplay', 'viewID' => $viewIdA], ["Origin: {$allowedOrigin}"], $cookieB);
record('Cross-faculty viewDisplay blocked', ($crossDisplay['json']['success'] ?? true) === false);
$crossUpdate = httpRequest($apiUrl, ['service' => 'viewUpdate', 'viewID' => $viewIdA, 'viewName' => 'Hacked', 'usersList' => 'neal_wu'], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfB}"], $cookieB);
record('Cross-faculty viewUpdate blocked', ($crossUpdate['json']['success'] ?? true) === false);
$crossReport = httpRequest($apiUrl, ['service' => 'analyticsReport', 'viewID' => $viewIdA, 'period' => 'weekly'], ["Origin: {$allowedOrigin}"], $cookieB);
record('Cross-faculty analyticsReport blocked', ($crossReport['json']['success'] ?? true) === false);

# Update view A
$updateA = httpRequest($apiUrl, ['service' => 'viewUpdate', 'viewID' => $viewIdA, 'viewName' => 'StagingGrpV2', 'usersList' => 'neal_wu,Neal Wu'], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfA}"], $cookieA);
record('viewUpdate', !empty($updateA['json']['success']));

# Seed synthetic snapshot rows for A's test view to verify historical math without hitting LeetCode
$model->db_insert(
    "INSERT INTO `studentSnapshots` (`viewID`, `leetcodeUsername`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`, `totalActiveDays`, `currentStreak`, `activityStatus`, `snapshotDate`, `capturedAt`)
     VALUES (:v1, 'neal_wu', 400, 150, 180, 70, 100, 5, 1, DATE_SUB(UTC_DATE(), INTERVAL 7 DAY), UTC_TIMESTAMP()),
            (:v2, 'neal_wu', 410, 154, 184, 72, 104, 9, 1, UTC_DATE(), UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE totalSolved = VALUES(totalSolved)",
    [':v1' => $viewIdA, ':v2' => $viewIdA]
);

$histSum = httpRequest($apiUrl, ['service' => 'historySummary', 'viewID' => $viewIdA, 'days' => '30'], ["Origin: {$allowedOrigin}"], $cookieA);
$weeklyDelta = $histSum['json']['message']['groupSummary']['weekly']['totalSolvedDelta'] ?? null;
record('historySummary weekly calculation (+10)', $weeklyDelta === 10);

$histStu = httpRequest($apiUrl, ['service' => 'historyStudent', 'viewID' => $viewIdA, 'username' => 'neal_wu', 'days' => '30'], ["Origin: {$allowedOrigin}"], $cookieA);
record('historyStudent', count($histStu['json']['message']['snapshots'] ?? []) >= 2);

$rep = httpRequest($apiUrl, ['service' => 'analyticsReport', 'viewID' => $viewIdA, 'period' => 'weekly'], ["Origin: {$allowedOrigin}"], $cookieA);
record('analyticsReport (weekly)', !empty($rep['json']['success']));

$comp = httpRequest($apiUrl, ['service' => 'groupComparison', 'activityDays' => '7'], ["Origin: {$allowedOrigin}"], $cookieA);
record('groupComparison', !empty($comp['json']['success']) && count($comp['json']['message']['groups'] ?? []) === 1);

if ($runLiveLeetcode) {
    $disp = httpRequest($apiUrl, ['service' => 'viewDisplay', 'viewID' => $viewIdA], ["Origin: {$allowedOrigin}"], $cookieA);
    record('Live LeetCode viewDisplay', !empty($disp['json']['success']) && !empty($disp['json']['message']['data'][0]['success']));
    $ref = httpRequest($apiUrl, ['service' => 'viewRefresh', 'viewID' => $viewIdA, 'username' => 'neal_wu'], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfA}"], $cookieA);
    record('Live LeetCode viewRefresh (single student)', !empty($ref['json']['success']));
} else {
    echo "[SKIP] Live LeetCode fetch tests skipped (pass --live-leetcode to run)\n";
}

# Delete view A & logout A/B
$delA = httpRequest($apiUrl, ['service' => 'viewDelete', 'viewID' => $viewIdA], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfA}"], $cookieA);
record('viewDelete', !empty($delA['json']['success']));

$outA = httpRequest($apiUrl, ['service' => 'userLogout'], ["Origin: {$allowedOrigin}", "X-CSRF-Token: {$csrfA}"], $cookieA);
record('userLogout', !empty($outA['json']['success']));
$postLogout = httpRequest($apiUrl, ['service' => 'userData'], ["Origin: {$allowedOrigin}"], $cookieA);
record('Session invalidated after logout', ($postLogout['json']['message'] ?? '') === 'AUTH_ERROR');

# Cleanup test faculty accounts
$model->db_insert('DELETE FROM `usersList` WHERE `username` IN (:a, :b)', [':a' => $userA, ':b' => $userB]);
@unlink($cookieA);
@unlink($cookieB);

echo "\nSummary: PASSED={$passed}, FAILED={$failed}\n";
exit($failed > 0 ? 1 : 0);
