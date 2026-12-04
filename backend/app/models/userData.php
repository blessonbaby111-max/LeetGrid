<?php

class userData extends Model
{
    private $userID;
    private string $sessionID;

    public function __construct($userID, string $sessionID = '')
    {
        $this->userID = $userID;
        $this->sessionID = $sessionID;
    }

    public function listAll()
    {
        $userData = $this->db_select(
            'SELECT `username`, `email` FROM usersList WHERE `userID` = :userID LIMIT 1',
            [
                ":userID" => $this->userID,
            ]
        );

        $viewList = $this->db_select(
            'SELECT `viewName`, `viewID` FROM viewsList WHERE `userID` = :userID ORDER BY `lastUpdate` DESC LIMIT 10',
            [
                ":userID" => $this->userID,
            ]
        );

        if ($userData->success === true && $viewList->success === true) {
            if (count($userData->data) > 0) {
                $userInfo = [
                    "username" => $userData->data[0]["username"],
                    "email" => $userData->data[0]["email"],
                    "views" => json_encode($viewList->data),
                ];

                return json_encode([
                    "success" => true,
                    "message" => json_encode($userInfo),
                    "csrfToken" => $this->sessionID !== '' ? computeCsrfToken($this->sessionID) : '',
                ]);
            }

            clearSessionCookie();
            return dauth();
        }

        return derror("We are unable to display your views at the moment, please try again later!");
    }
}
