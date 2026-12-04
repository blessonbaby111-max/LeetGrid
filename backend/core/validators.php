<?php

function validateViewID($viewID)
{
    $viewID = trim((string)$viewID);
    if ($viewID === '' || !ctype_digit($viewID)) {
        die(derror('The view you are trying to watch is not a valid view, Please double check the link!'));
    }
    return $viewID;
}

function validateViewName($viewName)
{
    $viewName = trim((string)$viewName);
    if ($viewName === '') {
        die(derror('Please enter a valid monitor name!'));
    }
    if (mb_strlen($viewName, 'UTF-8') > 20) {
        $viewName = mb_substr($viewName, 0, 20, 'UTF-8') . '...';
    }
    return $viewName;
}

function validateUsers($users)
{
    $users = trim((string)$users);
    if ($users === '') {
        die(derror("There is no leetcode users found in your list!"));
    }

    $filtered_users = [];

    # Extract users list, ignoring blank lines
    $rawLines = explode("{:}", $users);
    $lines = [];
    foreach ($rawLines as $line) {
        $trimmed = trim($line);
        if ($trimmed !== '') {
            $lines[] = $trimmed;
        }
    }

    # Preserve existing 50-user limit per view
    if (count($lines) > 50) {
        die(derror("You have too many leetcode users in your list! Max users per view is 50 users."));
    }

    # Go through every user and validate
    foreach ($lines as $user) {
        $parts = explode(",", $user, 2);
        $userID = trim($parts[0] ?? '');
        $userID = preg_match("#leetcode\.com/u/([^/]+)/?#", $userID, $m) ? $m[1] : $userID;
        $userTitle = isset($parts[1]) ? trim($parts[1]) : '';
        $userTitle = mb_substr($userTitle, 0, 50, 'UTF-8');

        if (preg_match('/^[A-Za-z0-9_-]{3,20}$/', $userID) === 1) {
            $filtered_users[] = [$userID, $userTitle];
        }
    }

    # If no valid user found return error
    if (count($filtered_users) === 0) {
        die(derror("There is no leetcode users found in your list!"));
    }

    return json_encode($filtered_users);
}

function validateUsername($username)
{
    $username = trim((string)$username);
    $username = strtolower($username);
    if (!preg_match('/^[a-zA-Z0-9]{2,32}$/', $username)) {
        die(derror('Invalid username. It must be 2-32 characters long and contain only English letters and numbers.'));
    }
    return $username;
}

function validateEmail($email)
{
    $email = trim((string)$email);
    $email = strtolower($email);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        die(derror('Email is invalid. Please enter a valid email address.'));
    }
    return $email;
}

function validatePassword($password)
{
    $password = (string)$password;
    if (!preg_match('/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,64}$/', $password)) {
        die(derror('Password must be 8-64 characters and include at least 1 number, 1 special character, 1 uppercase letter, and 1 lowercase letter.'));
    }
    return $password;
}

function validateLoginPassword($password)
{
    $password = (string)$password;
    if ($password === '' || strlen($password) > 128) {
        die(derror('Username or Password are incorrect!'));
    }
    return $password;
}

function validateSessionID()
{
    $sessionID = trim((string)($_COOKIE['sessionID'] ?? ''));
    if (!preg_match('/^[a-f0-9]{64}$/', $sessionID)) {
        clearSessionCookie();
        die(dauth());
    }
    return $sessionID;
}
