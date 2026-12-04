<?php
require_once __DIR__ . "/../models/historySync.php";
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
$force = filter_var($_POST["force"] ?? 'true', FILTER_VALIDATE_BOOLEAN);

$cooldown = (int)appEnv('HISTORY_SYNC_COOLDOWN_SEC', 60);
enforceRateLimit(
    'historySync_' . $userID . '_' . $viewID,
    1,
    $cooldown,
    "Please wait {$cooldown} seconds before running another snapshot sync for this monitor."
);

$model = new historySync($viewID, $userID, $force);
echo $model->run();
