param([switch]$Wait)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$RuntimeBase = Join-Path $env:LOCALAPPDATA "lcmtr-runtime"
$MariaDir = Join-Path $RuntimeBase "mariadb"
$MariaData = Join-Path $RuntimeBase "mariadb-data"
$LogsDir = Join-Path $RuntimeBase "logs"
$PidFile = Join-Path $RuntimeBase "demo_pids.json"

New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null

# Locate PHP 8.2+
$PhpCmd = Get-Command php -ErrorAction SilentlyContinue
$PhpExe = if ($PhpCmd) { $PhpCmd.Source } else {
    Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\PHP.PHP.8.*" -Recurse -Filter "php.exe" -ErrorAction SilentlyContinue |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $PhpExe -or -not (Test-Path $PhpExe)) {
    throw "PHP 8.2+ not found. Please install PHP.PHP.8.2 first."
}

$MariadbdExe = Join-Path $MariaDir "bin\mariadbd.exe"
if (-not (Test-Path $MariadbdExe)) {
    throw "Portable MariaDB not found at $MariadbdExe."
}
if (-not (Test-Path $MariaData)) {
    throw "MariaDB data directory not initialized at $MariaData."
}

function Test-PortOpen($Port) {
    $conn = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
    return $null -ne $conn
}

$pids = @{}

# 1. Start MariaDB on 127.0.0.1:3306
if (-not (Test-PortOpen 3306)) {
    $mariaProc = Start-Process -FilePath $MariadbdExe `
        -ArgumentList "--datadir=$MariaData", "--port=3306", "--bind-address=127.0.0.1", "--console" `
        -RedirectStandardOutput (Join-Path $LogsDir "mariadb_out.log") `
        -RedirectStandardError (Join-Path $LogsDir "mariadb_err.log") `
        -WindowStyle Hidden -PassThru
    $pids.mariadb = $mariaProc.Id
    Start-Sleep -Seconds 3
}

# 2. Start PHP Backend on localhost:8000 (DocumentRoot = backend/public)
if (-not (Test-PortOpen 8000)) {
    $phpProc = Start-Process -FilePath $PhpExe `
        -ArgumentList "-S", "localhost:8000", "-t", (Join-Path $RepoRoot "backend\public") `
        -WorkingDirectory (Join-Path $RepoRoot "backend\public") `
        -RedirectStandardOutput (Join-Path $LogsDir "php_out.log") `
        -RedirectStandardError (Join-Path $LogsDir "php_err.log") `
        -WindowStyle Hidden -PassThru
    $pids.php = $phpProc.Id
    Start-Sleep -Seconds 2
}

# 3. Start Vite React Frontend on localhost:5173
if (-not (Test-PortOpen 5173)) {
    $viteProc = Start-Process -FilePath "node" `
        -ArgumentList "node_modules/vite/bin/vite.js", "--port", "5173" `
        -WorkingDirectory (Join-Path $RepoRoot "frontend") `
        -RedirectStandardOutput (Join-Path $LogsDir "vite_out.log") `
        -RedirectStandardError (Join-Path $LogsDir "vite_err.log") `
        -WindowStyle Hidden -PassThru
    $pids.vite = $viteProc.Id
    Start-Sleep -Seconds 3
}

$pids | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

Write-Host "LeetCode Monitor Local Demo Running:"
Write-Host "  Frontend: http://localhost:5173/"
Write-Host "  Backend:  http://localhost:8000/api.php"
Write-Host "  MariaDB:  127.0.0.1:3306"

if ($Wait) {
    while ($true) {
        Start-Sleep -Seconds 5
    }
}
