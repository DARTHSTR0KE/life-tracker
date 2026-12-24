package com.lifetracker.app.wear

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

/** A date day or film starts or ends, the watch restarts, this app is new, or the clock was changed. */
class ChangeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext
        val pending = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try {
                Asks.check(app)
                Faces.refresh(app)
                withTimeoutOrNull(50_000) { Faces.apply(app) }
            } finally {
                pending.finish()
            }
        }
    }
}
