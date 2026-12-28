# Runs on the Windows build machine (.github/workflows/windows.yml), before the installer is published:
#   1. installs by clicking through every page, like a person; 2. uninstalls; 3. installs again, silently.
# After each install the shortcuts must use our icon file, and after the last one the running
# window must carry Ro's face as its small (title bar) and big (taskbar) icon. A picture of the
# taskbar goes to the build's artifacts. Written for Windows PowerShell 5.1 (shell: powershell).
param([string]$Setup = 'life-tracker-setup.exe')
$ErrorActionPreference = 'Stop'
$Setup = (Resolve-Path $Setup).Path
$ico = (Resolve-Path 'src-tauri/icons/icon.ico').Path
$dir = "$env:LOCALAPPDATA\Life Tracker"
$desktop = "$([Environment]::GetFolderPath('Desktop'))\Life Tracker.lnk"
$start = "$([Environment]::GetFolderPath('Programs'))\Life Tracker.lnk"
$bar = "$env:APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar"

Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text;
public static class Win {
  public delegate bool Each(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumWindows(Each cb, IntPtr p);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr h, int id);
  [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr LoadImage(IntPtr i, string n, uint t, int x, int y, uint f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern uint PrivateExtractIcons(string f, int i, int x, int y, IntPtr[] h, uint[] id, uint n, uint fl);
  [DllImport("user32.dll")] public static extern bool DrawIconEx(IntPtr dc, int x, int y, IntPtr i, int w, int h, uint s, IntPtr b, uint f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  public struct RECT { public int L, T, R, B; }
  public static IntPtr Find(uint pid, string title) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, p) => { uint o; GetWindowThreadProcessId(h, out o); if (o != pid) return true;
      var s = new StringBuilder(200); GetWindowText(h, s, 200);
      if (string.IsNullOrEmpty(title) ? IsWindowVisible(h) && s.Length > 0 : s.ToString() == title) { found = h; return false; } return true; }, IntPtr.Zero);
    return found;
  }
  // The icon on grey, as pixels.
  public static Bitmap Draw(IntPtr icon, int size) {
    var b = new Bitmap(size, size);
    using (var g = Graphics.FromImage(b)) { g.Clear(Color.FromArgb(120, 120, 120)); IntPtr dc = g.GetHdc(); DrawIconEx(dc, 0, 0, icon, size, size, 0, IntPtr.Zero, 3); g.ReleaseHdc(dc); }
    return b;
  }
  public static IntPtr FromIco(string file, int size) { return LoadImage(IntPtr.Zero, file, 1, size, size, 0x10); }
  public static IntPtr Extract(string file, int size) { var h = new IntPtr[1]; PrivateExtractIcons(file, 0, size, size, h, new uint[1], 1, 0); return h[0]; }
  // 0 = the same picture, 255 = black against white.
  public static double Difference(Bitmap a, Bitmap b) {
    double d = 0; for (int y = 0; y < a.Height; y++) for (int x = 0; x < a.Width; x++) { Color p = a.GetPixel(x, y), q = b.GetPixel(x, y); d += Math.Abs(p.R - q.R) + Math.Abs(p.G - q.G) + Math.Abs(p.B - q.B); }
    return d / (3.0 * a.Width * a.Height);
  }
}
'@

function Same([IntPtr]$icon, [int]$size, [string]$what) {
  if ($icon -eq [IntPtr]::Zero) { throw "$what`: no icon at all" }
  $blank = [Win]::Draw([IntPtr]::Zero, $size)
  $face = [Win]::Draw([Win]::FromIco($ico, $size), $size)
  $got = [Win]::Draw($icon, $size)
  if ([Win]::Difference($face, $blank) -lt 10) { throw 'The check itself is broken: the face from icon.ico looks empty' }
  $d = [Win]::Difference($got, $face)
  if ($d -gt 6) { $got.Save("$PWD\wrong-icon.png"); throw "$what is not Ro's face (difference $([math]::Round($d, 1)))" }
  "ok  $what is Ro's face at $size px (difference $([math]::Round($d, 1)))"
}

function Shortcut([string]$lnk) { (New-Object -ComObject WScript.Shell).CreateShortcut($lnk) }

function Check-Installed([string]$when, [string[]]$pinned = @()) {
  "--- $when"
  $file = @(Get-ChildItem "$dir\ro-face-*.ico")
  if ($file.Count -ne 1) { throw "Expected one ro-face-*.ico in $dir, found $($file.Count)" }
  if ((Get-FileHash $file[0]).Hash -ne (Get-FileHash $ico).Hash) { throw 'The installed icon file is not icons/icon.ico' }
  "ok  $($file[0].Name) is icons/icon.ico"
  foreach ($lnk in @($desktop, $start) + $pinned) {
    if (-not (Test-Path $lnk)) { throw "No shortcut at $lnk" }
    $s = Shortcut $lnk
    if ($s.IconLocation -ne "$($file[0].FullName),0") { throw "$lnk uses $($s.IconLocation)" }
    if ($s.TargetPath -ne "$dir\life-tracker.exe") { throw "$lnk opens $($s.TargetPath)" }
    "ok  $lnk uses $($file[0].Name)"
  }
  foreach ($size in 16, 32, 48, 256) { Same ([Win]::Extract($file[0].FullName, $size)) $size 'The shortcut icon file' }
  foreach ($size in 16, 32, 48, 256) { Same ([Win]::Extract("$dir\life-tracker.exe", $size)) $size 'The exe' }
}

