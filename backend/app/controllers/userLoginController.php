<?php
require_once __DIR__ . "/../models/userLogin.php";

$maxAttempts = (int)appEnv('RATE_LIMIT_LOGIN_MAX', 10);
$windowSec = (int)appEnv('RATE_LIMIT_WINDOW_SEC', 300);
enforceRateLimit('userLogin', $maxAttempts, $windowSec);

$username = validateUsername($_POST["username"] ?? '');
$password = validateLoginPassword($_POST["password"] ?? '');

$loginGate = new userLogin($username, $password);
echo $loginGate->login();
