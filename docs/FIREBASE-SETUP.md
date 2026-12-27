# Firebase: what Rohit sets up once

About ten minutes, on the laptop. Free: no card is asked for. Use your personal Google account, not the one from work (a company account may block step 3). The app works without all this; with it, your watch and your phone's widgets hear what you do on the laptop straight away.

1. Open **console.firebase.google.com** and press **Create a project**. Name: `Life Tracker`. Google Analytics: off. Create.
2. On the project's first page press the **Android** sign. Package name: `com.lifetracker.app`. Register app. Press **Download google-services.json**. Then Next, Next, Continue to console. *This file is not secret.* Give it to the Claude Code session, or to the chat that wrote this plan.
3. Press the **wheel** next to Project overview, then **Project settings**, then **Service accounts**. Press **Generate new private key**, then Generate key. A second file downloads. ***This one is secret. Don't send it to anyone and don't put it in any chat.***
4. Open **supabase.com/dashboard**, your project, **Edge Functions**, **Secrets**. Add one:
   - Name: `FCM_SERVICE_ACCOUNT`
   - Value: open the second file with Notepad, press Ctrl A, Ctrl C, and paste all of it here.
   Save. Then delete the second file from your Downloads and empty the bin.
5. On the phone: **Settings, Apps, Life Tracker, Battery, Unrestricted**. Without this, Samsung puts the app to sleep after a few days.

To check: in the app, Settings, Watch, **Buzz my watch now**. The last line should have a tick.

To undo all of it: delete the project in Firebase, and the secret in Supabase. The app goes on as before.
