<?php
require_once __DIR__ . '/../services/cacher.php';

class viewUpdate extends Model
{
    private $viewID;
    private $viewName;
    private $usersList;
    private $userID;

    public function __construct($viewID, $viewName, $usersList, $userID)
    {
        $this->viewID = $viewID;
        $this->viewName = $viewName;
        $this->usersList = $usersList;
        $this->userID = $userID;
    }

    public function update()
    {
        $existing = $this->db_select(
            'SELECT `viewID` FROM `viewsList` WHERE `viewID` = :viewID AND `userID` = :userID LIMIT 1',
            [
                ":viewID" => $this->viewID,
                ":userID" => $this->userID,
            ]
        );

        if ($existing->success !== true) {
            return derror("We are having a database issue please try again later!");
        }

        if (count($existing->data) === 0) {
            return derror("Monitor not found or you do not have permission to edit it.");
        }

        $update = $this->db_insert(
            "UPDATE `viewsList`
             SET `viewName` = :viewName, `usersList` = :usersList, `lastUpdate` = NOW()
             WHERE `viewID` = :viewID AND `userID` = :userID",
            [
                ":viewName" => $this->viewName,
                ":usersList" => $this->usersList,
                ":viewID" => $this->viewID,
                ":userID" => $this->userID,
            ]
        );

        if ($update->success) {
            $cacher = new Cacher($this->viewID, $this->userID);
            $cacher->delcache();

            return dsuccess([
                "viewID" => $this->viewID,
                "viewName" => $this->viewName,
            ]);
        }

        return derror("We were unable to update your monitor at this time, please try again later!");
    }
}
