[CmdletBinding()]
param(
    [int]$SitePort = 5500,
    [int]$BackendPort = 8080
)

$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$runtimeFile = Join-Path $env:LOCALAPPDATA "MoteLona\local-runtime-$SitePort-$BackendPort.json"
if (!(Test-Path -LiteralPath $runtimeFile)) {
    Write-Output 'No launcher-managed website or backend process is recorded.'
    return
}

$runtime = Get-Content -LiteralPath $runtimeFile -Raw | ConvertFrom-Json
if ([IO.Path]::GetFullPath([string]$runtime.workspace) -ine [IO.Path]::GetFullPath($workspace)) {
    throw 'The runtime record belongs to a different workspace; no process was stopped.'
}

$backendPid = $runtime.backendPid
$sitePid = $runtime.sitePid
$backendPath = Join-Path $workspace 'Project\1\motelona-ai\backend'
if ($backendPid) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $backendPid" -ErrorAction SilentlyContinue
    if (!$process) {
        $backendPid = $null
    } else {
        $commandLine = [string]$process.CommandLine
        $isExpectedBackend = $process.Name -ieq 'cmd.exe' -and
            $commandLine.IndexOf($backendPath, [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
            $commandLine.IndexOf('mvnw.cmd', [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
            $commandLine.IndexOf('spring-boot:run', [StringComparison]::OrdinalIgnoreCase) -ge 0
        if ($isExpectedBackend) {
            & taskkill.exe /PID ([int]$backendPid) /T /F *> $null
            if ($LASTEXITCODE -eq 0) { Write-Output 'Stopped the launcher-managed Java backend.'; $backendPid = $null }
            else { Write-Warning 'Windows could not stop the recorded backend process tree.' }
        } else {
            Write-Warning 'The recorded backend PID no longer matches this project launcher; it was left running.'
        }
    }
}

if ($sitePid) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $sitePid" -ErrorAction SilentlyContinue
    if (!$process) {
        $sitePid = $null
    } else {
        $commandLine = [string]$process.CommandLine
        $isExpectedSite = $process.Name -match '^python(?:\d+)?\.exe$' -and
            $commandLine.IndexOf("-m http.server $SitePort", [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
            $commandLine.IndexOf('--bind 127.0.0.1', [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
            $commandLine.IndexOf("--directory $workspace", [StringComparison]::OrdinalIgnoreCase) -ge 0
        if ($isExpectedSite) {
            Stop-Process -Id ([int]$sitePid) -Force
            Write-Output 'Stopped the launcher-managed website server.'
            $sitePid = $null
        } else {
            Write-Warning 'The recorded website PID no longer matches this project launcher; it was left running.'
        }
    }
}

$updated = [ordered]@{
    workspace = $workspace
    sitePort = $SitePort
    backendPort = $BackendPort
    sitePid = $sitePid
    backendPid = $backendPid
}
$updated | ConvertTo-Json | Set-Content -LiteralPath $runtimeFile -Encoding utf8
