package com.lifetracker.app.watch

import com.google.android.gms.wearable.CapabilityInfo
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import com.lifetracker.app.Notes
import kotlinx.coroutines.runBlocking

/** The watch says which face it shows and which it has, or its app was just installed: send what is missing. */
class WatchListener : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        for (e in events) if (e.type == DataEvent.TYPE_CHANGED && e.dataItem.uri.path?.startsWith("${WatchModel.ANSWER}/") == true) {
            WatchModel.parseAnswer(DataMapItem.fromDataItem(e.dataItem).dataMap.getString("json"))?.let { (target, ts) -> Notes.heard(applicationContext, target, ts) }
            Wearable.getDataClient(this).deleteDataItems(e.dataItem.uri)
        }
        if (events.any { it.dataItem.uri.path == WatchModel.STATE }) sync()
    }

    override fun onCapabilityChanged(info: CapabilityInfo) {
        if (info.name == WatchModel.WATCH_APP && info.nodes.isNotEmpty()) sync()
    }

    private fun sync() {
        runBlocking { WatchLink.sync(applicationContext) }
    }
}
