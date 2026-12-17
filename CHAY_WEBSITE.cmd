@echo off
setlocal
cd /d "%~dp0"

echo Dang khoi dong website va backend. Lan dau co the mat vai phut.
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\start-motelona-local.ps1" -SkipSeed
if errorlevel 1 goto :failed

start "" "http://127.0.0.1:5500/"
exit /b 0

:failed
echo.
echo Khoi dong chua thanh cong. Hay gui lai noi dung loi hien o tren.
pause
exit /b 1
