<?php

class Model
{
    protected ?Database $database = null;

    private function initDB(): Database
    {
        if ($this->database === null) {
            $this->database = Database::getInstance();
        }
        return $this->database;
    }

    public function db_select($sql, $param = [])
    {
        return $this->initDB()->select($sql, $param);
    }

    public function db_insert($sql, $param = [])
    {
        return $this->initDB()->query($sql, $param);
    }

    public function db_lastID()
    {
        return $this->initDB()->lastInsertId();
    }
}
