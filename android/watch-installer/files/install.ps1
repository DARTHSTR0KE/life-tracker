# Puts Life Tracker on the watch over Wi-Fi. Started by "Install on watch.cmd".
# Only plain letters in this file: Windows PowerShell 5 reads it without knowing its encoding.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $here 'life-tracker-watch.apk'
$package = 'com.lifetracker.app'

function Say($text) { Write-Host $text }
function Head($text) { Write-Host ''; Write-Host $text -ForegroundColor Cyan }
function Stop-Here($text) {
  Write-Host ''
  Write-Host $text -ForegroundColor Yellow
  Write-Host 'Nothing is broken. You can start "Install on watch" again at any time.'
  exit 1
}
# Runs adb and gives back everything it said. adb talks on the error channel too, which is no error here.
function Adb {
  $ErrorActionPreference = 'Continue'
  $said = (& $script:adb @args 2>&1 | ForEach-Object { "$_" }) -join "`n"
  return $said
}

function Get-Adb {
  if ($env:LT_ADB) { return $env:LT_ADB }
  $home1 = Join-Path $env:LOCALAPPDATA 'LifeTrackerWatch'
  $own = Join-Path $home1 'platform-tools\adb.exe'
  if (Test-Path $own) { return $own }
  Head 'Getting the tool from Google that talks to the watch (about 8 MB, only the first time)...'
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    New-Item -ItemType Directory -Force $home1 | Out-Null
    $zip = Join-Path $home1 'platform-tools.zip'
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -UseBasicParsing 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile $zip
    Expand-Archive -Force $zip $home1
    Remove-Item $zip
  } catch {
    Stop-Here "The download did not work. Check that this laptop is on the internet, then start again.`n($($_.Exception.Message))"
  }
  if (-not (Test-Path $own)) { Stop-Here 'The download was not complete. Start again.' }
  return $own
}

# Asks until the answer looks right. Returns the match.
function Ask($question, $pattern, $again) {
  for ($i = 0; $i -lt 5; $i++) {
    $answer = "$(Read-Host $question)".Trim()
    if ($answer -match $pattern) { return $Matches }
    Say $again
  }
  Stop-Here 'That did not look like what the watch shows. Look at the watch once more, then start again.'
}
$addressLooks = '^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{2,5}))?$'
function Ask-Address {
  $m = Ask 'Address (the numbers with dots, for example 192.168.1.20)' $addressLooks 'It is four numbers with dots between them, like 192.168.1.20.'
  $port = $m[2]
  if (-not $port) { $port = (Ask 'Port (the number after the colon, for example 37123)' '^:?(\d{2,5})$' 'It is only a number, the one after the colon.')[1] }
  return @{ ip = $m[1]; port = $port }
}

if (-not (Test-Path $app)) { Stop-Here 'A file is missing. Right-click life-tracker-watch.zip, choose "Extract All", and start from the new folder.' }

Write-Host 'Life Tracker on your watch' -ForegroundColor Magenta
Say 'This takes about five minutes, once. Keep the watch on its charger or on your wrist, with its screen on.'
$adb = Get-Adb
Adb start-server | Out-Null

Head 'Step 1 of 3. Get the watch ready'
Say 'The watch and this laptop must be on the same Wi-Fi.'
Say 'On the watch:'
Say '  1. Settings, About watch, Software information. Tap "Software version" 5 times.'
Say '  2. Back in Settings, at the very bottom: Developer options.'
Say '  3. Turn on "ADB debugging", then open "Wireless debugging" and turn it on. Allow it if the watch asks.'
Say '  4. Tap "Pair new device". The watch shows a code, and under it an address.'
Read-Host 'Press Enter when you see the code' | Out-Null

Head 'Step 2 of 3. Connect'
Say 'Type what the watch shows on the "Pair new device" screen. Leave that screen open.'
$paired = $false
for ($try = 1; $try -le 3 -and -not $paired; $try++) {
  $pair = Ask-Address
  $code = (Ask 'Code (6 numbers)' '^(\d{3})\s?(\d{3})$' 'The code has 6 numbers.')
  Say 'Pairing...'
  $said = Adb pair "$($pair.ip):$($pair.port)" "$($code[1])$($code[2])"
  if ($said -match 'Successfully paired') { $paired = $true; break }
  if ($said -match 'Wrong password|pairing code|incorrect') { Say 'The code was not right. Tap "Pair new device" on the watch again for a new one, and type all three again.' }
  elseif ($said -match 'refused|protocol fault|Unable to start') { Say 'The watch closed that screen. Tap "Pair new device" again. The port and the code are new each time.' }
  else { Say 'The watch did not answer. Check that both are on the same Wi-Fi (not a guest Wi-Fi) and that the watch screen is on, then type the three again.' }
}
if (-not $paired) { Stop-Here "The laptop and the watch did not find each other. Restart the watch, turn Wireless debugging off and on, and start again.`n($said)" }
Say 'Paired.'

