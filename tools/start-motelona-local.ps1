[CmdletBinding()]
param(
    [int]$SitePort = 5500,
    [int]$BackendPort = 8080,
    [ValidateRange(60, 900)]
    [int]$StartupTimeoutSeconds = 300,
    [switch]$SkipSeed
)

$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$backend = Join-Path $workspace 'Project\1\motelona-ai\backend'
$envFile = Join-Path $backend '.env'
$config = @{}
if (Test-Path -LiteralPath $envFile) {
    foreach ($line in Get-Content -LiteralPath $envFile) {
        if ($line -match '^\s*([^#=\s]+)\s*=\s*(.*)$') {
            $value = $Matches[2].Trim()
            if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            $config[$Matches[1]] = $value
        }
    }
}

$allowedKeys = @(
    'MONGODB_URI', 'GEMINI_API_KEY_1',
    'MOTELONA_SEED_ENABLED',
    'MOTELONA_CORS_ORIGINS', 'MOTELONA_SERVER_ADDRESS', 'MOTELONA_PORT'
)
foreach ($key in $allowedKeys) {
    if ($config.ContainsKey($key)) { [Environment]::SetEnvironmentVariable($key, $config[$key], 'Process') }
}
if ($SkipSeed) { $env:MOTELONA_SEED_ENABLED = 'false' }
if (!$config.ContainsKey('MONGODB_URI')) { $env:MONGODB_URI = 'mongodb://127.0.0.1:27017/motelona_portfolio' }
$env:MOTELONA_PROJECT_ROOT = $workspace
$env:MOTELONA_PORT = [string]$BackendPort

$backendUrl = "http://127.0.0.1:$BackendPort"
$backendStatusUrl = "$backendUrl/api/portfolio/status"
$backendListener = Get-NetTCPConnection -State Listen -LocalPort $BackendPort -ErrorAction SilentlyContinue | Select-Object -First 1
$backendHealthy = $false
if ($backendListener) {
    try {
        $status = Invoke-RestMethod -Uri $backendStatusUrl -TimeoutSec 3
        if ($status.provider -ne 'mongodb' -or !$status.connected) { throw 'Backend is listening but MongoDB status is not healthy.' }
        $backendHealthy = $true
    } catch { throw "Port $BackendPort is occupied by another or unhealthy service; backend was not started. $_" }
}

$uri = [uri]$env:MONGODB_URI
$isLocalMongo = $uri.Host -in @('127.0.0.1', 'localhost', '::1')
if ($isLocalMongo -and !$backendHealthy) {
    $mongoPort = if ($uri.Port -gt 0) { $uri.Port } else { 27017 }
    $mongoListening = Test-NetConnection $uri.Host -Port $mongoPort -InformationLevel Quiet -WarningAction SilentlyContinue
    if (!$mongoListening) {
        & (Join-Path $PSScriptRoot 'start-mongodb-local.ps1') -Port $mongoPort
    }
}

$logDirectory = Join-Path $env:LOCALAPPDATA 'MoteLona\log'
New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
$startedBackend = $null
$startedSite = $null
if (!$backendHealthy) {
    $commandShell = if ($env:ComSpec) { $env:ComSpec } else { 'cmd.exe' }
    $backendCommand = "cd /d $backend && $backend\mvnw.cmd spring-boot:run"
    $startedBackend = Start-Process -FilePath $commandShell -ArgumentList @('/d', '/c', $backendCommand) `
        -WorkingDirectory $backend -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $logDirectory 'backend.stdout.log') `
        -RedirectStandardError (Join-Path $logDirectory 'backend.stderr.log')
}

