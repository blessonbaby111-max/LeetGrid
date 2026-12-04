<?php
require_once __DIR__ . "/../models/viewDisplay.php";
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

$model = new viewDisplay($viewID, $userID);
echo $model->fetch();
