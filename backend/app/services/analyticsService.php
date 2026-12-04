<?php
require_once __DIR__ . '/cacher.php';
require_once __DIR__ . '/snapshotService.php';
require_once __DIR__ . '/progressCalculator.php';

class AnalyticsService extends Model
{
    /**
     * Load cached viewDisplay profiles for a view without triggering external LeetCode requests.
     * Returns an associative map keyed by lowercased username.
     */
    public function getCachedProfilesMap(int $viewID, int $userID): array
    {
        $cacher = new Cacher($viewID, $userID);
        # Allow reading recent cache (up to 24h) for offline analytics enrichment without external API calls
        $raw = $cacher->getcache(86400);
        if ($raw === false) {
            return [];
        }

        $decoded = json_decode($raw, true);
        $list = $decoded['message']['data'] ?? null;
        if (!is_array($list)) {
            return [];
        }

        $map = [];
        foreach ($list as $item) {
            $uname = strtolower(trim((string)($item['username'] ?? '')));
            if ($uname !== '') {
                if (!isset($item['recentActivity']) && !empty($item['success']) && !empty($item['activedays']) && is_array($item['activedays'])) {
                    $item['recentActivity'] = self::deriveRecentActivityFromMonths($item['activedays']);
                }
                $map[$uname] = $item;
            }
        }
        return $map;
    }

    /**
     * Fallback helper for pre-Phase-5 cache files lacking `recentActivity`.
     */
    private static function deriveRecentActivityFromMonths(array $activedays): array
    {
        $months = array_reverse($activedays);
        $last7 = 0;
        $prior7 = 0;
        $last14 = 0;
        $prior14 = 0;
        $last30 = 0;
        $prior30 = 0;
        $collected = 0;

        foreach ($months as $month) {
            $totalDays = (int)($month['monthDays'] ?? 0);
            $activeSet = array_flip(array_map('intval', $month['activeDays'] ?? []));
            for ($day = $totalDays; $day >= 1 && $collected < 60; $day--) {
                $isActive = isset($activeSet[$day]);
                if ($isActive) {
                    if ($collected < 7) $last7++;
                    elseif ($collected < 14) $prior7++;
                    if ($collected < 14) $last14++;
                    elseif ($collected < 28) $prior14++;
                    if ($collected < 30) $last30++;
                    else $prior30++;
                }
                $collected++;
            }
            if ($collected >= 60) {
                break;
            }
        }

        return [
            'last7Days' => $last7,
            'prior7Days' => $prior7,
            'last14Days' => $last14,
            'prior14Days' => $prior14,
            'last30Days' => $last30,
            'prior30Days' => $prior30,
            'lastActiveDate' => null,
        ];
    }

    /**
     * Transparent, deterministic performance score:
     *   score = weightedSolved + progressPoints + consistencyPoints
     * Returns null when core solved statistics are unavailable (never penalizes missing data as 0).
     */
    public static function computePerformanceScore(
        ?int $easy,
        ?int $medium,
        ?int $hard,
        ?int $weeklyDelta,
        ?int $activeDaysInWindow,
        int $windowDays
    ): ?array {
        if ($easy === null || $medium === null || $hard === null) {
            return null;
        }

        $weightedSolved = ($easy * 1) + ($medium * 2) + ($hard * 3);
        $progressPoints = ($weeklyDelta !== null && $weeklyDelta > 0) ? ($weeklyDelta * 5) : 0;

        $consistencyPoints = 0;
        if ($activeDaysInWindow !== null && $windowDays > 0) {
            $ratio = min(1.0, max(0.0, $activeDaysInWindow / $windowDays));
            $consistencyPoints = (int)round($ratio * 50);
        }

        return [
            'score' => $weightedSolved + $progressPoints + $consistencyPoints,
            'components' => [
                'weightedSolved' => $weightedSolved,
                'progressPoints' => $progressPoints,
                'consistencyPoints' => $consistencyPoints,
            ],
        ];
    }