function Stop-App { Get-Process life-tracker -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2 }

# 1. Click through the pages: button 1 is Next, Install and Finish. The desktop shortcut comes from the last page.
$p = Start-Process $Setup -PassThru
for ($i = 0; $i -lt 90 -and -not $p.HasExited; $i++) {
  Start-Sleep 1
  $w = [Win]::Find([uint32]$p.Id, $null)
  if ($w -eq [IntPtr]::Zero) { continue }
  $next = [Win]::GetDlgItem($w, 1)
  if ($next -ne [IntPtr]::Zero -and [Win]::IsWindowEnabled($next)) { [void][Win]::PostMessage($w, 0x0111, [IntPtr]1, $next) }
}
if (-not $p.HasExited) { throw 'The installer did not finish by clicking through its pages' }
Start-Sleep 3
Check-Installed 'installed by clicking through the pages'
Stop-App

# 2. Uninstall. NSIS copies its uninstaller away and returns early, so wait for the exe to go.
Start-Process "$dir\uninstall.exe" '/S' -Wait
for ($i = 0; $i -lt 30 -and (Test-Path "$dir\life-tracker.exe"); $i++) { Start-Sleep 1 }
Start-Sleep 2
foreach ($gone in "$dir\life-tracker.exe", $desktop, $start) { if (Test-Path $gone) { throw "$gone is still there after uninstalling" } }
'ok  uninstalled, shortcuts gone'

# 3. Install again, with two shortcuts pinned to the taskbar: ours under another name, with an old icon, and another program's.
New-Item -ItemType Directory -Force $bar | Out-Null
$mine = "$bar\My tracker.lnk"; $other = "$bar\Notepad.lnk"
$s = Shortcut $mine; $s.TargetPath = "$dir\life-tracker.exe"; $s.IconLocation = "$dir\ro-face-00000000.ico,0"; $s.Save()
$s = Shortcut $other; $s.TargetPath = "$env:WINDIR\notepad.exe"; $s.IconLocation = "$env:WINDIR\notepad.exe,0"; $s.Save()
Start-Process $Setup '/S' -Wait
Check-Installed 'installed again after uninstalling' @($mine)
if ((Shortcut $other).IconLocation -ne "$env:WINDIR\notepad.exe,0") { throw "The installer changed another program's shortcut: $((Shortcut $other).IconLocation)" }
"ok  the pinned shortcut of another program is as it was"
Remove-Item $mine, $other

$app = Start-Process "$dir\life-tracker.exe" -PassThru
$w = [IntPtr]::Zero
for ($i = 0; $i -lt 40 -and $w -eq [IntPtr]::Zero; $i++) { Start-Sleep 1; $w = [Win]::Find([uint32]$app.Id, 'Life Tracker') }
if ($w -eq [IntPtr]::Zero) { throw 'The app window did not open' }
Start-Sleep 8
"--- the running app"
Same ([Win]::SendMessage($w, 0x7F, [IntPtr]0, [IntPtr]0)) 16 'The small window icon'
Same ([Win]::SendMessage($w, 0x7F, [IntPtr]1, [IntPtr]0)) 32 'The big window icon (taskbar)'

# A picture of the taskbar and the desktop, for a person to look at. Never fails the build.
try {
  Add-Type -AssemblyName System.Windows.Forms
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $shot = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($shot).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $shot.Save("$PWD\windows-desktop.png")
  $tray = [Win]::FindWindow('Shell_TrayWnd', $null)
  $r = New-Object Win+RECT
  if ($tray -ne [IntPtr]::Zero -and [Win]::GetWindowRect($tray, [ref]$r)) {
    "taskbar at $($r.L),$($r.T) to $($r.R),$($r.B) on a $($b.Width)x$($b.Height) screen"
    $part = $shot.Clone([System.Drawing.Rectangle]::FromLTRB([math]::Max(0, $r.L), [math]::Max(0, $r.T), [math]::Min($b.Width, $r.R), [math]::Min($b.Height, $r.B)), $shot.PixelFormat)
    $part.Save("$PWD\windows-taskbar.png")
    $m = New-Object IO.MemoryStream; $part.Save($m, [System.Drawing.Imaging.ImageFormat]::Png)
    "taskbar-png $([Convert]::ToBase64String($m.ToArray()))"
  } else { 'no taskbar on this machine' }
} catch { "no picture: $_" }
Stop-App
'All icon checks passed.'
