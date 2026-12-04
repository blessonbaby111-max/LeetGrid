<?php

class userLogin extends Model
{
    private $username;
    private $password;
    private $expiry_date;

    public function __construct($username, $password)
    {
        $this->username = $username;
        $this->password = $password;
        $this->expiry_date = time() + (3600 * 24);
    }

    public function login()
    {
        $login = $this->db_select(
            'SELECT `userID`, `password` FROM usersList WHERE `username` = :username LIMIT 1',
            [
                ":username" => $this->username
            ]
        );

        if ($login->success) {
            if (count($login->data) > 0 && password_verify($this->password, (string)$login->data[0]["password"])) {
                return $this->createSession($login->data[0]["userID"]);
            }
            return derror("Username or Password are incorrect!");
        }

        return derror("We encountered an unknown error, please try again later!");
    }

    private function createSession($userID)
    {
        $sessionID = $this->generateID();
        $ipAddress = (string)($_SERVER['REMOTE_ADDR'] ?? '');
        $userAgent = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 1024);

        $session = $this->db_insert(
            "INSERT INTO `usersSessions` (`sessionID`, `userID`, `ipAddress`, `userAgent`, `creationDate`, `expireDate`)
             VALUES (:sessionID, :userID, :ipAddress, :userAgent, NOW(), DATE_ADD(NOW(), INTERVAL :expireDate SECOND))",
            [
                ":sessionID" => $sessionID,
                ":userID" => $userID,
                ":ipAddress" => $ipAddress,
                ":userAgent" => $userAgent,
                ":expireDate" => (3600 * 24),
            ]
        );

        if ($session->success) {
            setSessionCookie($sessionID, $this->expiry_date);
            return json_encode([
                "success" => true,
                "message" => "Logged in successfully",
                "csrfToken" => computeCsrfToken($sessionID),
            ]);
        }

        appLogError('userLogin', 'Failed to insert session for userID=' . $userID);
        return derror("We were unable to log you in at this time, please try again later!");
    }

    private function generateID()
    {
        return bin2hex(random_bytes(32)); // 64-character secure token
    }
}
