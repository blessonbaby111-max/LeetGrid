-- Phase 4 Rollback Script
-- Removes only the tables introduced in Phase 4.
-- Existing usersList, usersSessions, and viewsList tables and records remain untouched.

DROP TABLE IF EXISTS `snapshotSyncLogs`;
DROP TABLE IF EXISTS `studentSnapshots`;
