<?php
require_once __DIR__ . "/../models/historySummary.php";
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
$daysRaw = $_POST["days"] ?? '30';
$days = ctype_digit((string)$daysRaw) ? (int)$daysRaw : 30;

$model = new historySummary($viewID, $userID, $days);
echo $model->fetch();
