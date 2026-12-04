<?php

class ProgressCalculator
{
    /**
     * Compute daily, weekly (7+ day), and monthly (30+ day) deltas for a student's
     * chronologically sorted snapshots without fabricating missing data.
     */
    public static function computeStudentProgress(array $snapshots): array
    {
        $count = count($snapshots);
        if ($count === 0) {
            $empty = [
                'available' => false,
                'reason' => 'No historical snapshots available yet.',
            ];
            return [
                'daily' => $empty,
                'weekly' => $empty,
                'monthly' => $empty,
                'trend' => 'unavailable',
            ];
        }

        if ($count < 2) {
            $insufficient = [
                'available' => false,
                'reason' => 'Insufficient historical data (only 1 snapshot stored).',
            ];
            return [
                'daily' => $insufficient,
                'weekly' => $insufficient,
                'monthly' => $insufficient,
                'trend' => 'insufficient_data',
            ];
        }

        $latest = $snapshots[$count - 1];
        $latestDate = (string)$latest['snapshotDate'];
        $earliestDate = (string)$snapshots[0]['snapshotDate'];

        $daily = self::computeWindow($snapshots, $latest, $latestDate, 1, $earliestDate, true);
        $weekly = self::computeWindow($snapshots, $latest, $latestDate, 7, $earliestDate, false);
        $monthly = self::computeWindow($snapshots, $latest, $latestDate, 30, $earliestDate, false);

        $trend = 'unavailable';
        $refWindow = $weekly['available'] ? $weekly : $daily;
        if (!empty($refWindow['available']) && $refWindow['totalSolvedDelta'] !== null) {
            if ($refWindow['totalSolvedDelta'] > 0) {
                $trend = 'improving';
            } elseif ($refWindow['totalSolvedDelta'] === 0) {
                $trend = 'steady';
            } else {
                $trend = 'declined';
            }
        }

        return [
            'daily' => $daily,
            'weekly' => $weekly,
            'monthly' => $monthly,
            'trend' => $trend,
        ];
    }

    private static function computeWindow(
        array $snapshots,
        array $latest,
        string $latestDate,
        int $minDaysAgo,
        string $earliestDate,
        bool $allowPreviousIfGap
    ): array {
        $latestTs = strtotime($latestDate . ' 00:00:00 UTC');
        $targetTs = $latestTs - ($minDaysAgo * 86400);
        $targetDate = gmdate('Y-m-d', $targetTs);

        $baseline = null;
        for ($i = count($snapshots) - 2; $i >= 0; $i--) {
            $cand = $snapshots[$i];
            if ((string)$cand['snapshotDate'] <= $targetDate) {
                $baseline = $cand;
                break;
            }
        }

        if ($baseline === null) {
            if ($allowPreviousIfGap) {
                $baseline = $snapshots[count($snapshots) - 2];
            } else {
                return [
                    'available' => false,
                    'reason' => "Need at least {$minDaysAgo} days of snapshot history (earliest: {$earliestDate}).",
                ];
            }
        }

        $fromDate = (string)$baseline['snapshotDate'];
        $fromTs = strtotime($fromDate . ' 00:00:00 UTC');
        $daysBetween = max(1, (int)round(($latestTs - $fromTs) / 86400));

        return [
            'available' => true,
            'fromDate' => $fromDate,
            'toDate' => $latestDate,
            'daysBetween' => $daysBetween,
            'exactMatch' => ($daysBetween === $minDaysAgo),
            'totalSolvedDelta' => self::diffNullable($latest['totalSolved'] ?? null, $baseline['totalSolved'] ?? null),
            'easySolvedDelta' => self::diffNullable($latest['easySolved'] ?? null, $baseline['easySolved'] ?? null),
            'mediumSolvedDelta' => self::diffNullable($latest['mediumSolved'] ?? null, $baseline['mediumSolved'] ?? null),
            'hardSolvedDelta' => self::diffNullable($latest['hardSolved'] ?? null, $baseline['hardSolved'] ?? null),
            'activeDaysDelta' => self::diffNullable($latest['totalActiveDays'] ?? null, $baseline['totalActiveDays'] ?? null),
            'streakChange' => self::diffNullable($latest['currentStreak'] ?? null, $baseline['currentStreak'] ?? null),
        ];
    }

    private static function diffNullable($current, $previous): ?int
    {
        if ($current === null || $previous === null || !is_numeric($current) || !is_numeric($previous)) {
            return null;
        }
        return (int)$current - (int)$previous;
    }

    /**
     * Aggregate daily, weekly, and monthly solved deltas across students with valid comparisons.
     */
    public static function aggregateGroupWindows(array $studentEntries): array
    {
        $windows = ['daily', 'weekly', 'monthly'];
        $result = [];

        foreach ($windows as $win) {
            $included = 0;
            $totalDelta = 0;
            $easyDelta = 0;
            $mediumDelta = 0;
            $hardDelta = 0;
            $activeDaysDelta = 0;
            $hasActiveDays = false;
            $fromDates = [];
            $toDates = [];

            foreach ($studentEntries as $entry) {
                $w = $entry[$win] ?? null;
                if (!$w || empty($w['available']) || $w['totalSolvedDelta'] === null) {
                    continue;
                }
                $included++;
                $totalDelta += (int)$w['totalSolvedDelta'];
                $easyDelta += (int)($w['easySolvedDelta'] ?? 0);
                $mediumDelta += (int)($w['mediumSolvedDelta'] ?? 0);
                $hardDelta += (int)($w['hardSolvedDelta'] ?? 0);
                if ($w['activeDaysDelta'] !== null) {
                    $activeDaysDelta += (int)$w['activeDaysDelta'];
                    $hasActiveDays = true;
                }
                if (!empty($w['fromDate'])) {
                    $fromDates[] = $w['fromDate'];
                }
                if (!empty($w['toDate'])) {
                    $toDates[] = $w['toDate'];
                }
            }

            if ($included === 0) {
                $result[$win] = [
                    'available' => false,
                    'includedStudents' => 0,
                ];
            } else {
                sort($fromDates);
                sort($toDates);
                $result[$win] = [
                    'available' => true,
                    'includedStudents' => $included,
                    'totalSolvedDelta' => $totalDelta,
                    'easySolvedDelta' => $easyDelta,
                    'mediumSolvedDelta' => $mediumDelta,
                    'hardSolvedDelta' => $hardDelta,
                    'activeDaysDelta' => $hasActiveDays ? $activeDaysDelta : null,
                    'earliestFromDate' => $fromDates[0] ?? null,
                    'latestToDate' => $toDates[count($toDates) - 1] ?? null,
                ];
            }
        }

        return $result;
    }
}
