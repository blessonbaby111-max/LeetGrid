<?php
require_once __DIR__ . "/../models/viewCreate.php";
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

$viewName = validateViewName($_POST["viewName"] ?? '');
$usersList = validateUsers($_POST["usersList"] ?? '');

$model = new viewCreate($viewName, $usersList, $userID);
echo $model->generate();
