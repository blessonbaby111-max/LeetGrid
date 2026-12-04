<?php
require_once __DIR__ . '/../services/snapshotService.php';
require_once __DIR__ . '/../services/progressCalculator.php';

class historySummary extends Model
{
    private int $viewID;
    private int $userID;
    private int $rangeDays;

    public function __construct($viewID, $userID, int $rangeDays = 30)
    {
        $this->viewID = (int)$viewID;
        $this->userID = (int)$userID;
        $this->rangeDays = max(7, min(365, $rangeDays));
    }

    public function fetch()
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

        $snapshotService = new SnapshotService();
        if (!$snapshotService->hasSnapshotTables()) {
            return dsuccess([
                'viewID' => (string)$this->viewID,
                'viewName' => (string)$viewRes->data[0]['viewName'],
                'rangeDays' => $this->rangeDays,
                'migrationRequired' => true,
                'lastSync' => null,
                'groupSummary' => [
                    'totalSnapshots' => 0,
                    'studentsWithHistory' => 0,
                    'daily' => ['available' => false, 'includedStudents' => 0],
                    'weekly' => ['available' => false, 'includedStudents' => 0],
                    'monthly' => ['available' => false, 'includedStudents' => 0],
                ],
                'groupTimeline' => [],
                'students' => [],
            ]);
        }

        $viewName = (string)$viewRes->data[0]['viewName'];
        $usersList = json_decode((string)$viewRes->data[0]['usersList'], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        $titleByHandle = [];
        $displayOrder = [];
        foreach ($usersList as $pair) {
            $rawHandle = trim((string)($pair[0] ?? ''));
            $lowerHandle = strtolower($rawHandle);
            if ($lowerHandle === '') {
                continue;
            }
            if (!isset($titleByHandle[$lowerHandle])) {
                $titleByHandle[$lowerHandle] = [
                    'username' => $rawHandle,
                    'usertitle' => trim((string)($pair[1] ?? '')) !== '' ? trim((string)$pair[1]) : $rawHandle,
                ];
                $displayOrder[] = $lowerHandle;
            }
        }

        $sinceDate = gmdate('Y-m-d', time() - ($this->rangeDays * 86400));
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

        if (!$snapRes->success) {
            return derror('Unable to load historical snapshots at the moment.');
        }

        $rows = $snapRes->data;
        $byStudent = [];
        $timelineMap = [];

        foreach ($rows as $row) {
            $handle = strtolower((string)$row['leetcodeUsername']);
            if (!isset($byStudent[$handle])) {
                $byStudent[$handle] = [];
            }
            $byStudent[$handle][] = $row;

            $date = (string)$row['snapshotDate'];
            if (!isset($timelineMap[$date])) {
                $timelineMap[$date] = [
                    'date' => $date,
                    'capturedStudents' => 0,
                    'statsStudents' => 0,
                    'totalSolved' => 0,
                    'easySolved' => 0,
                    'mediumSolved' => 0,
                    'hardSolved' => 0,
                    'activeCount' => 0,
                ];
            }
            $timelineMap[$date]['capturedStudents']++;
            if ($row['totalSolved'] !== null && is_numeric($row['totalSolved'])) {
                $timelineMap[$date]['statsStudents']++;
                $timelineMap[$date]['totalSolved'] += (int)$row['totalSolved'];
                $timelineMap[$date]['easySolved'] += (int)($row['easySolved'] ?? 0);
                $timelineMap[$date]['mediumSolved'] += (int)($row['mediumSolved'] ?? 0);
                $timelineMap[$date]['hardSolved'] += (int)($row['hardSolved'] ?? 0);
            }
            if ((int)($row['activityStatus'] ?? 0) === 1) {
                $timelineMap[$date]['activeCount']++;
            }
        }

        ksort($timelineMap);
        $groupTimeline = array_values($timelineMap);

        $studentsSummary = [];
        $studentsWithHistory = 0;

        foreach ($displayOrder as $lowerHandle) {
            $meta = $titleByHandle[$lowerHandle];
            $studentSnaps = $byStudent[$lowerHandle] ?? [];
            $progress = ProgressCalculator::computeStudentProgress($studentSnaps);
            $snapCount = count($studentSnaps);
            if ($snapCount >= 2) {
                $studentsWithHistory++;
            }
            $latest = $snapCount > 0 ? $studentSnaps[$snapCount - 1] : null;

            $studentsSummary[] = [
                'username' => $meta['username'],
                'usertitle' => $meta['usertitle'],
                'snapshotCount' => $snapCount,
                'latestSnapshot' => $latest,
                'trend' => $progress['trend'],
                'daily' => $progress['daily'],
                'weekly' => $progress['weekly'],
                'monthly' => $progress['monthly'],
            ];
        }

        $groupAggregates = ProgressCalculator::aggregateGroupWindows($studentsSummary);

        $syncRes = $this->db_select(
            'SELECT `syncID`, `triggerType`, `snapshotDate`, `status`, `totalStudents`,
                    `syncedCount`, `failedCount`, `errorSummary`, `startedAt`, `finishedAt`
             FROM `snapshotSyncLogs`
             WHERE `viewID` = :viewID
             ORDER BY `syncID` DESC
             LIMIT 1',
            [':viewID' => $this->viewID]
        );
        $lastSync = ($syncRes->success && count($syncRes->data) > 0) ? $syncRes->data[0] : null;

        return dsuccess([
            'viewID' => (string)$this->viewID,
            'viewName' => $viewName,
            'rangeDays' => $this->rangeDays,
            'migrationRequired' => false,
            'lastSync' => $lastSync,
            'groupSummary' => [
                'totalSnapshots' => count($rows),
                'studentsWithHistory' => $studentsWithHistory,
                'daily' => $groupAggregates['daily'],
                'weekly' => $groupAggregates['weekly'],
                'monthly' => $groupAggregates['monthly'],
            ],
            'groupTimeline' => $groupTimeline,
            'students' => $studentsSummary,
        ]);
    }
}
