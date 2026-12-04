<?php
require_once __DIR__ . "/../models/historyStudent.php";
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
$username = trim((string)($_POST["username"] ?? ''));
if (preg_match('/^[A-Za-z0-9_-]{3,20}$/', $username) !== 1) {
    die(derror("Invalid LeetCode username format."));
}

$daysRaw = $_POST["days"] ?? '30';
$days = ctype_digit((string)$daysRaw) ? (int)$daysRaw : 30;

$model = new historyStudent($viewID, $userID, $username, $days);
echo $model->fetch();
