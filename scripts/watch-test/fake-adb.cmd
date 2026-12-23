@echo off
rem A pretend watch for the test of the installer (.github/workflows/watch.yml). LT_FAKE picks the story.
echo %*>> "%LT_ADB_LOG%"
if "%1"=="pair" (
  if "%3"=="123456" (echo Successfully paired to %2 [guid=adb-TEST]) else (echo Failed: Wrong password or connection was dropped.)
  exit /b 0
)
if "%1"=="mdns" (
  if "%LT_FAKE%"=="found" echo adb-TEST	_adb-tls-connect._tcp	192.168.1.20:40001
  exit /b 0
)
if "%1"=="connect" (
  if "%2"=="192.168.1.20:40001" (echo connected to %2) else (echo failed to connect to %2)
  exit /b 0
)
if "%5"=="ro.build.version.sdk" (
  if "%LT_FAKE%"=="old" (echo 34) else (echo 36)
  exit /b 0
)
if "%5"=="ro.build.characteristics" (
  if "%LT_FAKE%"=="phone" (echo default) else (echo nosdcard,watch)
  exit /b 0
)
if "%3"=="install" (
  if "%LT_FAKE%"=="full" (echo Failure [INSTALL_FAILED_INSUFFICIENT_STORAGE] 1>&2) else (echo Success)
)
exit /b 0
