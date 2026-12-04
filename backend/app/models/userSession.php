<?php

class UserSession extends Model
{
    private $sessionID;
    public $userID;

    public function __construct($sessionID)
    {
        $this->sessionID = $sessionID;
    }

    public function auth()
    {
        $auth = $this->db_select(
            'SELECT `userID` FROM usersSessions
             WHERE `sessionID` = :sessionID AND `expireDate` > NOW()
             LIMIT 1',
            [
                ":sessionID" => $this->sessionID,
            ]
        );

        if ($auth->success && count($auth->data) > 0) {
            $this->userID = $auth->data[0]["userID"];

            // Opportunistically clean up expired sessions (~5% of authenticated requests)
            try {
                if (random_int(1, 20) === 1) {
                    $this->db_insert('DELETE FROM usersSessions WHERE `expireDate` <= NOW()');
                }
            } catch (Exception $e) {
                // Non-fatal cleanup skip
            }

            return true;
        }

        return false;
    }
}
