<?php
require_once __DIR__ . "/../models/groupComparison.php";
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

$daysRaw = (string)($_POST["activityDays"] ?? '7');
$activityDays = in_array($daysRaw, ['7', '14', '30'], true) ? (int)$daysRaw : 7;

$model = new groupComparison($userID, $activityDays);
echo $model->compare();
