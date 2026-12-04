<?php

/**
 * Loads key=value pairs from backend/.env into $_ENV / $_SERVER without
 * overwriting variables already provided by the hosting environment.
 */
function loadEnvFile($filePath)
{
    static $loaded = [];
    if (isset($loaded[$filePath]) || !is_file($filePath) || !is_readable($filePath)) {
        return;
    }
    $loaded[$filePath] = true;

    $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || strpos($trimmed, '#') === 0) {
            continue;
        }

        $eqPos = strpos($trimmed, '=');
        if ($eqPos === false) {
            continue;
        }

        $key = trim(substr($trimmed, 0, $eqPos));
        $value = trim(substr($trimmed, $eqPos + 1));

        if ($key === '') {
            continue;
        }

        // Strip matching surrounding single or double quotes
        $len = strlen($value);
        if ($len >= 2) {
            $first = $value[0];
            $last = $value[$len - 1];
            if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                $value = substr($value, 1, -1);
            }
        }

        if (getenv($key) === false && !array_key_exists($key, $_ENV) && !array_key_exists($key, $_SERVER)) {
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
            putenv("$key=$value");
        }
    }
}

/**
 * Retrieve a configuration value from environment variables.
 */
function appEnv($key, $default = null)
{
    loadEnvFile(__DIR__ . '/../.env');

    if (array_key_exists($key, $_ENV)) {
        return $_ENV[$key];
    }
    if (array_key_exists($key, $_SERVER)) {
        return $_SERVER[$key];
    }
    $val = getenv($key);
    return $val !== false ? $val : $default;
}

/**
 * Parse a boolean-like environment variable.
 */
function appEnvBool($key, $default = false)
{
    $val = appEnv($key, null);
    if ($val === null || $val === '') {
        return $default;
    }
    $parsed = filter_var($val, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $parsed === null ? $default : $parsed;
}
