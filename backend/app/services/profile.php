<?php
/**
 * Script: Leetcode Profiler
 * Author: Adel Srour <code@adel.dev>
 * GitHub: https://github.com/adelsrour
 * License: MIT
 */

class Profile
{
    public function genProfile($response, $username, $userTitle, $network_error, $numMonths = 3)
    {
        $prevTimezone = date_default_timezone_get();
        date_default_timezone_set('UTC');

        try {
            $decoded = is_string($response) ? json_decode($response) : null;
            $jsonInvalid = is_string($response) && trim($response) !== '' && (json_last_error() !== JSON_ERROR_NONE || !is_object($decoded));

            $matchedUsers = $decoded->data->matchedUser ?? null;
            $errors = (string)($decoded->errors[0]->message ?? '');

            if (!empty($network_error[0])) {
                $errors = trim($errors . ($errors !== '' ? ' | ' : '') . (string)$network_error[1]);
            } elseif ($jsonInvalid) {
                $errors = trim($errors . ($errors !== '' ? ' | ' : '') . 'Malformed response received from LeetCode API');
            } elseif ($matchedUsers === null && $errors === '') {
                $errors = 'LeetCode profile not found or unavailable';
            }

            # Get submissions timestamp map and calendar metadata
            $userCalendar = $decoded->data->matchedUser->userCalendar ?? null;
            $submissionsRaw = $userCalendar->submissionCalendar ?? '{}';
            $submissions = is_string($submissionsRaw) ? json_decode($submissionsRaw, true) : [];
            if (!is_array($submissions)) {
                $submissions = [];
            }

            # Extract streak and totalActiveDays only when reliably present on matchedUser.userCalendar
            $streak = ($matchedUsers !== null && isset($userCalendar->streak) && is_numeric($userCalendar->streak))
                ? (int)$userCalendar->streak
                : null;
            $totalActiveDays = ($matchedUsers !== null && isset($userCalendar->totalActiveDays) && is_numeric($userCalendar->totalActiveDays))
                ? (int)$userCalendar->totalActiveDays
                : null;

            # Get user profile image and other details
            $profileImg = (string)($decoded->data->matchedUser->profile->userAvatar ?? '');
            $ranking = ($matchedUsers !== null && isset($decoded->data->matchedUser->profile->ranking) && is_numeric($decoded->data->matchedUser->profile->ranking))
                ? (string)$decoded->data->matchedUser->profile->ranking
                : '';
            $realName = (string)($decoded->data->matchedUser->profile->realName ?? '');
            $solved = $decoded->data->matchedUser->submitStats->acSubmissionNum ?? [];

            $solvedStats = [
                'total' => null,
                'easy' => null,
                'medium' => null,
                'hard' => null,
            ];
            if ($matchedUsers !== null && is_array($solved)) {
                foreach ($solved as $entry) {
                    $difficulty = strtolower((string)(is_object($entry) ? ($entry->difficulty ?? '') : ($entry['difficulty'] ?? '')));
                    $count = is_object($entry) ? ($entry->count ?? null) : ($entry['count'] ?? null);
                    if ($count === null || !is_numeric($count)) {
                        continue;
                    }
                    $intCount = (int)$count;
                    if ($difficulty === 'all') {
                        $solvedStats['total'] = $intCount;
                    } elseif ($difficulty === 'easy') {
                        $solvedStats['easy'] = $intCount;
                    } elseif ($difficulty === 'medium') {
                        $solvedStats['medium'] = $intCount;
                    } elseif ($difficulty === 'hard') {
                        $solvedStats['hard'] = $intCount;
                    }
                }
            }

            # Build the last $numMonths buckets keyed by YYYY-MM so year boundaries (Jan/Feb) work accurately
            $currentDate = time();
            $currentYm = date('Y-m', $currentDate);
            $firstDayCurrentMonth = strtotime(date('Y-m-01', $currentDate));

            $monthBuckets = [];
            for ($i = $numMonths - 1; $i >= 0; $i--) {
                $monthTs = strtotime("-$i month", $firstDayCurrentMonth);
                $ym = date('Y-m', $monthTs);
                $monthBuckets[$ym] = [
                    'monthName' => date('F', $monthTs),
                    'activeMap' => [],
                ];
            }

            # Load active days into the matching YYYY-MM bucket and track UTC active dates
            $todayUtcDate = date('Y-m-d', $currentDate);
            $todayMidnightUtc = strtotime($todayUtcDate . ' 00:00:00 UTC');
            $activeToday = ($matchedUsers !== null) ? false : null;
            $activeDateSet = [];

            foreach ($submissions as $timestamp => $submissionCount) {
                if ((int)$submissionCount <= 0) {
                    continue;
                }
                $ts = (int)$timestamp;
                $utcDate = date('Y-m-d', $ts);
                if ($matchedUsers !== null) {
                    $activeDateSet[$utcDate] = true;
                    if ($utcDate === $todayUtcDate) {
                        $activeToday = true;
                    }
                }
                $ym = date('Y-m', $ts);
                if (isset($monthBuckets[$ym])) {
                    $day = (int)date('j', $ts);
                    $monthBuckets[$ym]['activeMap'][$day] = true;
                }
            }

            $recentActivity = null;
            if ($matchedUsers !== null) {
                $counts = [
                    'last7Days' => 0,
                    'prior7Days' => 0,
                    'last14Days' => 0,
                    'prior14Days' => 0,
                    'last30Days' => 0,
                    'prior30Days' => 0,
                ];
                $lastActiveDate = null;
                foreach (array_keys($activeDateSet) as $dStr) {
                    if ($lastActiveDate === null || $dStr > $lastActiveDate) {
                        $lastActiveDate = $dStr;
                    }
                    $dTs = strtotime($dStr . ' 00:00:00 UTC');
                    $daysAgo = (int)floor(($todayMidnightUtc - $dTs) / 86400);
                    if ($daysAgo >= 0) {
                        if ($daysAgo < 7) $counts['last7Days']++;
                        elseif ($daysAgo < 14) $counts['prior7Days']++;
                        if ($daysAgo < 14) $counts['last14Days']++;
                        elseif ($daysAgo < 28) $counts['prior14Days']++;
                        if ($daysAgo < 30) $counts['last30Days']++;
                        elseif ($daysAgo < 60) $counts['prior30Days']++;
                    }
                }
                $counts['lastActiveDate'] = $lastActiveDate;
                $recentActivity = $counts;
            }

            # Format the months for the frontend
            $finalData = [
                'activedays' => [],
            ];

            foreach ($monthBuckets as $ym => $bucket) {
                if ($ym === $currentYm) {
                    $numDays = (int)date('j', $currentDate);
                } else {
                    $numDays = (int)date('t', strtotime($ym . '-01'));
                }

                $activeDays = array_keys($bucket['activeMap']);
                sort($activeDays, SORT_NUMERIC);

                $finalData['activedays'][] = [
                    'monthName' => $bucket['monthName'],
                    'monthDays' => $numDays,
                    'activeDays' => $activeDays,
                    'missedDays' => max(0, $numDays - count($activeDays)),
                ];
            }

            if (empty($userTitle)) {
                $userTitle = $realName !== '' ? $realName : (string)$username;
            }

            $finalData['success'] = true;
            if ($matchedUsers === null || $errors !== '') {
                $finalData['success'] = false;
                $finalData['message'] = $errors;
            }
            $finalData['username'] = (string)$username;
            $finalData['usertitle'] = (string)$userTitle;
            $finalData['profileimg'] = $profileImg;
            $finalData['ranking'] = $ranking;
            $finalData['solved'] = is_array($solved) ? $solved : [];
            $finalData['solvedStats'] = $solvedStats;
            $finalData['streak'] = $streak;
            $finalData['totalActiveDays'] = $totalActiveDays;
            $finalData['activeToday'] = $activeToday;
            $finalData['recentActivity'] = $recentActivity;

            $lastMonth = end($finalData['activedays']);
            $finalData['ontrack'] = ($lastMonth !== false && $lastMonth['missedDays'] === 0);

            return $finalData;
        } finally {
            date_default_timezone_set($prevTimezone);
        }
    }
}
