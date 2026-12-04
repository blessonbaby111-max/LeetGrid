<?php

/**
 * Simple file-backed fixed-window rate limiter keyed by client IP and action.
 * Terminates with a generic JSON error if the limit is exceeded.
 */
function enforceRateLimit($action, $maxAttempts, $windowSeconds, $errorMessage = 'Too many attempts. Please wait a few minutes and try again.')
{
    if ($maxAttempts <= 0 || $windowSeconds <= 0) {
        return;
    }

    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $key = hash('sha256', $action . '|' . $ip);

    $baseDir = appEnv('CACHE_DIR', '');
    if ($baseDir === '') {
        $baseDir = sys_get_temp_dir();
    }
    $rateDir = rtrim($baseDir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'lcmtr_ratelimit';
    if (!is_dir($rateDir)) {
        @mkdir($rateDir, 0750, true);
    }

    $filePath = $rateDir . DIRECTORY_SEPARATOR . $key . '.json';
    $now = time();

    $fp = @fopen($filePath, 'c+');
    if ($fp === false) {
        // Fail open cleanly if temp storage is temporarily unwritable, but log privately
        appLogError('rateLimiter', "Unable to open rate limit file for action=$action");
        return;
    }

    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $data = $raw ? json_decode($raw, true) : null;

        if (!is_array($data) || !isset($data['resetAt']) || $data['resetAt'] <= $now) {
            $data = [
                'count' => 1,
                'resetAt' => $now + $windowSeconds,
            ];
        } else {
            $data['count'] = (int)($data['count'] ?? 0) + 1;
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);

        if ($data['count'] > $maxAttempts) {
            http_response_code(429);
            die(derror($errorMessage));
        }
    } else {
        fclose($fp);
    }
}
