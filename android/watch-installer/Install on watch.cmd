@echo off
title Life Tracker on your watch
if not exist "%~dp0files\install.ps1" (
  echo.
  echo Please unpack the zip first: close this window, right-click life-tracker-watch.zip,
  echo choose "Extract All", and open "Install on watch" in the new folder.
  echo.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0files\install.ps1"
echo.
pause
