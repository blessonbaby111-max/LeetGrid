<?php
require_once __DIR__ . '/leetcode.php';
require_once __DIR__ . '/cacher.php';

class SnapshotService extends Model
{
    private ?bool $tablesAvailable = null;

    /**
     * Check safely whether Phase 4 snapshot tables exist (prevents breaking existing flows pre-migration).
     */
    public function hasSnapshotTables(): bool
    {
        if ($this->tablesAvailable !== null) {
            return $this->tablesAvailable;
        }

        $res = $this->db_select("SHOW TABLES LIKE 'studentSnapshots'", []);
        $resLogs = $this->db_select("SHOW TABLES LIKE 'snapshotSyncLogs'", []);
        $this->tablesAvailable = ($res->success && count($res->data) > 0 && $resLogs->success && count($resLogs->data) > 0);
        return $this->tablesAvailable;
    }

    /**
     * Persist valid student profiles for a view on the given UTC snapshotDate.
     * Never writes fake 0s or overwrites valid same-day snapshots on failed fetches.
     */
    public function persistProfiles(int $viewID, array $profiles, string $snapshotDate): array
    {
        if (!$this->hasSnapshotTables()) {
            return ['synced' => 0, 'failed' => 0, 'errors' => ['Snapshot tables not migrated.']];
        }

        $synced = 0;
        $failed = 0;
        $errors = [];
        $capturedAt = gmdate('Y-m-d H:i:s');

        foreach ($profiles as $profile) {
            $username = strtolower(trim((string)($profile['username'] ?? '')));
            if ($username === '') {
                continue;
            }

            if (empty($profile['success'])) {
                $failed++;
                $msg = trim((string)($profile['message'] ?? 'Profile unavailable'));
                $errors[] = "{$username}: {$msg}";
                continue;
            }

            $stats = $profile['solvedStats'] ?? [];
            $totalSolved = isset($stats['total']) && is_numeric($stats['total']) ? (int)$stats['total'] : null;
            $easySolved = isset($stats['easy']) && is_numeric($stats['easy']) ? (int)$stats['easy'] : null;
            $mediumSolved = isset($stats['medium']) && is_numeric($stats['medium']) ? (int)$stats['medium'] : null;
            $hardSolved = isset($stats['hard']) && is_numeric($stats['hard']) ? (int)$stats['hard'] : null;
            $totalActiveDays = isset($profile['totalActiveDays']) && is_numeric($profile['totalActiveDays']) ? (int)$profile['totalActiveDays'] : null;
            $currentStreak = isset($profile['streak']) && is_numeric($profile['streak']) ? (int)$profile['streak'] : null;

            $activeToday = $profile['activeToday'] ?? null;
            $activityStatus = $activeToday === null ? null : ($activeToday ? 1 : 0);

            $upsert = $this->db_insert(
                "INSERT INTO `studentSnapshots` (
                    `viewID`, `leetcodeUsername`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`,
                    `totalActiveDays`, `currentStreak`, `activityStatus`, `snapshotDate`, `capturedAt`
                ) VALUES (
                    :viewID, :username, :totalSolved, :easySolved, :mediumSolved, :hardSolved,
                    :totalActiveDays, :currentStreak, :activityStatus, :snapshotDate, :capturedAt
                )
                ON DUPLICATE KEY UPDATE
                    `totalSolved` = COALESCE(VALUES(`totalSolved`), `totalSolved`),
                    `easySolved` = COALESCE(VALUES(`easySolved`), `easySolved`),
                    `mediumSolved` = COALESCE(VALUES(`mediumSolved`), `mediumSolved`),
                    `hardSolved` = COALESCE(VALUES(`hardSolved`), `hardSolved`),
                    `totalActiveDays` = COALESCE(VALUES(`totalActiveDays`), `totalActiveDays`),
                    `currentStreak` = COALESCE(VALUES(`currentStreak`), `currentStreak`),
                    `activityStatus` = COALESCE(VALUES(`activityStatus`), `activityStatus`),
                    `capturedAt` = VALUES(`capturedAt`)",
                [
                    ':viewID' => $viewID,
                    ':username' => $username,
                    ':totalSolved' => $totalSolved,
                    ':easySolved' => $easySolved,
                    ':mediumSolved' => $mediumSolved,
                    ':hardSolved' => $hardSolved,
                    ':totalActiveDays' => $totalActiveDays,
                    ':currentStreak' => $currentStreak,
                    ':activityStatus' => $activityStatus,
                    ':snapshotDate' => $snapshotDate,
                    ':capturedAt' => $capturedAt,
                ]
            );

            if ($upsert->success) {
                $synced++;
            } else {
                $failed++;
                $errors[] = "{$username}: database write failed";
            }
        }

        return [
            'synced' => $synced,
            'failed' => $failed,
            'errors' => $errors,
        ];
    }

    /**
     * Best-effort hook used by viewDisplay/viewRefresh to capture today's snapshot
     * when snapshot tables exist without blocking or failing normal dashboard responses.
     */
    public function tryPassiveCapture(int $viewID, array $profiles): void
    {
        try {
            if (!$this->hasSnapshotTables() || empty($profiles)) {
                return;
            }
            $this->persistProfiles($viewID, $profiles, gmdate('Y-m-d'));
        } catch (Throwable $e) {
            appLogError('snapshot_passive', $e->getMessage());
        }
    }

    /**
     * Synchronize one monitoring group for a specific UTC date (default today).
     * Skips students that already have a valid snapshot for the date unless $force = true.
     * Shares $sharedProfileCache across groups within a CLI run to minimize LeetCode requests.
     */
    public function syncView(
        int $viewID,
        ?int $ownerUserID = null,
        string $triggerType = 'manual',
        ?string $snapshotDate = null,
        bool $force = false,
        array &$sharedProfileCache = []
    ): array {
        if (!$this->hasSnapshotTables()) {
            return [
                'success' => false,
                'message' => 'Historical snapshot tables are not installed. Run the Phase 4 database migration first.',
            ];
        }

        $date = $snapshotDate ?: gmdate('Y-m-d');
        $startedAt = gmdate('Y-m-d H:i:s');

        if ($ownerUserID !== null) {
            $viewRes = $this->db_select(
                'SELECT `viewID`, `userID`, `viewName`, `usersList` FROM `viewsList` WHERE `viewID` = :viewID AND `userID` = :userID LIMIT 1',
                [':viewID' => $viewID, ':userID' => $ownerUserID]
            );
        } else {
            $viewRes = $this->db_select(
                'SELECT `viewID`, `userID`, `viewName`, `usersList` FROM `viewsList` WHERE `viewID` = :viewID LIMIT 1',
                [':viewID' => $viewID]
            );
        }

        if (!$viewRes->success) {
            return ['success' => false, 'message' => 'Unable to query monitoring group.'];
        }
        if (count($viewRes->data) === 0) {
            return ['success' => false, 'message' => 'Monitor not found or access denied.'];
        }

        $row = $viewRes->data[0];
        $viewOwnerId = (int)$row['userID'];
        $usersList = json_decode((string)$row['usersList'], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        # Deduplicate usernames for fetching within this group while preserving original pairs
        $totalStudents = count($usersList);
        $alreadySyncedMap = [];

        if (!$force && $totalStudents > 0) {
            $existingRows = $this->db_select(
                'SELECT `leetcodeUsername` FROM `studentSnapshots`
                 WHERE `viewID` = :viewID AND `snapshotDate` = :snapshotDate AND `totalSolved` IS NOT NULL',
                [':viewID' => $viewID, ':snapshotDate' => $date]
            );
            if ($existingRows->success) {
                foreach ($existingRows->data as $r) {
                    $alreadySyncedMap[strtolower((string)$r['leetcodeUsername'])] = true;
                }
            }
        }

        $toFetch = [];
        $profilesToPersist = [];
        $skippedCount = 0;

        foreach ($usersList as $pair) {
            $handle = strtolower(trim((string)($pair[0] ?? '')));
            $title = (string)($pair[1] ?? '');
            if ($handle === '') {
                continue;
            }
            if (!$force && isset($alreadySyncedMap[$handle])) {
                $skippedCount++;
                continue;
            }
            if (isset($sharedProfileCache[$handle])) {
                $profilesToPersist[] = $sharedProfileCache[$handle];
                continue;
            }
            if (!isset($toFetch[$handle])) {
                $toFetch[$handle] = [$pair[0], $title];
            }
        }

        if (!empty($toFetch)) {
            $leetcode = new Leetcode();
            $fetchedProfiles = $leetcode->initRequest(array_values($toFetch));
            foreach ($fetchedProfiles as $prof) {
                $uname = strtolower(trim((string)($prof['username'] ?? '')));
                if ($uname !== '') {
                    if (!empty($prof['success'])) {
                        $sharedProfileCache[$uname] = $prof;
                    }
                    $profilesToPersist[] = $prof;
                }
            }
        }

        $persistResult = $this->persistProfiles($viewID, $profilesToPersist, $date);
        $syncedCount = $persistResult['synced'];
        $failedCount = $persistResult['failed'];
        $errors = $persistResult['errors'];

        if ($totalStudents === 0) {
            $status = 'success';
        } elseif ($failedCount === 0) {
            $status = 'success';
        } elseif ($syncedCount > 0 || $skippedCount > 0) {
            $status = 'partial';
        } else {
            $status = 'failed';
        }

        $errorSummary = empty($errors) ? null : mb_substr(implode(' ; ', $errors), 0, 2000, 'UTF-8');
        $finishedAt = gmdate('Y-m-d H:i:s');

        $this->db_insert(
            "INSERT INTO `snapshotSyncLogs` (
                `viewID`, `triggerType`, `snapshotDate`, `status`, `totalStudents`,
                `syncedCount`, `failedCount`, `errorSummary`, `startedAt`, `finishedAt`
            ) VALUES (
                :viewID, :triggerType, :snapshotDate, :status, :totalStudents,
                :syncedCount, :failedCount, :errorSummary, :startedAt, :finishedAt
            )",
            [
                ':viewID' => $viewID,
                ':triggerType' => $triggerType,
                ':snapshotDate' => $date,
                ':status' => $status,
                ':totalStudents' => $totalStudents,
                ':syncedCount' => $syncedCount,
                ':failedCount' => $failedCount,
                ':errorSummary' => $errorSummary,
                ':startedAt' => $startedAt,
                ':finishedAt' => $finishedAt,
            ]
        );

        # Also refresh the 1-hour view cache on manual sync if full data was fetched cleanly
        if ($triggerType === 'manual' && $syncedCount > 0) {
            $cacher = new Cacher($viewID, $viewOwnerId);
            $cacher->delcache();
        }

        return [
            'success' => true,
            'viewID' => $viewID,
            'snapshotDate' => $date,
            'status' => $status,
            'totalStudents' => $totalStudents,
            'syncedCount' => $syncedCount,
            'skippedCount' => $skippedCount,
            'failedCount' => $failedCount,
            'errorSummary' => $errorSummary,
            'finishedAt' => $finishedAt,
        ];
    }
}
