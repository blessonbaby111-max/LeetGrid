<?php
require_once __DIR__ . '/../services/leetcode.php';
require_once __DIR__ . '/../services/cacher.php';
require_once __DIR__ . '/../services/snapshotService.php';

class viewDisplay extends Model
{
    private $cacher;
    private $leetcode;
    private $viewID;
    private $userID;

    public function __construct($viewID, $userID)
    {
        $this->viewID = $viewID;
        $this->userID = $userID;
        $this->leetcode = new Leetcode();
        $this->cacher = new Cacher($this->viewID, $this->userID);
    }

    public function fetch()
    {
        # Check if viewID has cache (1 hour TTL)
        $cache_data = $this->cacher->getcache(3600);
        if ($cache_data !== false) {
            return $cache_data;
        }

        # No cache => get data from db
        $results = $this->db_select(
            'SELECT `viewName`, `viewID`, `usersList` FROM viewsList WHERE `viewID` = :viewID AND `userID` = :userID LIMIT 1',
            [
                ":viewID" => $this->viewID,
                ":userID" => $this->userID,
            ]
        );

        if ($results->success !== true) {
            return derror("We are having a database issue please try again later!");
        }

        if (count($results->data) === 0) {
            return derror("This monitor you are trying to watch doesn't exist!");
        }

        $viewName = (string)$results->data[0]["viewName"];
        $usersList = json_decode((string)$results->data[0]["usersList"], true);
        if (!is_array($usersList)) {
            $usersList = [];
        }

        $apiData = $this->leetcode->initRequest($usersList);
        $final_response = dsuccess([
            "viewID" => $this->viewID,
            "viewName" => $viewName,
            "storedUsers" => $usersList,
            "cachedAt" => gmdate('Y-m-d\TH:i:s\Z'),
            "data" => $apiData,
        ]);

        # Avoid poisoning the 1-hour cache on transient LeetCode transport/rate-limit outages
        if (!$this->leetcode->hadTransportFailure) {
            $this->cacher->setcache($final_response);
            (new SnapshotService())->tryPassiveCapture((int)$this->viewID, $apiData);
        }

        return $final_response;
    }
}
