-- Phase 4 Migration: Historical LeetCode Progress Tracking
-- Target Database: lcmtr (MySQL 8.0+ / MariaDB 10.4+)
-- Non-destructive additive migration: preserves usersList, usersSessions, and viewsList.

CREATE TABLE IF NOT EXISTS `studentSnapshots` (
  `snapshotID` bigint NOT NULL AUTO_INCREMENT,
  `viewID` bigint NOT NULL,
  `leetcodeUsername` varchar(32) NOT NULL,
  `totalSolved` int DEFAULT NULL,
  `easySolved` int DEFAULT NULL,
  `mediumSolved` int DEFAULT NULL,
  `hardSolved` int DEFAULT NULL,
  `totalActiveDays` int DEFAULT NULL,
  `currentStreak` int DEFAULT NULL,
  `activityStatus` tinyint(1) DEFAULT NULL,
  `snapshotDate` date NOT NULL,
  `capturedAt` datetime NOT NULL,
  PRIMARY KEY (`snapshotID`),
  UNIQUE KEY `uq_snapshot_view_user_date` (`viewID`, `leetcodeUsername`, `snapshotDate`),
  KEY `idx_snapshot_view_date` (`viewID`, `snapshotDate`),
  KEY `idx_snapshot_user_date` (`leetcodeUsername`, `snapshotDate`),
  CONSTRAINT `fk_studentSnapshots_view` FOREIGN KEY (`viewID`) REFERENCES `viewsList` (`viewID`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `snapshotSyncLogs` (
  `syncID` bigint NOT NULL AUTO_INCREMENT,
  `viewID` bigint DEFAULT NULL,
  `triggerType` varchar(16) NOT NULL,
  `snapshotDate` date NOT NULL,
  `status` varchar(16) NOT NULL,
  `totalStudents` int NOT NULL DEFAULT 0,
  `syncedCount` int NOT NULL DEFAULT 0,
  `failedCount` int NOT NULL DEFAULT 0,
  `errorSummary` text DEFAULT NULL,
  `startedAt` datetime NOT NULL,
  `finishedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`syncID`),
  KEY `idx_synclog_date` (`snapshotDate`),
  KEY `idx_synclog_view_date` (`viewID`, `snapshotDate`),
  CONSTRAINT `fk_syncLogs_view` FOREIGN KEY (`viewID`) REFERENCES `viewsList` (`viewID`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
