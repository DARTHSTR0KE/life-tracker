# Android signing key

Every APK the "Android app" workflow (`.github/workflows/android.yml`) builds is signed with
**the same key**. That is what lets a new APK install over the old one and keep your data.

## Where it lives

- **The key:** `android/keystore/release.jks`, committed to this repository on purpose. **The
  repository is public**, so anyone can read it. See "What that means" below.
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
one (and the watch faces' key), so it stays in the repository. Treat any pull request that touches it as a mistake.

## The watch faces have their own key

- `android/keystore/watchface.jks`, alias `watchface`, made once in December 2026. Its password is in `android.yml` ("Make the watch
  faces") and `watch.yml` (`WATCHFACE_KEY_PASSWORD`).
- Google asks for this: the faces (`com.lifetracker.app.watchfacepush.…`) must not be signed with the app's key. The **watch
  app** is signed with `release.jks`, like the phone app; otherwise the two can't talk.
- SHA-256: `3F:A3:BE:87:54:FF:D4:6C:FD:E9:C2:01:56:8C:F2:49:9A:04:87:7A:09:65:EB:DE:56:6A:B3:69:A9:F7:26:30`
- Don't replace this one either. If it ever changed, the watch would need its Life Tracker app removed and put on again; nothing on
  the phone would be lost.

## Good to know

- **What that means:** the key and its password can be read by anyone, so anyone could make an APK
  that Android takes for an update of this app. It can only get onto the phone when somebody
  installs it there. So install Life Tracker only from this repository's own releases page, never
  from a link somebody sends. The key opens nothing else: not the account, not the data in Supabase,
  not GitHub.
- Moving the key into repository secrets now would not undo it: it stays in the history of the
  repository, and a new key would mean uninstalling the app once. Rohit decides about that
  (December 2026: the repository is public and stays public); nobody changes the key without him.
- An extra copy is cheap insurance. On the laptop: download `android/keystore/release.jks` from
  GitHub and keep it in your password manager with the password from `android.yml`.
