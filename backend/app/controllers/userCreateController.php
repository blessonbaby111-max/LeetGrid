<?php
require_once __DIR__ . "/../models/userCreate.php";

$maxAttempts = (int)appEnv('RATE_LIMIT_SIGNUP_MAX', 5);
$windowSec = (int)appEnv('RATE_LIMIT_WINDOW_SEC', 300);
enforceRateLimit('userCreate', $maxAttempts, $windowSec);

$username = validateUsername($_POST["username"] ?? '');
$email = validateEmail($_POST["email"] ?? '');
$password = validatePassword($_POST["password"] ?? '');

$createAccount = new userCreate($username, $email, $password);
echo $createAccount->createAccount();
