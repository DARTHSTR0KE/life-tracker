# Android signing key: one-time setup (Windows laptop)

The Android build in GitHub Actions (`.github/workflows/android.yml`) signs every APK with
**the same key**. That is what lets a new APK install over the old one and keep your data. You
make the key once, on the laptop, and give it to GitHub as four repository secrets.

Do this in **Windows PowerShell** (Start menu → type "PowerShell" → open it). Nothing needs to
be installed beforehand.

## 1. Install Java (it includes `keytool`)

```powershell
winget install --id EclipseAdoptium.Temurin.21.JDK -e --accept-source-agreements --accept-package-agreements
```

Then **close PowerShell and open a new one** so it sees the new program. Check it:

```powershell
keytool -help
```

If that says "keytool is not recognized", point straight at it instead:

```powershell
$keytool = (Get-ChildItem "$env:ProgramFiles\Eclipse Adoptium\jdk-21*\bin\keytool.exe" | Select-Object -First 1).FullName
Set-Alias keytool $keytool
keytool -help
```

## 2. Make the key

Pick one strong password (a password manager can generate it). Use the **same password for
both prompts**: this file type keeps one password for the file and the key.

```powershell
cd $HOME
keytool -genkeypair -v `
  -keystore "$HOME\life-tracker-release.jks" `
  -storetype PKCS12 `
  -alias lifetracker `
  -keyalg RSA -keysize 4096 `
  -validity 36500 `
  -dname "CN=Life Tracker, O=Personal, C=IN"
```

It asks for the password twice. Afterwards the file is at `C:\Users\<you>\life-tracker-release.jks`.

## 3. Copy the file to the clipboard as text

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\life-tracker-release.jks")) | Set-Clipboard
```

The clipboard now holds one long line of text. Paste it straight into GitHub (next step).
Don't paste it into a chat or a note.

## 4. Add the four secrets on GitHub

GitHub → the `life-tracker` repository → **Settings → Secrets and variables → Actions → New
repository secret**. Add each one:

| Name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | paste the clipboard from step 3 |
| `ANDROID_KEYSTORE_PASSWORD` | the password from step 2 |
| `ANDROID_KEY_ALIAS` | `lifetracker` |
| `ANDROID_KEY_PASSWORD` | the same password again |

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` should already be there from the Windows
build. If not, add them too so the phone app can sign in.

Then clear the clipboard:

```powershell
Set-Clipboard -Value $null
```

Re-run the "Android app" workflow on the pull request (Actions tab → the failed run → **Re-run
all jobs**). The APK appears under Releases as `android-preview`.

## 5. Where to keep the key and password

- **Keep the `.jks` file and the password together in your password manager** (Bitwarden,
  1Password, Google Password Manager notes, etc.): save the password in an entry called
  "Life Tracker Android key" and attach `life-tracker-release.jks` to that entry.
- **Plus one offline copy**: the `.jks` file on a USB stick or external drive kept at home (the
  password stays only in the password manager).
- Then you can delete `C:\Users\<you>\life-tracker-release.jks` from the laptop. GitHub keeps
  its own copy in the secrets; you only need yours if you ever rebuild the secrets.
- **Never** put the file or the password in the repository, a chat, email, or a shared cloud
  folder. (`android/.gitignore` already ignores `*.jks` and `*.keystore` as a safety net.)

If the key is ever lost, nothing breaks for good: make a new one, replace the four secrets, then
uninstall the app on the phone once and install the new APK. Data you had synced comes back after
you sign in; anything that only lived on the phone is gone.