$siteUrl = "http://127.0.0.1:$SitePort"
$siteListener = Get-NetTCPConnection -State Listen -LocalPort $SitePort -ErrorAction SilentlyContinue | Select-Object -First 1
if ($siteListener) {
    try { Invoke-WebRequest -Uri "$siteUrl/index.html" -Method Head -TimeoutSec 3 | Out-Null }
    catch { throw "Port $SitePort is occupied by another or unhealthy site server. $_" }
} else {
    $python = Get-Command python -ErrorAction Stop
    $startedSite = Start-Process -FilePath $python.Source -ArgumentList @('-m', 'http.server', [string]$SitePort, '--bind', '127.0.0.1', '--directory', $workspace) `
        -WorkingDirectory $workspace -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $logDirectory 'site.stdout.log') `
        -RedirectStandardError (Join-Path $logDirectory 'site.stderr.log')
}

$healthy = $false
Write-Output "Waiting up to $StartupTimeoutSeconds seconds for the backend. The first run downloads Maven and Java dependencies."
$startupTimer = [System.Diagnostics.Stopwatch]::StartNew()
while ($startupTimer.Elapsed.TotalSeconds -lt $StartupTimeoutSeconds) {
    try {
        $remainingSeconds = $StartupTimeoutSeconds - $startupTimer.Elapsed.TotalSeconds
        $requestTimeout = [Math]::Max(1, [Math]::Min(35, [Math]::Ceiling($remainingSeconds)))
        $status = Invoke-RestMethod -Uri $backendStatusUrl -TimeoutSec $requestTimeout
        if ($status.provider -eq 'mongodb' -and $status.connected) { $healthy = $true; break }
    } catch { }
    $remainingMilliseconds = [int][Math]::Max(0, ($StartupTimeoutSeconds - $startupTimer.Elapsed.TotalSeconds) * 1000)
    if ($remainingMilliseconds -gt 0) { Start-Sleep -Milliseconds ([Math]::Min(500, $remainingMilliseconds)) }
}
$startupTimer.Stop()
if (!$healthy) {
    if ($startedBackend -and !$startedBackend.HasExited) {
        & taskkill.exe /PID $startedBackend.Id /T /F *> $null
    }
    if ($startedSite -and !$startedSite.HasExited) {
        Stop-Process -Id $startedSite.Id -Force -ErrorAction SilentlyContinue
    }
    throw "Backend did not become healthy within $StartupTimeoutSeconds seconds. Check MongoDB access and logs in $logDirectory."
}
try { Invoke-WebRequest -Uri "$siteUrl/index.html" -Method Head -TimeoutSec 5 | Out-Null }
catch { throw "Website server did not become available at $siteUrl. Check logs in $logDirectory." }

if ($startedBackend -or $startedSite) {
    $runtimeFile = Join-Path $env:LOCALAPPDATA "MoteLona\local-runtime-$SitePort-$BackendPort.json"
    $runtime = [ordered]@{
        workspace = $workspace
        sitePort = $SitePort
        backendPort = $BackendPort
        sitePid = if ($startedSite) { $startedSite.Id } else { $null }
        backendPid = if ($startedBackend) { $startedBackend.Id } else { $null }
    }
    $runtime | ConvertTo-Json | Set-Content -LiteralPath $runtimeFile -Encoding utf8
}

Write-Output "MongoDB backend is ready at $backendUrl."
if ($backendHealthy) {
    Write-Output 'Reused the already running healthy backend and its current MongoDB connection.'
}
Write-Output "Website is ready at $siteUrl."
Write-Output "Stop launcher-managed services with: .\tools\stop-motelona-local.ps1"
if ($isLocalMongo -and !$backendHealthy) {
    $mongoDisplayHost = if ($uri.Host.Contains(':')) { "[$($uri.Host)]" } else { $uri.Host }
    Write-Output "MongoDB Compass: $($uri.Scheme)://${mongoDisplayHost}:$mongoPort → $($uri.AbsolutePath.TrimStart('/'))."
} elseif (!$isLocalMongo) {
    Write-Output 'MongoDB Atlas is configured from backend/.env; use your Atlas URI in Compass if needed.'
}
Write-Output "Application logs: $logDirectory"
