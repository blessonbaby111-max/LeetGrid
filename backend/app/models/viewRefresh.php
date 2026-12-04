<?php
require_once __DIR__ . '/../services/leetcode.php';
require_once __DIR__ . '/../services/cacher.php';
require_once __DIR__ . '/../services/snapshotService.php';

class viewRefresh extends Model
{
    private $cacher;
    private $leetcode;
    private $viewID;
    private $userID;
    private string $targetUsername;

    public function __construct($viewID, $userID, string $targetUsername = '')
    {
        $this->viewID = $viewID;
        $this->userID = $userID;
        $this->targetUsername = trim($targetUsername);
        $this->leetcode = new Leetcode();
        $this->cacher = new Cacher($this->viewID, $this->userID);
    }

    public function refresh()
    {
        $results = $this->db_select(
            'SELECT `viewName`, `viewID`, `usersList` FROM `viewsList` WHERE `viewID` = :viewID AND `userID` = :userID LIMIT 1',
            [
                ":viewID" => $this->viewID,
                ":userID" => $this->userID,
            ]
        );

        if ($results->success !== true) {
            return derror("We are having a database issue please try again later!");
        }

        if (count($results->data) === 0) {
            return derror("This monitor doesn't exist or you do not have permission to refresh it!");
        }

        $viewName = (string)$results->data[0]["viewName"];
        $usersList = json_decode((string)$results->data[0]["usersList"], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        # Single-student targeted refresh
        if ($this->targetUsername !== '') {
            $matchedPair = null;
            foreach ($usersList as $pair) {
                if (isset($pair[0]) && strcasecmp((string)$pair[0], $this->targetUsername) === 0) {
                    $matchedPair = $pair;
                    break;
                }
            }

            if ($matchedPair === null) {
                return derror("The requested LeetCode username was not found in this monitor.");
            }

            $refreshedList = $this->leetcode->initRequest([$matchedPair]);
            $refreshedProfile = $refreshedList[0] ?? null;
            if ($refreshedProfile === null) {
                return derror("Unable to refresh the student profile right now.");
            }

            $cachedAt = gmdate('Y-m-d\TH:i:s\Z');

            # Patch existing valid cache in place if available so we do not re-fetch all students
            $existingCacheRaw = $this->cacher->getcache(3600);
            if (!$this->leetcode->hadTransportFailure && $existingCacheRaw !== false) {
                $existingCache = json_decode($existingCacheRaw, true);
                if (is_array($existingCache) && isset($existingCache['message']['data']) && is_array($existingCache['message']['data'])) {
                    foreach ($existingCache['message']['data'] as $idx => $entry) {
                        if (isset($entry['username']) && strcasecmp((string)$entry['username'], $this->targetUsername) === 0) {
                            $existingCache['message']['data'][$idx] = $refreshedProfile;
                        }
                    }
                    $existingCache['message']['cachedAt'] = $cachedAt;
                    $this->cacher->setcache(json_encode($existingCache));
                }
            }
            if (!$this->leetcode->hadTransportFailure) {
                (new SnapshotService())->tryPassiveCapture((int)$this->viewID, [$refreshedProfile]);
            }

            return dsuccess([
                "viewID" => $this->viewID,
                "viewName" => $viewName,
                "cachedAt" => $cachedAt,
                "refreshedUser" => $refreshedProfile,
            ]);
        }

        # Full-group refresh: invalidate cache and re-fetch in controlled batches
        $this->cacher->delcache();
        $apiData = $this->leetcode->initRequest($usersList);
        $cachedAt = gmdate('Y-m-d\TH:i:s\Z');

        $final_response = dsuccess([
            "viewID" => $this->viewID,
            "viewName" => $viewName,
            "storedUsers" => $usersList,
            "cachedAt" => $cachedAt,
            "data" => $apiData,
        ]);

        if (!$this->leetcode->hadTransportFailure) {
            $this->cacher->setcache($final_response);
            (new SnapshotService())->tryPassiveCapture((int)$this->viewID, $apiData);
        }

        return $final_response;
    }
}
