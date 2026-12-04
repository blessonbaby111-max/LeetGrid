<?php

/**
 * Writes sanitized server-side error details privately to log files / PHP error_log
 * without leaking internal technical information to API clients.
 */
function appLogError($context, $message)
{
    $timestamp = gmdate('Y-m-d\TH:i:s\Z');
    $safeMessage = str_replace(["\r", "\n"], ' ', (string)$message);
    $entry = "[$timestamp] [$context] $safeMessage";

    $logDir = appEnv('APP_LOG_DIR', __DIR__ . '/../storage/logs');
    if ($logDir !== '' && (is_dir($logDir) || @mkdir($logDir, 0750, true))) {
        $logFile = rtrim($logDir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'app.log';
        if (@file_put_contents($logFile, $entry . PHP_EOL, FILE_APPEND | LOCK_EX) !== false) {
            return;
        }
    }

    error_log($entry);
}
