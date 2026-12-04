<?php

class Cacher
{
    private string $cache_path;

    public function __construct($viewID, $userID)
    {
        $safeViewID = preg_replace('/[^0-9A-Za-z_-]/', '', (string)$viewID);
        $safeUserID = preg_replace('/[^0-9A-Za-z_-]/', '', (string)$userID);

        $baseDir = function_exists('appEnv') ? (string)appEnv('CACHE_DIR', '') : '';
        if ($baseDir === '') {
            $baseDir = sys_get_temp_dir();
        }
        $cacheDir = rtrim($baseDir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'lcmtr_cache';
        if (!is_dir($cacheDir)) {
            @mkdir($cacheDir, 0750, true);
        }
        if (!is_dir($cacheDir) || !is_writable($cacheDir)) {
            $cacheDir = sys_get_temp_dir();
        }

        $this->cache_path = rtrim($cacheDir, DIRECTORY_SEPARATOR)
            . DIRECTORY_SEPARATOR
            . $safeViewID . '_' . $safeUserID . '_lcmtr.tmp';
    }

    public function setcache($data)
    {
        @file_put_contents($this->cache_path, $data, LOCK_EX);
    }

    public function getcache($maxAge)
    {
        if (file_exists($this->cache_path) && (filemtime($this->cache_path) >= (time() - $maxAge))) {
            $contents = @file_get_contents($this->cache_path);
            return $contents !== false ? $contents : false;
        }
        return false;
    }

    public function delcache()
    {
        if (file_exists($this->cache_path)) {
            @unlink($this->cache_path);
        }
    }
}
