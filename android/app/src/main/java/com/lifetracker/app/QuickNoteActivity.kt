package com.lifetracker.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/**
 * "Quick note" (Phase 4b): a second launcher entry, the home-screen shortcut, the target of
 * Samsung's side-button "Double press → Open app" and lock-screen shortcuts, and the app's
 * digital-assistant entry (it handles android.intent.action.ASSIST, so Life Tracker can be
 * picked under Settings → Apps → Default apps → Digital assistant app, and holding the side
 * button opens it).
 *
 * It shows nothing itself: it opens the app at lifetracker://quick-note (the one-line note
 * screen) and finishes. The web side (NativeBridge) turns that link into the #/quick-note route.
 */
class QuickNoteActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val open = Intent(Intent.ACTION_VIEW, Uri.parse("lifetracker://quick-note"))
            .setClass(this, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        startActivity(open)
        finish()
        @Suppress("DEPRECATION")
        overridePendingTransition(0, 0)
    }
}
