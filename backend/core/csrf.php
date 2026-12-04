<?php

/**
 * Resolve or lazily initialize the server-side HMAC secret for CSRF tokens.
 * In multi-instance production, configure CSRF_SECRET in environment variables.
 */
function getCsrfSecret(): string
{
    $envSecret = trim((string)appEnv('CSRF_SECRET', ''));
    if ($envSecret !== '') {
        return $envSecret;
    }

    $storageDir = __DIR__ . '/../storage';
    if (!is_dir($storageDir)) {
        @mkdir($storageDir, 0750, true);
    }
    $keyFile = $storageDir . DIRECTORY_SEPARATOR . 'csrf.key';
    if (is_file($keyFile) && is_readable($keyFile)) {
        $existing = trim((string)@file_get_contents($keyFile));
        if ($existing !== '') {
            return $existing;
        }
    }

    $generated = bin2hex(random_bytes(32));
    if (@file_put_contents($keyFile, $generated, LOCK_EX) !== false) {
        @chmod($keyFile, 0600);
        return $generated;
    }

    appLogError('csrf', 'Unable to persist generated CSRF key; falling back to DB_PASS/host entropy.');
    return hash('sha256', (string)appEnv('DB_NAME', 'lcmtr') . '|' . (string)appEnv('DB_USER', '') . '|' . __DIR__);
}

/**
 * Derive a per-session CSRF token bound to the HttpOnly sessionID without storing it in the DB.
 */
function computeCsrfToken(string $sessionID): string
{
    return hash_hmac('sha256', $sessionID, getCsrfSecret());
}

/**
 * Validate the request CSRF token against the active sessionID.
 */
function validateCsrfToken(string $sessionID): void
{
    $provided = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrfToken'] ?? ''));
    $expected = computeCsrfToken($sessionID);

    if ($provided === '' || !hash_equals($expected, $provided)) {
        http_response_code(403);
        die(derror('Invalid or missing CSRF token. Please refresh the page and try again.'));
    }
}

/**
 * Parse allowed origins from CORS_ALLOWED_ORIGINS plus the current server origin.
 */
function getAllowedOrigins(): array
{
    $rawOrigins = (string)appEnv('CORS_ALLOWED_ORIGINS', 'http://localhost:5173');
    $allowed = array_values(array_filter(array_map('trim', explode(',', $rawOrigins))));

    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($host !== '') {
        $scheme = shouldUseSecureCookie() ? 'https' : 'http';
        $selfOrigin = $scheme . '://' . $host;
        if (!in_array($selfOrigin, $allowed, true)) {
            $allowed[] = $selfOrigin;
        }
    }

    return $allowed;
}

/**
 * Enforce Origin / Referer matching on state-changing POST requests when browser headers are present.
 */
function enforceRequestOrigin(array $allowedOrigins): void
{
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        if (!in_array($origin, $allowedOrigins, true)) {
            http_response_code(403);
            die(derror('Request origin is not allowed.'));
        }
        return;
    }

    $referer = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
    if ($referer !== '') {
        $parts = parse_url($referer);
        if (is_array($parts) && isset($parts['scheme'], $parts['host'])) {
            $refOrigin = $parts['scheme'] . '://' . $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
            if (!in_array($refOrigin, $allowedOrigins, true)) {
                http_response_code(403);
                die(derror('Request referer origin is not allowed.'));
            }
        }
    }
}
