<?php
require_once __DIR__ . "/../models/analyticsReport.php";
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

$viewID = validateViewID($_POST["viewID"] ?? '');
$period = strtolower(trim((string)($_POST["period"] ?? 'weekly')));
if (!in_array($period, ['weekly', 'monthly'], true)) {
    $period = 'weekly';
}

$daysRaw = (string)($_POST["activityDays"] ?? ($period === 'monthly' ? '30' : '7'));
$activityDays = in_array($daysRaw, ['7', '14', '30'], true) ? (int)$daysRaw : ($period === 'monthly' ? 30 : 7);

$model = new analyticsReport($viewID, $userID, $period, $activityDays);
echo $model->generate();
