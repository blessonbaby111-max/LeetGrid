<?php
require_once __DIR__ . '/../services/snapshotService.php';

class historySync extends Model
{
    private int $viewID;
    private int $userID;
    private bool $force;

    public function __construct($viewID, $userID, bool $force = false)
    {
        $this->viewID = (int)$viewID;
        $this->userID = (int)$userID;
        $this->force = $force;
    }

    public function run()
    {
        $service = new SnapshotService();
        $sharedCache = [];
        $result = $service->syncView($this->viewID, $this->userID, 'manual', gmdate('Y-m-d'), $this->force, $sharedCache);

        if (empty($result['success'])) {
            return derror($result['message'] ?? 'Unable to synchronize snapshots at this time.');
        }

        return dsuccess($result);
    }
}
