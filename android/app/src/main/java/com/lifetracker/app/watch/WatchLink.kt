package com.lifetracker.app.watch

import android.content.Context
import android.util.Log
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableStatusCodes
import com.lifetracker.app.Notes
import com.lifetracker.app.live.Live
import com.lifetracker.app.live.LiveModel
import com.lifetracker.app.widgets.WidgetStore
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runInterruptible
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import org.json.JSONObject
import java.io.DataOutputStream

/**
 * The phone's side of the watch (docs/FEATURE-WATCH-FACE.md): sends the plans whenever the snapshot
 * changes, and a face when the watch needs one it doesn't have. Everything here may fail (no watch,
 * no Google services, out of reach): then nothing happens, and it is tried again within 15 minutes.
 */
object WatchLink {
    private const val TAG = "LifeTracker"
    private const val PREFS = "lt-watch"
    private val lock = Mutex()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    /** For Settings, Watch. face: the one the watch shows. */
    data class Status(val watch: String?, val near: Boolean, val app: Boolean, val state: WatchModel.State?, val sentAt: Long, val faces: Boolean)

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun part(c: Context): String? = try {
        WidgetStore.snapshotJson(c)?.let { JSONObject(it).optJSONObject("watch")?.toString() }?.let { WatchModel.withWords(it, System.currentTimeMillis()) }?.let { LiveModel.withGot(it, Live.got(c)) }?.let { WatchModel.asksFor(it, prefs(c).getInt("knows", 0)) }?.let { WatchModel.withSaid(it, Notes.rungHere(c)) }
    } catch (e: Exception) {
        null
    }
    private fun files(c: Context): List<FaceFile> = try {
        WatchModel.parseFaces(c.assets.open("watch/faces.json").bufferedReader().use { it.readText() })
    } catch (e: Exception) {
        // This build has no faces in it. The plans still go.
        emptyList()
    }

    /** Does the watch ask by itself? Then the phone keeps those notes to itself. */
    fun asks(c: Context): Boolean = prefs(c).getInt("knows", 0) >= WatchModel.ASKS
    /** Does it ring for tasks with a time as well? */
    fun tasks(c: Context): Boolean = prefs(c).getInt("knows", 0) >= WatchModel.TASKS
    /** Does it say whether it buzzed? */
    fun reports(c: Context): Boolean = prefs(c).getInt("knows", 0) >= WatchModel.REPORTS
    /** The watch with our app, near enough to hear from right now. */
    suspend fun near(c: Context): Boolean = quietly(false) { withTimeout(2_000) { watchApp(c) != null } }
    /** Kept, so a note can look without waiting. */
    private fun know(c: Context, s: WatchModel.State?): WatchModel.State? = s?.also { prefs(c).edit().putInt("knows", it.knows).apply() }

    /** From anywhere, without waiting. */
    fun soon(c: Context) {
        val app = c.applicationContext
        scope.launch { sync(app) }
    }

    /** Sends what changed. again: also what the watch already has ("Send to my watch"). Returns false when the watch app can't be reached. */
    suspend fun sync(c: Context, again: Boolean = false): Boolean = lock.withLock {
        quietly(false) {
            withTimeout(90_000) {
                val json = part(c) ?: return@withTimeout false
                val item = PutDataMapRequest.create(WatchModel.PLANS).apply {
                    dataMap.putString("json", json)
                    // The same plans again are not a change, unless he asks.
                    if (again) dataMap.putLong("again", System.currentTimeMillis())
                }.asPutDataRequest().setUrgent()
                Wearable.getDataClient(c).putDataItem(item).await()
                val watch = watchApp(c) ?: return@withTimeout false
                prefs(c).edit().putLong("sentAt", System.currentTimeMillis()).apply()
                val plans = WatchModel.parse(json) ?: return@withTimeout false
                val state = if (again) null else state(c)
                for (face in WatchModel.missing(plans, System.currentTimeMillis(), files(c), state)) send(c, watch, face)
                true
            }
        }
    }

    // ── "Buzz my watch now" ───────────────────────────────────────────────────────────────────