    /**
     * Classify student activity status for a 7/14/30-day UTC window without confusing
     * unavailable profiles with 0 activity.
     */
    public static function classifyActivityStatus(
        bool $hasVerifiedProfile,
        ?array $recentActivity,
        array $progress,
        int $snapshotCount,
        int $windowDays
    ): array {
        if (!$hasVerifiedProfile && $snapshotCount === 0) {
            return [
                'status' => 'insufficient_data',
                'label' => 'Insufficient Data',
                'reason' => 'No live/cached LeetCode profile or historical snapshot available.',
            ];
        }

        $key = $windowDays === 7 ? 'last7Days' : ($windowDays === 14 ? 'last14Days' : 'last30Days');
        $priorKey = $windowDays === 7 ? 'prior7Days' : ($windowDays === 14 ? 'prior14Days' : 'prior30Days');

        $activeDays = ($recentActivity !== null && isset($recentActivity[$key])) ? (int)$recentActivity[$key] : null;
        $priorDays = ($recentActivity !== null && isset($recentActivity[$priorKey])) ? (int)$recentActivity[$priorKey] : null;

        # Check negative solved delta or verified drop in active days vs prior period
        $weeklyDelta = (!empty($progress['weekly']['available'])) ? ($progress['weekly']['totalSolvedDelta'] ?? null) : null;
        $dailyDelta = (!empty($progress['daily']['available'])) ? ($progress['daily']['totalSolvedDelta'] ?? null) : null;

        if (($weeklyDelta !== null && $weeklyDelta < 0) || ($dailyDelta !== null && $dailyDelta < 0)) {
            return [
                'status' => 'declined',
                'label' => 'Declined',
                'reason' => 'Stored historical snapshots show a decrease in total solved count.',
                'activeDaysInWindow' => $activeDays,
            ];
        }

        if ($activeDays !== null && $priorDays !== null && $priorDays > 0 && $activeDays < $priorDays && $activeDays === 0) {
            return [
                'status' => 'declined',
                'label' => 'Declined',
                'reason' => "No active days in last {$windowDays}d vs {$priorDays} active day(s) in prior {$windowDays}d.",
                'activeDaysInWindow' => $activeDays,
            ];
        }

        if ($activeDays !== null) {
            if ($activeDays === 0) {
                return [
                    'status' => 'no_recent_activity',
                    'label' => 'No Recent Activity',
                    'reason' => "Verified profile has 0 active days in the last {$windowDays} UTC days.",
                    'activeDaysInWindow' => 0,
                ];
            }
            if ($priorDays !== null && $priorDays >= 3 && $activeDays <= (int)floor($priorDays / 2)) {
                return [
                    'status' => 'declined',
                    'label' => 'Declined',
                    'reason' => "Active days dropped from {$priorDays} to {$activeDays} compared to the prior {$windowDays} UTC days.",
                    'activeDaysInWindow' => $activeDays,
                ];
            }
            return [
                'status' => 'active',
                'label' => 'Active',
                'reason' => "{$activeDays} active day(s) in the last {$windowDays} UTC days.",
                'activeDaysInWindow' => $activeDays,
            ];
        }

        # Fallback when only snapshot history exists without live calendar cache
        if ($snapshotCount < 2) {
            return [
                'status' => 'insufficient_data',
                'label' => 'Insufficient Data',
                'reason' => 'Only 1 snapshot stored and no cached calendar data.',
                'activeDaysInWindow' => null,
            ];
        }

        $activeDelta = (!empty($progress['weekly']['available']))
            ? ($progress['weekly']['activeDaysDelta'] ?? null)
            : ($progress['daily']['activeDaysDelta'] ?? null);

        if ($activeDelta !== null && $activeDelta > 0) {
            return [
                'status' => 'active',
                'label' => 'Active',
                'reason' => "Snapshot history recorded +{$activeDelta} active day(s).",
                'activeDaysInWindow' => null,
            ];
        }
        if ($activeDelta === 0) {
            return [
                'status' => 'no_recent_activity',
                'label' => 'No Recent Activity',
                'reason' => 'Snapshot history shows 0 new active days in the compared period.',
                'activeDaysInWindow' => null,
            ];
        }

        return [
            'status' => 'insufficient_data',
            'label' => 'Insufficient Data',
            'reason' => 'Unable to verify calendar activity without a fresh profile sync.',
            'activeDaysInWindow' => null,
        ];
    }
}
