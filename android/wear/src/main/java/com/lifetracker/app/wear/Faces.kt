package com.lifetracker.app.wear

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.ParcelFileDescriptor
import android.util.Log
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import androidx.wear.watchfacepush.WatchFacePushManager
import androidx.wear.watchfacepush.WatchFacePushManagerFactory
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.wear.Store.problem
import com.lifetracker.app.wear.Store.shownOnce
import com.lifetracker.app.wear.Store.tries
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File

/** Puts the right face on the watch (Watch Face Push). There is one place for it, so a new face takes the place of the old one. */
object Faces {
    const val SHOW = "com.google.wear.permission.SET_PUSHED_WATCH_FACE_AS_ACTIVE"
    private const val FIRST = "vice"
    private const val TAG = "LifeTracker"
    private val lock = Mutex()

    data class Now(val supported: Boolean, val name: String?, val active: Boolean)

    fun mayShow(c: Context) = c.checkSelfPermission(SHOW) == PackageManager.PERMISSION_GRANTED

    /** Safe to call at any time: changes the face only when it should be another one, and tells the phone. */
    suspend fun apply(c: Context, looked: Boolean = false): Now = lock.withLock {
        val now = try {
            if (!WatchFacePushManagerFactory.isSupported()) Now(false, null, false)
            // The watch can get stuck in the middle of it. Then it is tried again a little later (alarm).
            else withTimeout(25_000) { put(c, WatchFacePushManagerFactory.createWatchFacePushManager(c)) }.also { c.problem = null; c.tries = 0 }
        } catch (e: TimeoutCancellationException) {
            failed(c, e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            failed(c, e)
        }
        alarm(c)
        tellPhone(c, now, looked)
        now
    }

    private fun failed(c: Context, e: Exception): Now {
        Log.w(TAG, "The face did not go on", e)
        c.problem = e.javaClass.simpleName
        c.tries += 1
        return Now(true, Store.on(c)?.first, false)
    }

    private class Ready(val name: String, val hash: String, val token: String, val open: () -> ParcelFileDescriptor)

    private suspend fun put(c: Context, m: WatchFacePushManager): Now {
        val time = System.currentTimeMillis()
        val part = Store.part(c)
        val want = part?.let { WatchModel.faceAt(it, time) } ?: FIRST
        val slot = patiently { m.listWatchFaces() }.installedWatchFaceDetails.firstOrNull()
        val here = slot?.packageName?.substringAfterLast(".watchfacepush.")
        // What the watch installed by itself is the first face from this app.
        val hereHash = Store.on(c)?.takeIf { it.first == here }?.second ?: first(c)?.takeIf { it.name == here }?.hash
        val next = ready(c, want) ?: if (slot == null) first(c) else null
        val active = slot != null && m.isWatchFaceActive(slot.packageName)
        var name = here
        var id = slot?.slotId
        if (next != null && (next.name != here || next.hash != hereHash)) {
            // An active face stays active when another one takes its place.
            val put = next.open().use { apk -> if (slot == null) m.addWatchFace(apk, next.token) else m.updateWatchFace(slot.slotId, apk, next.token) }
            Store.saveOn(c, next.name, next.hash)
            name = next.name
            id = put.slotId
            refresh(c)
        }
        if (part != null) Store.dropFacesExcept(c, WatchModel.ready(part, time))
        var shown = active
        // Android lets an app do this once. After that he picks it on the watch.
        if (!active && id != null && mayShow(c) && !c.shownOnce) {
            c.shownOnce = true
            try {
                m.setWatchFaceAsActive(id)
                shown = true
            } catch (e: WatchFacePushManager.SetWatchFaceAsActiveException) {
                // The face is on the watch all the same; he picks it by hand.
                Log.i(TAG, "The watch does not let the app show it: ${e.message}")
            }
        }
        return Now(true, name, shown)
    }

    /** Just after the watch or the app has started, the watch's own part for faces may not answer yet. */
    private suspend fun <T> patiently(ask: suspend () -> T): T {
        for (wait in longArrayOf(500, 1_500, 4_000)) {
            try {
                return ask()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.i(TAG, "The watch does not answer yet: ${e.message}")
                delay(wait)
            }
        }
        return ask()
    }

    private fun ready(c: Context, name: String): Ready? =
        Store.kept(c).firstOrNull { it.name == name }?.let { k -> Ready(k.name, k.hash, k.token) { ParcelFileDescriptor.open(k.file, ParcelFileDescriptor.MODE_READ_ONLY) } }
            ?: first(c)?.takeIf { it.name == name }

    /** The face that came with this app. */
    private fun first(c: Context): Ready? {
        val token = c.getString(R.string.default_wf_token)
        if (token.isEmpty()) return null
        return Ready(FIRST, c.getString(R.string.default_wf_hash), token) {
            val copy = File(c.cacheDir, "first.apk")
            c.assets.open("default_watchface.apk").use { from -> copy.outputStream().use { from.copyTo(it) } }
            ParcelFileDescriptor.open(copy, ParcelFileDescriptor.MODE_READ_ONLY)
        }
    }

    /** Wake up when the other face is needed (a day out or a film for two starts or ends); after a change that failed in 2 minutes, then 4, 8, up to about 4 hours. */
    private fun alarm(c: Context) {
        val intent = PendingIntent.getBroadcast(c, 1, Intent(c, ChangeReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val alarms = c.getSystemService(AlarmManager::class.java)
        val now = System.currentTimeMillis()
        val again = if (c.problem != null) now + (60_000L shl c.tries.coerceIn(1, 8)) else null
        val at = listOfNotNull(Store.part(c)?.let { WatchModel.nextChange(it, now) }, again).minOrNull()
        if (at == null) alarms.cancel(intent) else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + 1_000, intent)
    }

    /** The picture and the plans on the face: ask the watch to read them again. */
    fun refresh(c: Context) {
        for (source in listOf(PictureSource::class.java, NextPlanSource::class.java, DotsSource::class.java)) ComplicationDataSourceUpdateRequester.create(c, ComponentName(c, source)).requestUpdateAll()
    }

    /** looked: the phone asked, so it hears it also when nothing is different. */
    private suspend fun tellPhone(c: Context, now: Now, looked: Boolean) {
        val version = c.packageManager.getPackageInfo(c.packageName, 0).longVersionCode.toInt()
        val hash = Store.on(c)?.takeIf { it.first == now.name }?.second ?: first(c)?.takeIf { it.name == now.name }?.hash
        val state = WatchModel.State(now.name, hash, now.active, Store.kept(c).associate { it.name to it.hash }, version, if (now.supported) c.problem else "unsupported", quiet = Buzzer.whyNot(c), at = if (looked) System.currentTimeMillis() else 0)
        try {
            val item = PutDataMapRequest.create(WatchModel.STATE).apply { dataMap.putString("json", WatchModel.stateJson(state)) }.asPutDataRequest().setUrgent()
            withTimeoutOrNull(10_000) { Wearable.getDataClient(c).putDataItem(item).await() }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.w(TAG, "The phone was not told", e)
        }
    }
}
