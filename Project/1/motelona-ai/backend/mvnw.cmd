@echo off
setlocal
set "WRAPPER_SCRIPT=%~dp0.mvn\wrapper\maven-wrapper.ps1"
if not exist "%WRAPPER_SCRIPT%" (
  echo Maven Wrapper script is missing: %WRAPPER_SCRIPT% 1>&2
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%WRAPPER_SCRIPT%" %*
exit /b %ERRORLEVEL%
