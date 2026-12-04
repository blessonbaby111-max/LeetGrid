<?php
require_once __DIR__ . '/../services/analyticsService.php';

class analyticsReport extends Model
{
    private int $viewID;
    private int $userID;
    private string $period;
    private int $activityDays;

    public function __construct($viewID, $userID, string $period = 'weekly', int $activityDays = 7)
    {
        $this->viewID = (int)$viewID;
        $this->userID = (int)$userID;
        $this->period = $period === 'monthly' ? 'monthly' : 'weekly';
        $this->activityDays = in_array($activityDays, [7, 14, 30], true) ? $activityDays : ($this->period === 'monthly' ? 30 : 7);
    }

    public function generate()
    {
        $viewRes = $this->db_select(
            'SELECT `viewID`, `viewName`, `usersList` FROM `viewsList` WHERE `viewID` = :viewID AND `userID` = :userID LIMIT 1',
            [
                ':viewID' => $this->viewID,
                ':userID' => $this->userID,
            ]
        );

        if (!$viewRes->success) {
            return derror('We are having a database issue please try again later!');
        }
        if (count($viewRes->data) === 0) {
            return derror("This monitor doesn't exist or you do not have access to it!");
        }

        $viewName = (string)$viewRes->data[0]['viewName'];
        $usersList = json_decode((string)$viewRes->data[0]['usersList'], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        $analytics = new AnalyticsService();
        $cachedMap = $analytics->getCachedProfilesMap($this->viewID, $this->userID);

        $snapshotService = new SnapshotService();
        $hasSnapshots = $snapshotService->hasSnapshotTables();

        $lookbackDays = $this->period === 'monthly' ? 60 : 21;
        $sinceDate = gmdate('Y-m-d', time() - ($lookbackDays * 86400));

        $byStudentSnaps = [];
        $timelineMap = [];
        if ($hasSnapshots) {
            $snapRes = $this->db_select(
                'SELECT `leetcodeUsername`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`,
                        `totalActiveDays`, `currentStreak`, `activityStatus`, `snapshotDate`, `capturedAt`
                 FROM `studentSnapshots`
                 WHERE `viewID` = :viewID AND `snapshotDate` >= :sinceDate
                 ORDER BY `snapshotDate` ASC, `snapshotID` ASC',
                [
                    ':viewID' => $this->viewID,
                    ':sinceDate' => $sinceDate,
                ]
            );
            if ($snapRes->success) {
                foreach ($snapRes->data as $row) {
                    $handle = strtolower((string)$row['leetcodeUsername']);
                    $byStudentSnaps[$handle][] = $row;

                    $d = (string)$row['snapshotDate'];
                    if (!isset($timelineMap[$d])) {
                        $timelineMap[$d] = [
                            'date' => $d,
                            'capturedStudents' => 0,
                            'totalSolved' => 0,
                            'easySolved' => 0,
                            'mediumSolved' => 0,
                            'hardSolved' => 0,
                        ];
                    }
                    $timelineMap[$d]['capturedStudents']++;
                    if ($row['totalSolved'] !== null && is_numeric($row['totalSolved'])) {
                        $timelineMap[$d]['totalSolved'] += (int)$row['totalSolved'];
                        $timelineMap[$d]['easySolved'] += (int)($row['easySolved'] ?? 0);
                        $timelineMap[$d]['mediumSolved'] += (int)($row['mediumSolved'] ?? 0);
                        $timelineMap[$d]['hardSolved'] += (int)($row['hardSolved'] ?? 0);
                    }
                }
            }
        }
        ksort($timelineMap);

        $reportStudents = [];
        $activeCount = 0;
        $noRecentCount = 0;
        $declinedCount = 0;
        $insufficientCount = 0;
        $sumTotal = 0;
        $sumEasy = 0;
        $sumMedium = 0;
        $sumHard = 0;
        $statsAvailableCount = 0;

        foreach ($usersList as $pair) {
            $rawHandle = trim((string)($pair[0] ?? ''));
            $lower = strtolower($rawHandle);
            if ($lower === '') {
                continue;
            }
            $customTitle = trim((string)($pair[1] ?? ''));

            $cached = $cachedMap[$lower] ?? null;
            $snaps = $byStudentSnaps[$lower] ?? [];
            $snapCount = count($snaps);
            $latestSnap = $snapCount > 0 ? $snaps[$snapCount - 1] : null;
            $progress = ProgressCalculator::computeStudentProgress($snaps);

            $hasLiveSuccess = is_array($cached) && !empty($cached['success']);
            $displayName = $customTitle !== ''
                ? $customTitle
                : ($hasLiveSuccess && !empty($cached['usertitle']) ? (string)$cached['usertitle'] : $rawHandle);

            # Prefer live/cached stats when valid; fall back to latest stored snapshot
            $totalSolved = null;
            $easySolved = null;
            $mediumSolved = null;
            $hardSolved = null;
            $streak = null;
            $totalActiveDays = null;

            if ($hasLiveSuccess) {
                $st = $cached['solvedStats'] ?? [];
                $totalSolved = isset($st['total']) && is_numeric($st['total']) ? (int)$st['total'] : null;
                $easySolved = isset($st['easy']) && is_numeric($st['easy']) ? (int)$st['easy'] : null;
                $mediumSolved = isset($st['medium']) && is_numeric($st['medium']) ? (int)$st['medium'] : null;
                $hardSolved = isset($st['hard']) && is_numeric($st['hard']) ? (int)$st['hard'] : null;
                $streak = isset($cached['streak']) && is_numeric($cached['streak']) ? (int)$cached['streak'] : null;
                $totalActiveDays = isset($cached['totalActiveDays']) && is_numeric($cached['totalActiveDays']) ? (int)$cached['totalActiveDays'] : null;
            } elseif ($latestSnap !== null) {
                $totalSolved = $latestSnap['totalSolved'] !== null ? (int)$latestSnap['totalSolved'] : null;
                $easySolved = $latestSnap['easySolved'] !== null ? (int)$latestSnap['easySolved'] : null;
                $mediumSolved = $latestSnap['mediumSolved'] !== null ? (int)$latestSnap['mediumSolved'] : null;
                $hardSolved = $latestSnap['hardSolved'] !== null ? (int)$latestSnap['hardSolved'] : null;
                $streak = $latestSnap['currentStreak'] !== null ? (int)$latestSnap['currentStreak'] : null;
                $totalActiveDays = $latestSnap['totalActiveDays'] !== null ? (int)$latestSnap['totalActiveDays'] : null;
            }

            if ($totalSolved !== null) {
                $statsAvailableCount++;
                $sumTotal += $totalSolved;
                $sumEasy += $easySolved ?? 0;
                $sumMedium += $mediumSolved ?? 0;
                $sumHard += $hardSolved ?? 0;
            }

            $recentActivity = $hasLiveSuccess ? ($cached['recentActivity'] ?? null) : null;
            $activityClass = AnalyticsService::classifyActivityStatus(
                $hasLiveSuccess,
                $recentActivity,
                $progress,
                $snapCount,
                $this->activityDays
            );

            if ($activityClass['status'] === 'active') $activeCount++;
            elseif ($activityClass['status'] === 'no_recent_activity') $noRecentCount++;
            elseif ($activityClass['status'] === 'declined') $declinedCount++;
            else $insufficientCount++;

            $periodWindow = $this->period === 'monthly' ? $progress['monthly'] : $progress['weekly'];
            $weeklyDelta = !empty($progress['weekly']['available']) ? ($progress['weekly']['totalSolvedDelta'] ?? null) : null;
            $perfScore = AnalyticsService::computePerformanceScore(
                $easySolved,
                $mediumSolved,
                $hardSolved,
                $weeklyDelta,
                $activityClass['activeDaysInWindow'] ?? null,
                $this->activityDays
            );

            $reportStudents[] = [
                'username' => $rawHandle,
                'usertitle' => $displayName,
                'totalSolved' => $totalSolved,
                'easySolved' => $easySolved,
                'mediumSolved' => $mediumSolved,
                'hardSolved' => $hardSolved,
                'streak' => $streak,
                'totalActiveDays' => $totalActiveDays,
                'activityStatus' => $activityClass['status'],
                'activityLabel' => $activityClass['label'],
                'activityReason' => $activityClass['reason'],
                'activeDaysInWindow' => $activityClass['activeDaysInWindow'] ?? null,
                'snapshotCount' => $snapCount,
                'daily' => $progress['daily'],
                'weekly' => $progress['weekly'],
                'monthly' => $progress['monthly'],
                'periodProgress' => $periodWindow,
                'performanceScore' => $perfScore,
            ];
        }

        $groupAggregates = ProgressCalculator::aggregateGroupWindows($reportStudents);
        $periodSummary = $this->period === 'monthly' ? $groupAggregates['monthly'] : $groupAggregates['weekly'];

        $topImprovers = array_values(array_filter($reportStudents, function ($s) {
            return !empty($s['periodProgress']['available']) && ($s['periodProgress']['totalSolvedDelta'] ?? 0) > 0;
        }));
        usort($topImprovers, function ($a, $b) {
            return ($b['periodProgress']['totalSolvedDelta'] ?? 0) <=> ($a['periodProgress']['totalSolvedDelta'] ?? 0);
        });

        $inactiveStudents = array_values(array_filter($reportStudents, fn($s) => $s['activityStatus'] === 'no_recent_activity'));
        $declinedStudents = array_values(array_filter($reportStudents, fn($s) => $s['activityStatus'] === 'declined'));
        $insufficientStudents = array_values(array_filter($reportStudents, fn($s) => $s['activityStatus'] === 'insufficient_data'));

        return dsuccess([
            'viewID' => (string)$this->viewID,
            'viewName' => $viewName,
            'period' => $this->period,
            'activityDays' => $this->activityDays,
            'generatedAt' => gmdate('Y-m-d\TH:i:s\Z'),
            'hasSnapshotTables' => $hasSnapshots,
            'summary' => [
                'totalStudents' => count($reportStudents),
                'statsAvailableCount' => $statsAvailableCount,
                'activeCount' => $activeCount,
                'noRecentActivityCount' => $noRecentCount,
                'declinedCount' => $declinedCount,
                'insufficientDataCount' => $insufficientCount,
                'totalSolved' => $statsAvailableCount > 0 ? $sumTotal : null,
                'easySolved' => $statsAvailableCount > 0 ? $sumEasy : null,
                'mediumSolved' => $statsAvailableCount > 0 ? $sumMedium : null,
                'hardSolved' => $statsAvailableCount > 0 ? $sumHard : null,
                'periodProgress' => $periodSummary,
            ],
            'topImprovers' => array_slice($topImprovers, 0, 10),
            'inactiveStudents' => $inactiveStudents,
            'declinedStudents' => $declinedStudents,
            'insufficientDataStudents' => $insufficientStudents,
            'timeline' => array_values($timelineMap),
            'students' => $reportStudents,
        ]);
    }
}