# After pairing, the watch has another port. Often the laptop finds it by itself.
$watch = $null
for ($i = 0; $i -lt 5 -and -not $watch; $i++) {
  $found = [regex]::Match((Adb mdns services), "_adb-tls-connect\S*\s+($([regex]::Escape($pair.ip)):\d+)")
  if ($found.Success -and (Adb connect $found.Groups[1].Value) -match 'connected to') { $watch = $found.Groups[1].Value } else { Start-Sleep -Seconds 1 }
}
for ($try = 1; $try -le 3 -and -not $watch; $try++) {
  Say ''
  Say 'One more number. Go back one screen on the watch, to "Wireless debugging". It shows the address again, with another port.'
  $port = (Ask 'Port on that screen (the number after the colon)' '^(?:\d{1,3}(?:\.\d{1,3}){3})?:?(\d{2,5})$' 'It is only a number, the one after the colon.')[1]
  $said = Adb connect "$($pair.ip):$port"
  if ($said -match 'connected to') { $watch = "$($pair.ip):$port" } else { Say 'That port did not answer. Look again: it is on the "Wireless debugging" screen itself, not on the one with the code.' }
}
if (-not $watch) { Stop-Here "The watch is paired but does not answer. Turn Wireless debugging off and on, and start again.`n($said)" }

$sdk = 0
[void][int]::TryParse((Adb -s $watch shell getprop ro.build.version.sdk).Trim(), [ref]$sdk)
$kind = Adb -s $watch shell getprop ro.build.characteristics
if ($sdk -eq 0) { Stop-Here 'The watch did not answer. If it asks "Allow debugging?", tap Always allow, and start again.' }
if ($kind -notmatch 'watch') { Stop-Here 'This is not a watch. Use the address that the watch shows, not the one of the phone.' }

function Add-Faces {
  foreach ($face in Get-ChildItem $here -Filter 'face-*.apk') {
    $said = Adb -s $watch install -r $face.FullName
    if ($said -notmatch 'Success') { Say "One face did not go on: $said"; return $false }
  }
  return $true
}

Head 'Step 3 of 3. Install'
if ($sdk -lt 36) {
  Say 'Your watch has an older system. The app that changes the face by itself needs Wear OS 6 (Settings, Software update).'
  Say 'Until then you get the three everyday faces, one for each theme. They show the time, steps and the day, but not your plans.'
  if (-not (Add-Faces)) { Stop-Here 'The faces did not go on. Check for a software update on the watch, then start again.' }
} else {
  Say 'Sending the app. This can take two minutes...'
  $said = Adb -s $watch install -r $app
  if ($said -match 'UPDATE_INCOMPATIBLE|signatures do not match') { Stop-Here 'The watch has a Life Tracker app from somewhere else. On the watch, hold its icon, tap Uninstall, and start again.' }
  if ($said -match 'INSUFFICIENT_STORAGE') { Stop-Here 'The watch is full. Remove an app or some music from it, and start again.' }
  if ($said -match 'VERSION_DOWNGRADE') { Stop-Here 'The watch already has a newer Life Tracker. There is nothing to do.' }
  if ($said -notmatch 'Success') { Stop-Here "The app did not go on. Keep the watch screen on and close to the Wi-Fi, and start again.`n($said)" }
  Adb -s $watch shell am start -n "$package/.wear.MainActivity" | Out-Null
  Say 'It is on. Life Tracker is now open on the watch: tap "Show it", then "Allow".'
  Say 'If you do not see it: hold your watch face, swipe to "Round trip" and tap it.'
  $seen = Read-Host 'Do you see the new watch face? Press Enter for yes, or type N for no'
  if ("$seen".Trim() -match '^(n|no)$') {
    Say 'Then the faces go on directly...'
    if (Add-Faces) { Say 'Now hold your watch face, swipe to the end, tap Add, and look for "Round trip". It does not change by itself, and may not show your plans.' }
  }
}
Adb disconnect $watch | Out-Null
Adb kill-server | Out-Null
Head 'Done. You can turn Wireless debugging off now.'
if ($sdk -ge 36) { Say 'Open Life Tracker on your phone once. Your plans and the face of your theme come to the watch from there.' }
exit 0
