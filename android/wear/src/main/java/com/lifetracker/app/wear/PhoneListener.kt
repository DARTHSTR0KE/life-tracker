package com.lifetracker.app.wear

import android.util.Log
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.ChannelClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import com.lifetracker.app.watch.WatchModel
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeoutOrNull
import java.io.DataInputStream
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Plans and faces from the phone. The calls come on a background thread, and the service lives until they return. */
class PhoneListener : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        // "How are you?": Settings on the phone wants to know now.
        if (events.any { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path == WatchModel.LOOK }) apply(looked = true)
        val json = events.filter { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path == WatchModel.PLANS }
            .mapNotNull { DataMapItem.fromDataItem(it.dataItem).dataMap.getString("json") }.lastOrNull() ?: return
        val news = Store.savePlans(this, json)
        Asks.check(this, news = true)
        if (news) Faces.refresh(this)
        apply()
    }

    /** "/face/<name>/<hash>": the token, then the APK. */
    override fun onChannelOpened(channel: ChannelClient.Channel) {
        val (name, hash) = channel.path.removePrefix("${WatchModel.FACE}/").split('/').takeIf { it.size == 2 } ?: return
        if (!channel.path.startsWith("${WatchModel.FACE}/") || !WatchModel.safeName(name)) return
        val channels = Wearable.getChannelClient(this)
        try {
            Tasks.await(channels.getInputStream(channel), 30, TimeUnit.SECONDS).use { stream ->
                val from = DataInputStream(stream)
                val token = from.readUTF()
                val size = from.readInt()
                Store.saveFace(this, name, hash, token) { file -> receive(from, size, file) }
            }
        } catch (e: Exception) {
            // The phone sends it again: it still sees that the face is missing.
            Log.w("LifeTracker", "The face did not arrive", e)
        } finally {
            channels.close(channel)
        }
        apply()
    }

    private fun receive(from: DataInputStream, size: Int, file: File) {
        if (size !in 1..MAX_BYTES) throw IOException("Not a face: $size")
        file.outputStream().use { to ->
            val buffer = ByteArray(16 * 1024)
            var left = size
            while (left > 0) {
                val n = from.read(buffer, 0, minOf(left, buffer.size))
                if (n < 0) throw IOException("Cut off")
                to.write(buffer, 0, n)
                left -= n
            }
        }
    }

    private fun apply(looked: Boolean = false) = runBlocking { withTimeoutOrNull(60_000) { Faces.apply(this@PhoneListener, looked) } }

    companion object {
        private const val MAX_BYTES = 24 * 1024 * 1024
    }
}
