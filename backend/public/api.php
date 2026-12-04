<?php
ini_set('display_errors', '0');

# Core services
require_once __DIR__ . '/../core/env.php';
require_once __DIR__ . '/../core/logger.php';
require_once __DIR__ . '/../core/cookies.php';
require_once __DIR__ . '/../core/csrf.php';
require_once __DIR__ . '/../core/rateLimiter.php';
require_once __DIR__ . '/../core/validators.php';
require_once __DIR__ . '/../core/responser.php';
require_once __DIR__ . '/../core/database.php';
require_once __DIR__ . '/../core/model.php';

# Environment-configured CORS
$allowedOrigins = getAllowedOrigins();
$requestOrigin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));

if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $requestOrigin);
    header("Vary: Origin");
    header("Access-Control-Allow-Credentials: true");
}
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Accept, X-CSRF-Token");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    if ($requestOrigin !== '' && !in_array($requestOrigin, $allowedOrigins, true)) {
        http_response_code(403);
        exit;
    }
    http_response_code(204);
    exit;
}

header("Content-Type: application/json");

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    die(derror("Method not allowed"));
}

enforceRequestOrigin($allowedOrigins);

# Requested service
$target = $_POST["service"] ?? '';
switch ($target) {
    case 'userCreate':
        require_once __DIR__ . '/../app/controllers/userCreateController.php';
        break;

    case 'userLogin':
        require_once __DIR__ . '/../app/controllers/userLoginController.php';
        break;

    case 'userLogout':
        require_once __DIR__ . '/../app/controllers/userLogoutController.php';
        break;

    case 'userData':
        require_once __DIR__ . '/../app/controllers/userDataController.php';
        break;

    case 'viewDisplay':
        require_once __DIR__ . '/../app/controllers/viewDisplayController.php';
        break;

    case 'viewCreate':
        require_once __DIR__ . '/../app/controllers/viewCreateController.php';
        break;

    case 'viewDelete':
        require_once __DIR__ . '/../app/controllers/viewDeleteController.php';
        break;

    case 'viewUpdate':
        require_once __DIR__ . '/../app/controllers/viewUpdateController.php';
        break;

    case 'viewRefresh':
        require_once __DIR__ . '/../app/controllers/viewRefreshController.php';
        break;

    case 'historySummary':
        require_once __DIR__ . '/../app/controllers/historySummaryController.php';
        break;

    case 'historyStudent':
        require_once __DIR__ . '/../app/controllers/historyStudentController.php';
        break;

    case 'historySync':
        require_once __DIR__ . '/../app/controllers/historySyncController.php';
        break;

    case 'analyticsReport':
        require_once __DIR__ . '/../app/controllers/analyticsReportController.php';
        break;

    case 'groupComparison':
        require_once __DIR__ . '/../app/controllers/groupComparisonController.php';
        break;

    default:
        echo derror("Requested service doesn't exist");
}
