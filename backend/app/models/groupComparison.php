<?php
require_once __DIR__ . '/../services/analyticsService.php';

class groupComparison extends Model
{
    private int $userID;
    private int $activityDays;

    public function __construct($userID, int $activityDays = 7)
    {
        $this->userID = (int)$userID;
        $this->activityDays = in_array($activityDays, [7, 14, 30], true) ? $activityDays : 7;
    }

    public function compare()
    {
        $viewsRes = $this->db_select(
            'SELECT `viewID`, `viewName`, `usersList`, `lastUpdate`
             FROM `viewsList`
             WHERE `userID` = :userID
             ORDER BY `lastUpdate` DESC
             LIMIT 10',
            [':userID' => $this->userID]
        );

        if (!$viewsRes->success) {
            return derror('Unable to load monitoring groups for comparison.');
        }

        $views = $viewsRes->data;
        if (count($views) === 0) {
            return dsuccess([
                'activityDays' => $this->activityDays,
                'generatedAt' => gmdate('Y-m-d\TH:i:s\Z'),
                'methodology' => 'Averages divide total solved problems by the number of students with verified statistics in each group so unavailable profiles and varying group sizes do not distort results.',
                'groups' => [],
            ]);
        }

        $snapshotService = new SnapshotService();
        $hasSnapshots = $snapshotService->hasSnapshotTables();
        $analytics = new AnalyticsService();
        $sinceDate = gmdate('Y-m-d', time() - (60 * 86400));

        $groups = [];
        foreach ($views as $viewRow) {
            $viewID = (int)$viewRow['viewID'];
            $viewName = (string)$viewRow['viewName'];
            $usersList = json_decode((string)$viewRow['usersList'], true);
            if (!is_array($usersList)) {
                $usersList = [];
            }

            $cachedMap = $analytics->getCachedProfilesMap($viewID, $this->userID);
            $byStudentSnaps = [];

            if ($hasSnapshots) {
                $snapRes = $this->db_select(
                    'SELECT `leetcodeUsername`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`,
                            `totalActiveDays`, `currentStreak`, `activityStatus`, `snapshotDate`
                     FROM `studentSnapshots`
                     WHERE `viewID` = :viewID AND `snapshotDate` >= :sinceDate
                     ORDER BY `snapshotDate` ASC, `snapshotID` ASC',
                    [':viewID' => $viewID, ':sinceDate' => $sinceDate]
                );
                if ($snapRes->success) {
                    foreach ($snapRes->data as $r) {
                        $byStudentSnaps[strtolower((string)$r['leetcodeUsername'])][] = $r;
                    }
                }
            }

            $studentCount = 0;
            $statsAvailableCount = 0;
            $activeCount = 0;
            $inactiveCount = 0;
            $unavailableCount = 0;
            $totalSolved = 0;
            $easySolved = 0;
            $mediumSolved = 0;
            $hardSolved = 0;
            $studentProgressList = [];

            foreach ($usersList as $pair) {
                $lower = strtolower(trim((string)($pair[0] ?? '')));
                if ($lower === '') {
                    continue;
                }
                $studentCount++;

                $cached = $cachedMap[$lower] ?? null;
                $snaps = $byStudentSnaps[$lower] ?? [];
                $snapCount = count($snaps);
                $latestSnap = $snapCount > 0 ? $snaps[$snapCount - 1] : null;
                $progress = ProgressCalculator::computeStudentProgress($snaps);
                $studentProgressList[] = $progress;

                $hasLive = is_array($cached) && !empty($cached['success']);
                $sTotal = null;
                $sEasy = null;
                $sMed = null;
                $sHard = null;

                if ($hasLive) {
                    $st = $cached['solvedStats'] ?? [];
                    $sTotal = isset($st['total']) && is_numeric($st['total']) ? (int)$st['total'] : null;
                    $sEasy = isset($st['easy']) && is_numeric($st['easy']) ? (int)$st['easy'] : null;
                    $sMed = isset($st['medium']) && is_numeric($st['medium']) ? (int)$st['medium'] : null;
                    $sHard = isset($st['hard']) && is_numeric($st['hard']) ? (int)$st['hard'] : null;
                } elseif ($latestSnap !== null) {
                    $sTotal = $latestSnap['totalSolved'] !== null ? (int)$latestSnap['totalSolved'] : null;
                    $sEasy = $latestSnap['easySolved'] !== null ? (int)$latestSnap['easySolved'] : null;
                    $sMed = $latestSnap['mediumSolved'] !== null ? (int)$latestSnap['mediumSolved'] : null;
                    $sHard = $latestSnap['hardSolved'] !== null ? (int)$latestSnap['hardSolved'] : null;
                }

                if ($sTotal !== null) {
                    $statsAvailableCount++;
                    $totalSolved += $sTotal;
                    $easySolved += $sEasy ?? 0;
                    $mediumSolved += $sMed ?? 0;
                    $hardSolved += $sHard ?? 0;
                }

                $recentAct = $hasLive ? ($cached['recentActivity'] ?? null) : null;
                $actClass = AnalyticsService::classifyActivityStatus(
                    $hasLive,
                    $recentAct,
                    $progress,
                    $snapCount,
                    $this->activityDays
                );
                if ($actClass['status'] === 'active') {
                    $activeCount++;
                } elseif ($actClass['status'] === 'no_recent_activity' || $actClass['status'] === 'declined') {
                    $inactiveCount++;
                } else {
                    $unavailableCount++;
                }
            }

            $agg = ProgressCalculator::aggregateGroupWindows($studentProgressList);
            $avgSolved = $statsAvailableCount > 0 ? round($totalSolved / $statsAvailableCount, 1) : null;

            $groups[] = [
                'viewID' => (string)$viewID,
                'viewName' => $viewName,
                'studentCount' => $studentCount,
                'statsAvailableCount' => $statsAvailableCount,
                'activeCount' => $activeCount,
                'inactiveCount' => $inactiveCount,
                'unavailableCount' => $unavailableCount,
                'totalSolved' => $statsAvailableCount > 0 ? $totalSolved : null,
                'avgSolvedPerStudent' => $avgSolved,
                'easySolved' => $statsAvailableCount > 0 ? $easySolved : null,
                'mediumSolved' => $statsAvailableCount > 0 ? $mediumSolved : null,
                'hardSolved' => $statsAvailableCount > 0 ? $hardSolved : null,
                'weeklyProgress' => $agg['weekly'],
                'monthlyProgress' => $agg['monthly'],
            ];
        }

        return dsuccess([
            'activityDays' => $this->activityDays,
            'generatedAt' => gmdate('Y-m-d\TH:i:s\Z'),
            'methodology' => 'Averages divide total solved problems by the number of students with verified statistics in each group so unavailable profiles and varying group sizes do not distort results.',
            'groups' => $groups,
        ]);
    }
}
