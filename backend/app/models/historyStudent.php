<?php
require_once __DIR__ . '/../services/snapshotService.php';
require_once __DIR__ . '/../services/progressCalculator.php';

class historyStudent extends Model
{
    private int $viewID;
    private int $userID;
    private string $username;
    private int $rangeDays;

    public function __construct($viewID, $userID, string $username, int $rangeDays = 30)
    {
        $this->viewID = (int)$viewID;
        $this->userID = (int)$userID;
        $this->username = trim($username);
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

        $usersList = json_decode((string)$viewRes->data[0]['usersList'], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        $matchedTitle = $this->username;
        $foundInGroup = false;
        foreach ($usersList as $pair) {
            if (isset($pair[0]) && strcasecmp((string)$pair[0], $this->username) === 0) {
                $foundInGroup = true;
                $matchedTitle = trim((string)($pair[1] ?? '')) !== '' ? trim((string)$pair[1]) : (string)$pair[0];
                break;
            }
        }

        if (!$foundInGroup) {
            return derror('The requested student is not in this monitoring group.');
        }

        $snapshotService = new SnapshotService();
        if (!$snapshotService->hasSnapshotTables()) {
            return dsuccess([
                'viewID' => (string)$this->viewID,
                'username' => $this->username,
                'usertitle' => $matchedTitle,
                'rangeDays' => $this->rangeDays,
                'migrationRequired' => true,
                'snapshots' => [],
                'progress' => ProgressCalculator::computeStudentProgress([]),
            ]);
        }

        $sinceDate = gmdate('Y-m-d', time() - ($this->rangeDays * 86400));
        $snapRes = $this->db_select(
            'SELECT `snapshotDate`, `capturedAt`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`,
                    `totalActiveDays`, `currentStreak`, `activityStatus`
             FROM `studentSnapshots`
             WHERE `viewID` = :viewID AND `leetcodeUsername` = :username AND `snapshotDate` >= :sinceDate
             ORDER BY `snapshotDate` ASC, `snapshotID` ASC',
            [
                ':viewID' => $this->viewID,
                ':username' => strtolower($this->username),
                ':sinceDate' => $sinceDate,
            ]
        );

        if (!$snapRes->success) {
            return derror('Unable to load student snapshot history at the moment.');
        }

        $snapshots = $snapRes->data;
        $progress = ProgressCalculator::computeStudentProgress($snapshots);

        return dsuccess([
            'viewID' => (string)$this->viewID,
            'username' => $this->username,
            'usertitle' => $matchedTitle,
            'rangeDays' => $this->rangeDays,
            'migrationRequired' => false,
            'snapshots' => $snapshots,
            'progress' => $progress,
        ]);
    }
}
