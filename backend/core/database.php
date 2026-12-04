<?php

class Database
{
    private static ?Database $instance = null;
    private static ?PDO $sharedPdo = null;

    private string $host;
    private string $port;
    private string $db;
    private string $user;
    private string $pass;
    private string $charset;

    public function __construct()
    {
        $this->host = (string)appEnv('DB_HOST', '127.0.0.1');
        $this->port = (string)appEnv('DB_PORT', '3306');
        $this->db = (string)appEnv('DB_NAME', '');
        $this->user = (string)appEnv('DB_USER', '');
        $this->pass = (string)appEnv('DB_PASS', '');
        $this->charset = (string)appEnv('DB_CHARSET', 'utf8mb4');
    }

    /**
     * Return a single shared Database wrapper per PHP request.
     */
    public static function getInstance(): Database
    {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /**
     * Lazily initialize and return the shared PDO connection.
     */
    private function getConnection(): PDO
    {
        if (self::$sharedPdo !== null) {
            return self::$sharedPdo;
        }

        if ($this->db === '' || $this->user === '') {
            appLogError('database', 'Missing required DB_NAME or DB_USER configuration.');
            http_response_code(500);
            die(derror('Database configuration is incomplete. Please contact the administrator.'));
        }

        $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->db};charset={$this->charset}";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_PERSISTENT => false,
        ];

        try {
            self::$sharedPdo = new PDO($dsn, $this->user, $this->pass, $options);
        } catch (PDOException $e) {
            appLogError('database_connect', $e->getMessage());
            http_response_code(500);
            die(derror('Database service is temporarily unavailable. Please try again later.'));
        }

        return self::$sharedPdo;
    }

    public function __destruct()
    {
        // Shared PDO lifecycle is managed per request and closed automatically at shutdown.
    }

    #select
    public function select($sql, $params = [])
    {
        $r = new stdClass();
        try {
            $stmt = $this->getConnection()->prepare($sql);
            $stmt->execute($params);
            $r->success = true;
            $r->data = $stmt->fetchAll();
            return $r;
        } catch (PDOException $e) {
            appLogError('database_select', $e->getMessage());
            $r->success = false;
            $r->errorMsg = $e->getMessage();
            return $r;
        }
    }

    #int,del,upd
    public function query($sql, $params = [])
    {
        $r = new stdClass();
        try {
            $stmt = $this->getConnection()->prepare($sql);
            $r->success = true;
            $r->data = $stmt->execute($params);
            $r->rowCount = $stmt->rowCount();
            return $r;
        } catch (PDOException $e) {
            appLogError('database_query', $e->getMessage());
            $r->success = false;
            $r->errorMsg = $e->getMessage();
            return $r;
        }
    }

    public function lastInsertId()
    {
        try {
            return $this->getConnection()->lastInsertId();
        } catch (PDOException $e) {
            appLogError('database_last_id', $e->getMessage());
            return false;
        }
    }
}
