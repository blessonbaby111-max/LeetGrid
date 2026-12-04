$RuntimeBase = Join-Path $env:LOCALAPPDATA "lcmtr-runtime"
$PidFile = Join-Path $RuntimeBase "demo_pids.json"
$MariaAdmin = Join-Path $RuntimeBase "mariadb\bin\mariadb-admin.exe"

if (Test-Path $PidFile) {
    $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
    foreach ($name in @("vite", "php")) {
        $procId = $pids.$name
        if ($procId) {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        }
    }
    if ($pids.mariadb) {
        if (Test-Path $MariaAdmin) {
            & $MariaAdmin -h 127.0.0.1 -P 3306 -u root shutdown 2>$null
            Start-Sleep -Seconds 2
        }
        Stop-Process -Id $pids.mariadb -Force -ErrorAction SilentlyContinue
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Fallback port cleanup for vite/php if started outside pid file
foreach ($port in @(5173, 8000)) {
    $conns = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "Local demo services stopped."
