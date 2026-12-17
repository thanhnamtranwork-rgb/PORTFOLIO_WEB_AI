[CmdletBinding()]
param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$MavenArguments
)

$ErrorActionPreference = 'Stop'
$wrapperDirectory = $PSScriptRoot
$backendDirectory = Split-Path -Parent (Split-Path -Parent $wrapperDirectory)
$propertiesPath = Join-Path $wrapperDirectory 'maven-wrapper.properties'
$properties = @{}

foreach ($line in Get-Content -LiteralPath $propertiesPath) {
    if ($line -match '^\s*([^#=\s]+)\s*=\s*(.*?)\s*$') {
        $properties[$Matches[1]] = $Matches[2]
    }
}

if (!$properties.ContainsKey('distributionUrl') -or !$properties.ContainsKey('distributionSha512Sum')) {
    throw "Maven Wrapper requires distributionUrl and distributionSha512Sum in $propertiesPath."
}

$distribution = [uri]$properties['distributionUrl']
if ($distribution.Scheme -ne 'https') {
    throw 'Maven Wrapper accepts HTTPS distribution URLs only.'
}

$archiveName = [System.IO.Path]::GetFileName($distribution.AbsolutePath)
$mavenFolderName = $archiveName -replace '-bin\.zip$', ''
$mavenHome = Join-Path (Join-Path $env:USERPROFILE '.m2\wrapper\dists') $mavenFolderName
$mavenCommand = Join-Path $mavenHome 'bin\mvn.cmd'

if (!(Test-Path -LiteralPath $mavenCommand -PathType Leaf)) {
    $cacheDirectory = Split-Path -Parent $mavenHome
    New-Item -ItemType Directory -Path $cacheDirectory -Force | Out-Null

    if (Test-Path -LiteralPath $mavenHome) {
        throw "Incomplete Maven Wrapper cache at $mavenHome. Remove that Maven-specific folder and retry."
    }

    $runId = [guid]::NewGuid().ToString('N')
    $archivePath = Join-Path $cacheDirectory "$mavenFolderName-$runId.zip"
    $extractDirectory = Join-Path $cacheDirectory "$mavenFolderName-$runId"
    try {
        Write-Output "Downloading Apache Maven $($mavenFolderName -replace '^apache-maven-', '') (first run only)..."
        Invoke-WebRequest -Uri $distribution.AbsoluteUri -OutFile $archivePath -TimeoutSec 180
        $sha512 = [System.Security.Cryptography.SHA512]::Create()
        $archiveStream = [System.IO.File]::OpenRead($archivePath)
        try {
            $actualHash = [System.BitConverter]::ToString($sha512.ComputeHash($archiveStream)).Replace('-', '').ToLowerInvariant()
        }
        finally {
            $archiveStream.Dispose()
            $sha512.Dispose()
        }
        $expectedHash = $properties['distributionSha512Sum'].ToLowerInvariant()
        if ($actualHash -ne $expectedHash) {
            throw 'The downloaded Maven archive failed its SHA-512 check; it will not be extracted.'
        }

        New-Item -ItemType Directory -Path $extractDirectory -Force | Out-Null
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [System.IO.Compression.ZipFile]::ExtractToDirectory($archivePath, $extractDirectory)
        $extractedHome = Join-Path $extractDirectory $mavenFolderName
        if (!(Test-Path -LiteralPath (Join-Path $extractedHome 'bin\mvn.cmd') -PathType Leaf)) {
            throw 'The verified Maven archive did not contain the expected Windows launcher.'
        }
        Move-Item -LiteralPath $extractedHome -Destination $mavenHome
    }
    finally {
        if (Test-Path -LiteralPath $archivePath) { Remove-Item -LiteralPath $archivePath -Force }
        if (Test-Path -LiteralPath $extractDirectory) {
            $resolvedCache = [System.IO.Path]::GetFullPath($cacheDirectory).TrimEnd('\') + '\'
            $resolvedExtract = [System.IO.Path]::GetFullPath($extractDirectory)
            if (!$resolvedExtract.StartsWith($resolvedCache, [System.StringComparison]::OrdinalIgnoreCase)) {
                throw 'Refusing to clean a Maven Wrapper temporary directory outside the user cache.'
            }
            Remove-Item -LiteralPath $resolvedExtract -Recurse -Force
        }
    }
}

Push-Location $backendDirectory
try {
    & $mavenCommand @MavenArguments
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