    @Volatile
    private var testing: Pair<String, CompletableDeferred<WatchModel.Report>>? = null
    /** From the watch: how the test went. */
    fun tested(r: WatchModel.Report) { testing?.takeIf { it.first == r.key }?.second?.complete(r) }
    /** A test among the questions, on exactly the way of a real one. Null: no word from the watch in time. */
    suspend fun test(c: Context): WatchModel.Report? {
        val now = System.currentTimeMillis()
        val key = WatchModel.testKey(now)
        val answer = CompletableDeferred<WatchModel.Report>()
        testing = key to answer
        return quietly(null) {
            withTimeout(WatchModel.WAIT) {
                lock.withLock {
                    val json = WatchModel.withTest(part(c) ?: return@withTimeout null, key, now)
                    Wearable.getDataClient(c).putDataItem(PutDataMapRequest.create(WatchModel.PLANS).apply { dataMap.putString("json", json) }.asPutDataRequest().setUrgent()).await()
                }
                answer.await()
            }
        }
    }

    /** What the watch says about itself right now; what it said last when it doesn't answer. */
    suspend fun look(c: Context): Status = quietly(status(c)) {
        val asked = System.currentTimeMillis()
        Wearable.getDataClient(c).putDataItem(PutDataMapRequest.create(WatchModel.LOOK).apply { dataMap.putLong("at", asked) }.asPutDataRequest().setUrgent()).await()
        var s = status(c)
        for (n in 0 until 8) {
            // Its clock may be a little behind.
            if (!s.near || (s.state?.at ?: 0) > asked - 5_000) break
            delay(750)
            s = status(c)
        }
        s
    }

    /** The watch that has our app and can be reached now. */
    private suspend fun watchApp(c: Context): String? =
        Wearable.getCapabilityClient(c).getCapability(WatchModel.WATCH_APP, CapabilityClient.FILTER_REACHABLE).await().nodes.let { nodes -> (nodes.firstOrNull { it.isNearby } ?: nodes.firstOrNull())?.id }

    private suspend fun state(c: Context): WatchModel.State? {
        val items = Wearable.getDataClient(c).dataItems.await()
        return try {
            know(c, items.filter { it.uri.path == WatchModel.STATE }.firstNotNullOfOrNull { WatchModel.parseState(DataMapItem.fromDataItem(it).dataMap.getString("json")) })
        } finally {
            items.release()
        }
    }

    /** "/face/<name>/<hash>": the token, the size, the APK. */
    private suspend fun send(c: Context, node: String, face: FaceFile) {
        val apk = c.assets.open("watch/${face.file}").use { it.readBytes() }
        val channels = Wearable.getChannelClient(c)
        val channel = channels.openChannel(node, "${WatchModel.FACE}/${face.name}/${face.hash}").await()
        try {
            val stream = channels.getOutputStream(channel).await()
            runInterruptible(Dispatchers.IO) {
                DataOutputStream(stream).use {
                    it.writeUTF(face.token)
                    it.writeInt(apk.size)
                    it.write(apk)
                }
            }
        } catch (e: Exception) {
            quietly(Unit) { channels.close(channel).await() }
            throw e
        }
        // Not closed here: that would cut off what is still on its way. The watch closes it when it has everything.
    }

    suspend fun status(c: Context): Status {
        val none = Status(null, false, false, null, prefs(c).getLong("sentAt", 0), files(c).isNotEmpty())
        return quietly(none) {
            withTimeout(15_000) {
                val near = Wearable.getNodeClient(c).connectedNodes.await()
                val withApp = Wearable.getCapabilityClient(c).getCapability(WatchModel.WATCH_APP, CapabilityClient.FILTER_ALL).await().nodes
                val watch = withApp.firstOrNull { a -> near.any { it.id == a.id } } ?: near.firstOrNull() ?: withApp.firstOrNull()
                none.copy(watch = watch?.displayName, near = near.any { it.id == watch?.id }, app = withApp.any { it.id == watch?.id }, state = state(c))
            }
        }
    }

    /** A watch problem never reaches the rest of the app. */
    private suspend fun <T> quietly(otherwise: T, f: suspend () -> T): T = try {
        f()
    } catch (e: kotlinx.coroutines.TimeoutCancellationException) {
        otherwise
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        // No Wear OS on this phone is not worth a word in the log.
        if ((e as? ApiException)?.statusCode != WearableStatusCodes.API_NOT_CONNECTED) Log.w(TAG, "The watch could not be reached", e)
        otherwise
    }
}
