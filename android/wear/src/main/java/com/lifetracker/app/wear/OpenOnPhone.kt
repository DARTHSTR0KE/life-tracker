package com.lifetracker.app.wear

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import android.widget.Toast
import androidx.concurrent.futures.await
import androidx.wear.remote.interactions.RemoteActivityHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout

/**
 * A tap on the next plan: the phone app opens at it, and the watch says so in a few words.
 * Not a screen: Wear OS does not let a watch face open one of an app that is not in front.
 */
class OpenOnPhone : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext
        val route = intent.getStringExtra(ROUTE) ?: "today"
        val open = Intent(Intent.ACTION_VIEW).addCategory(Intent.CATEGORY_BROWSABLE).setData(Uri.parse("lifetracker://$route"))
        Log.i("LifeTracker", "OpenOnPhone: $route")
        val pending = goAsync()
        CoroutineScope(Dispatchers.Main).launch {
            val said = try {
                // Android gives a receiver ten seconds.
                withTimeout(7_000) { RemoteActivityHelper(app).startRemoteActivity(open).await() }
                R.string.on_phone
            } catch (e: Throwable) {
                // Without a phone Wear OS answers with a bare Throwable, which is not an Exception.
                R.string.no_phone
            }
            Toast.makeText(app, said, Toast.LENGTH_SHORT).show()
            pending.finish()
        }
    }

    companion object {
        const val ROUTE = "route"
    }
}
