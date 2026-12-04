<?php
/**
 * Script: Browser Emulator
 * Author: Adel Srour <code@adel.dev>
 * GitHub: https://github.com/adelsrour
 * License: MIT
 */

require_once __DIR__ . '/profile.php';

class Leetcode extends Profile
{
    private $mh; # Curl multi handler
    private array $pendingRequests = []; # Queued user descriptors
    public int $rps = 5; # Batch size per cycle
    public int $batchDelayUs = 250000; # 250ms delay between batches
    public int $defaultMonths = 3;
    public bool $hadTransportFailure = false;

    public function __construct()
    {
        $this->mh = curl_multi_init();
    }

    public function __destruct()
    {
        if ($this->mh) {
            curl_multi_close($this->mh);
            $this->mh = null;
        }
    }

    public function initRequest($usernames)
    {
        $this->pendingRequests = [];
        $this->hadTransportFailure = false;

        foreach ($usernames as $userInfo) {
            $username = (string)($userInfo[0] ?? '');
            $userTitle = (string)($userInfo[1] ?? '');
            if ($username === '') {
                continue;
            }
            $this->pendingRequests[] = [$username, $userTitle];
        }

        return $this->execRequest();
    }

    private function createHandle(string $username)
    {
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, 'https://leetcode.com/graphql/');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        curl_setopt($ch, CURLOPT_TIMEOUT, 20);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0',
            'Accept: */*',
            'Accept-Language: en-US,en;q=0.5',
            'Content-Type: application/json',
            'DNT: 1',
            'Sec-GPC: 1',
            'Connection: keep-alive',
            'Sec-Fetch-Dest: empty',
            'Sec-Fetch-Mode: cors',
            'Sec-Fetch-Site: same-origin',
            'TE: trailers'
        ]);
        curl_setopt($ch, CURLOPT_ENCODING, "");

        $data = [
            'query' => "query userProfileCalendar(\$username: String!, \$year: Int) { matchedUser(username: \$username) { profile { realName userAvatar ranking } submitStats: submitStatsGlobal { acSubmissionNum { difficulty count } } userCalendar(year: \$year) { activeYears streak totalActiveDays dccBadges { timestamp badge { name icon } } submissionCalendar } } }",
            'variables' => ['username' => $username],
            'operationName' => 'userProfileCalendar'
        ];
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));

        return $ch;
    }

    private function execRequest()
    {
        $users_data = [];

        while (!empty($this->pendingRequests)) {
            $batchItems = array_splice($this->pendingRequests, 0, max(1, $this->rps));
            $activeHandles = [];

            foreach ($batchItems as $item) {
                $ch = $this->createHandle($item[0]);
                curl_multi_add_handle($this->mh, $ch);
                $activeHandles[] = [$item[0], $item[1], $ch];
            }

            $running = null;
            do {
                $status = curl_multi_exec($this->mh, $running);
                if ($running > 0 && $status === CURLM_OK) {
                    $selected = curl_multi_select($this->mh, 1.0);
                    if ($selected === -1) {
                        usleep(10000);
                    }
                }
            } while ($running > 0 && ($status === CURLM_OK || $status === CURLM_CALL_MULTI_PERFORM));

            foreach ($activeHandles as $reqInfo) {
                $username = $reqInfo[0];
                $userTitle = $reqInfo[1];
                $ch = $reqInfo[2];

                $response = curl_multi_getcontent($ch);
                $curlErrno = curl_errno($ch);
                $curlError = curl_error($ch);
                $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);

                $network_error = [];
                if ($curlErrno !== 0) {
                    $this->hadTransportFailure = true;
                    $network_error = [true, "Network error while contacting LeetCode: " . $curlError];
                } elseif ($httpCode < 200 || $httpCode >= 300) {
                    if ($httpCode === 429 || $httpCode >= 500 || $httpCode === 403) {
                        $this->hadTransportFailure = true;
                    }
                    $network_error = [true, "LeetCode API returned HTTP " . $httpCode];
                } elseif ($response === false || trim((string)$response) === '') {
                    $this->hadTransportFailure = true;
                    $network_error = [true, "Empty response received from LeetCode API"];
                }

                curl_multi_remove_handle($this->mh, $ch);
                curl_close($ch);

                $users_data[] = $this->genProfile(
                    $response,
                    $username,
                    $userTitle,
                    $network_error,
                    $this->defaultMonths
                );
            }

            # Controlled delay between batches to reduce LeetCode rate-limit risk
            if (!empty($this->pendingRequests) && $this->batchDelayUs > 0) {
                usleep($this->batchDelayUs);
            }
        }

        return $users_data;
    }
}
