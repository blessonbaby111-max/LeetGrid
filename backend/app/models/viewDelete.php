<?php
require_once __DIR__ . '/../services/cacher.php';

class viewDelete extends Model
{
    private $viewID;
    private $userID;

    public function __construct($viewID, $userID)
    {
        $this->viewID = $viewID;
        $this->userID = $userID;
    }

    public function delete()
    {
        $delete = $this->db_insert(
            "DELETE FROM `viewsList` WHERE `viewID` = :viewID AND `userID` = :userID",
            [
                ":viewID" => $this->viewID,
                ":userID" => $this->userID,
            ]
        );

        if ($delete->success) {
            $cacher = new Cacher($this->viewID, $this->userID);
            $cacher->delcache();

            if (($delete->rowCount ?? 0) === 0) {
                return derror("This monitor doesn't exist or was already removed.");
            }
            return dsuccess("Monitor removed successfully");
        }

        return derror("Couldn't remove your monitor at the moment, please try again later!");
    }
}
