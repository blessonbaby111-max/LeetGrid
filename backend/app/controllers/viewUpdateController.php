<?php
require_once __DIR__ . "/../models/viewUpdate.php";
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
$viewName = validateViewName($_POST["viewName"] ?? '');
$usersList = validateUsers($_POST["usersList"] ?? '');

$model = new viewUpdate($viewID, $viewName, $usersList, $userID);
echo $model->update();
