# Runs "Install on watch" on a clean Windows with a pretend watch (fake-adb.cmd): every story he can meet.
#   installer.ps1 <the unpacked zip>
param($zip)
$ErrorActionPreference = 'Stop'
$env:LT_ADB_LOG = Join-Path $env:TEMP 'adb-log.txt'
$bad = 0
function Story($name, $fake, $answers, $want, $code, $did = '') {
  $env:LT_FAKE = $fake
  $env:LT_ADB = Join-Path $PSScriptRoot 'fake-adb.cmd'
  Set-Content $env:LT_ADB_LOG ''
  $said = ($answers -join "`r`n") + "`r`n" | powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $zip 'files\install.ps1') 2>&1 | Out-String
  $exit = $LASTEXITCODE
  $log = Get-Content -Raw $env:LT_ADB_LOG
  $flat = $said -replace '\s+', ' '
  if ($flat -like "*$want*" -and $exit -eq $code -and $log -like "*$did*") { Write-Host "ok   $name" }
  else { $script:bad++; Write-Host "FAIL $name (exit $exit)`n$said`n--- adb:`n$log" }
}
Story 'all well, the port found by itself' 'found' @('', '192.168.1.20', '37123', '123456', '') 'Done. You can turn Wireless debugging off now.' 0 'install -r'
Story 'address and port in one, the other port typed' '' @('', '192.168.1.20:37123', '123 456', '40001', '') 'Done. You can turn Wireless debugging off now.' 0 'pair 192.168.1.20:37123 123456'
Story 'a typing mistake is asked again' 'found' @('', 'watch', '192.168.1.20', '37123', '12', '123456', '') 'It is four numbers with dots' 0
Story 'a wrong code, then the new one' 'found' @('', '192.168.1.20', '37123', '111111', '192.168.1.20', '37124', '123456', '') 'The code was not right.' 0
Story 'the wrong code three times' 'found' (@('') + @('192.168.1.20', '37123', '111111') * 3) 'did not find each other' 1
Story 'a wrong second port' '' @('', '192.168.1.20', '37123', '123456', '1111', '40001', '') 'That port did not answer.' 0
Story 'the face does not show: the faces go on directly' 'found' @('', '192.168.1.20', '37123', '123456', 'n') 'look for "Round trip"' 0 'face-vice.apk'
Story 'an older watch' 'old' @('', '192.168.1.20', '37123', '123456', '40001') 'Your watch has an older system' 1
Story 'a full watch' 'full' @('', '192.168.1.20', '37123', '123456', '40001') 'The watch is full.' 1
Story 'a phone by mistake' 'phone' @('', '192.168.1.20', '37123', '123456', '40001') 'This is not a watch.' 1

# The real tool from Google, on a Windows that has never had it.
$env:LT_ADB = ''
Remove-Item -Recurse -Force (Join-Path $env:LOCALAPPDATA 'LifeTrackerWatch') -ErrorAction SilentlyContinue
$said = (@('', '127.0.0.1', '37123', '123456') + @('127.0.0.1', '37123', '123456') * 2) -join "`r`n" | powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $zip 'files\install.ps1') 2>&1 | Out-String
if ((Test-Path (Join-Path $env:LOCALAPPDATA 'LifeTrackerWatch\platform-tools\adb.exe')) -and $said -match 'did not find each\s+other') { Write-Host 'ok   Google''s tool downloads and runs' } else { $bad++; Write-Host "FAIL Google's tool`n$said" }

# Opened from inside the zip: the other files are not there.
$alone = New-Item -ItemType Directory -Force (Join-Path $env:TEMP 'alone')
Copy-Item (Join-Path $zip 'Install on watch.cmd') $alone
$said = '' | cmd /c "`"$alone\Install on watch.cmd`"" 2>&1 | Out-String
if ($said -match 'unpack the zip first') { Write-Host 'ok   opened inside the zip' } else { $bad++; Write-Host "FAIL inside the zip`n$said" }
if ($bad) { throw "$bad stories went wrong" }
# The last story ends with an error on purpose; the test itself went well.
exit 0
