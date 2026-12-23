package com.lifetracker.app.watch

import com.google.android.gms.wearable.CapabilityInfo
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.WearableListenerService
import kotlinx.coroutines.runBlocking

/** The watch says which face it shows and which it has, or its app was just installed: send what is missing. */
class WatchListener : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        if (events.any { it.dataItem.uri.path == WatchModel.STATE }) sync()
    }

    override fun onCapabilityChanged(info: CapabilityInfo) {
        if (info.name == WatchModel.WATCH_APP && info.nodes.isNotEmpty()) sync()
    }

    private fun sync() {
        runBlocking { WatchLink.sync(applicationContext) }
    }
}
