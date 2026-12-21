# Android signing key

Every APK the "Android app" workflow (`.github/workflows/android.yml`) builds is signed with
**the same key**. That is what lets a new APK install over the old one and keep your data.

## Where it lives

- **The key:** `android/keystore/release.jks`, committed to this repository on purpose. The
  repository is private.
- **The password and alias:** written in `.github/workflows/android.yml`, in the "Build and sign
  the APK" step. The alias is `lifetracker`, and the key password is the same as the file's
  password.
- No GitHub secrets are needed for signing. The only secrets the Android build uses are
  `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, for sync.
- SHA-256 fingerprint of the certificate, to check it hasn't changed:
  `21:18:B2:D5:2F:9D:C4:9F:07:01:41:D0:69:4E:82:D5:F4:FD:BA:23:7E:32:78:C9:03:29:F7:BA:9F:4C:B6:3C`

## Never delete or change it

**Do not delete, regenerate, replace or re-password `android/keystore/release.jks`**, and don't
change the password or alias in `android.yml`. If the key changes, the next APK won't install
over the app on the phone. You would have to uninstall it first, and anything that was only on
the phone (not synced) would be lost.

`android/.gitignore` ignores other `*.jks` / `*.keystore` files but makes an exception for this
one, so it stays in the repository. Treat any pull request that touches it as a mistake.

## Good to know

- Anyone who can read this repository can sign an APK that installs over yours. That's fine while
  the repository stays private and only you use it. If you ever make it public, first move the
  key and its password into repository secrets.
- An extra copy is cheap insurance. On the laptop: download `android/keystore/release.jks` from
  GitHub and keep it in your password manager with the password from `android.yml`.
