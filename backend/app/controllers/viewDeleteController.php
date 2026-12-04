<?php
require_once __DIR__ . "/../models/viewDelete.php";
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

$viewDelete = new viewDelete($viewID, $userID);
echo $viewDelete->delete();
