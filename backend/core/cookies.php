<?php

/**
 * Resolve whether the current request should mark cookies as Secure.
 */
function shouldUseSecureCookie(): bool
{
    $setting = strtolower(trim((string)appEnv('COOKIE_SECURE', 'auto')));
    if ($setting === 'true' || $setting === '1') {
        return true;
    }
    if ($setting === 'false' || $setting === '0') {
        return false;
    }

    $https = $_SERVER['HTTPS'] ?? '';
    $forwardedProto = strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    $port = $_SERVER['SERVER_PORT'] ?? null;

    return ($https !== '' && strtolower($https) !== 'off')
        || $forwardedProto === 'https'
        || (string)$port === '443';
}

/**
 * Build consistent HttpOnly session cookie attributes.
 */
function buildSessionCookieOptions(int $expires): array
{
    $sameSite = (string)appEnv('COOKIE_SAMESITE', 'Lax');
    if (!in_array($sameSite, ['Lax', 'Strict', 'None'], true)) {
        $sameSite = 'Lax';
    }

    $secure = shouldUseSecureCookie();
    if ($sameSite === 'None') {
        // Browsers reject SameSite=None cookies without Secure
        $secure = true;
    }

    $options = [
        'expires' => $expires,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => $sameSite,
    ];

    $domain = trim((string)appEnv('COOKIE_DOMAIN', ''));
    if ($domain !== '') {
        $options['domain'] = $domain;
    }

    return $options;
}

function setSessionCookie(string $sessionID, int $expires): void
{
    setcookie('sessionID', $sessionID, buildSessionCookieOptions($expires));
}

function clearSessionCookie(): void
{
    setcookie('sessionID', '', buildSessionCookieOptions(time() - 3600));
}
