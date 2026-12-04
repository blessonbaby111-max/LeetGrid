<?php
require_once __DIR__ . "/../models/viewRefresh.php";
require_once __DIR__ . "/../models/userSession.php";

$sessionID = validateSessionID();

# Auth_User
$session = new UserSession($sessionID);
$sessionAuth = $session->auth();
if ($sessionAuth !== true) {
    clearSessionCookie();
    die(dauth());
}
$userID = $session->userID;
validateCsrfToken($sessionID);

$viewID = validateViewID($_POST["viewID"] ?? '');
$username = trim((string)($_POST["username"] ?? ''));

if ($username !== '' && preg_match('/^[A-Za-z0-9_-]{3,20}$/', $username) !== 1) {
    die(derror("Invalid LeetCode username format."));
}

# Enforce cooldown to prevent repeated rapid refresh requests
if ($username !== '') {
    $cooldown = (int)appEnv('REFRESH_USER_COOLDOWN_SEC', 10);
    enforceRateLimit(
        'viewRefresh_u_' . $userID . '_' . $viewID . '_' . strtolower($username),
        1,
        $cooldown,
        "Please wait {$cooldown} seconds before refreshing this student again."
    );
} else {
    $cooldown = (int)appEnv('REFRESH_GROUP_COOLDOWN_SEC', 30);
    enforceRateLimit(
        'viewRefresh_g_' . $userID . '_' . $viewID,
        1,
        $cooldown,
        "Please wait {$cooldown} seconds before refreshing this monitor again."
    );
}

$model = new viewRefresh($viewID, $userID, $username);
echo $model->refresh();
