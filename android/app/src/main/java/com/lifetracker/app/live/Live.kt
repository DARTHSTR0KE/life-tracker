package com.lifetracker.app.live

import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import android.util.Base64
import android.util.Log
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.lifetracker.app.Evening
import com.lifetracker.app.Notes
import com.lifetracker.app.watch.WatchLink
import com.lifetracker.app.widgets.WidgetStore
import com.lifetracker.app.widgets.Widgets
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runInterruptible
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.UUID

/**
 * The phone hears the laptop while its app is closed (docs/FEATURE-ROUND-3.md § 12). A message from Firebase
 * says only "look"; then, and every 15 minutes anyway, the phone asks his account with its own key what
 * widgets, reminders and watch need, and sends what he answered here. No web view is started. Without
 * Firebase, internet or sign-in nothing here complains.
 */
object Live {
    private const val PREFS = "lt-live"
    /** His own changes that wait to go up keep older things out this long. */
    private const val UNSENT = 10 * 60_000L
    private val lock = Mutex()
    /** The app is on the screen: it has its own way to his account, and knows better. */
    @Volatile
    var open = false

    private fun prefs(c: Context): SharedPreferences = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun ready(c: Context) = prefs(c).getString("id", null) != null

    data class Me(val id: String, val hash: String, val token: String?)
    /** From the app, once he is signed in: this phone's name and key are made here, and the key stays here. */
    suspend fun setUp(c: Context, url: String, appKey: String): Me {
        val p = prefs(c)
        val id = p.getString("id", null) ?: UUID.randomUUID().toString()
        val key = p.getString("key", null) ?: Base64.encodeToString(ByteArray(32).also { SecureRandom().nextBytes(it) }, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        p.edit().putString("id", id).putString("key", key).putString("url", url).putString("app", appKey).apply()
        val token = token()
        if (token != null) p.edit().putString("token", token).putBoolean("tokenSent", true).apply()
        return Me(id, MessageDigest.getInstance("SHA-256").digest(key.toByteArray()).joinToString("") { "%02x".format(it) }, token ?: p.getString("token", null))
    }
    /** This phone's address at Firebase; null: not in this build, or no Google services. */
    private suspend fun token(): String? = try {
        val m = FirebaseMessaging.getInstance()
        m.isAutoInitEnabled = true
        withTimeoutOrNull(15_000) { m.token.await() }
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        null
    }
    suspend fun forget(c: Context) {
        prefs(c).edit().clear().commit()
        try {
            FirebaseMessaging.getInstance().let { it.isAutoInitEnabled = false; withTimeoutOrNull(10_000) { it.deleteToken().await() } }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) { /* it was never there */ }
    }
    fun newToken(c: Context, token: String) {
        if (!ready(c)) return
        prefs(c).edit().putString("token", token).putBoolean("tokenSent", false).apply()
        soon(c)
    }
    fun heard(c: Context) {
        prefs(c).edit().putLong("heardAt", System.currentTimeMillis()).apply()
        soon(c)
    }
    fun heardAt(c: Context): Long = prefs(c).getLong("heardAt", 0)
    fun hasToken(c: Context): Boolean = prefs(c).getString("token", null) != null

    /** The app has written its own snapshot: what was made before it is old. */
    fun own(c: Context) {
        if (ready(c)) prefs(c).edit().putLong("ownAt", System.currentTimeMillis() + prefs(c).getLong("ahead", 0)).apply()
    }
    fun unsent(c: Context, some: Boolean) = prefs(c).edit().putLong("unsentAt", if (some) System.currentTimeMillis() else 0).apply()
    /** Answers the watch may let go of, also when another app has done them. */
    fun got(c: Context): List<String> = (prefs(c).getString("got", "") ?: "").split('\n').filter { it.isNotEmpty() }
    private fun keepGot(c: Context, more: List<String>) {
        if (more.isNotEmpty()) prefs(c).edit().putString("got", (got(c) + more).distinct().takeLast(120).joinToString("\n")).apply()
    }

    /** As soon as there is internet, also with the app closed. */
    fun soon(c: Context) {
        if (!ready(c) || open) return
        val job = OneTimeWorkRequestBuilder<LiveWorker>().setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
        // Before Android 12 an urgent job needs a notification of its own.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) job.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
        try {
            WorkManager.getInstance(c).enqueueUniqueWork("lt-live", ExistingWorkPolicy.APPEND_OR_REPLACE, job.build())
        } catch (e: Exception) {
            Log.w("LifeTracker", "The phone looks later", e)
        }
    }

    /** Sends what he answered, and takes what is new. True: something new is here. Never throws for a bad line. */
    suspend fun sync(c: Context): Boolean = lock.withLock {
        val p = prefs(c)
        if (open) return@withLock false
        val call = LiveCall(p.getString("url", null) ?: return@withLock false, p.getString("app", "") ?: "", p.getString("id", null) ?: return@withLock false, p.getString("key", "") ?: "")
        val out = WidgetStore.toSend(c)
        if (out.isNotEmpty()) {
            val said = runInterruptible(Dispatchers.IO) { call.post("answer", LiveModel.answers(out)) }
            if (said.status == 200) WidgetStore.posted(c, out.map { it.optString("id") }.toSet())
        }
        val here = WidgetStore.snapshotJson(c)
        val token = p.getString("token", null)?.takeIf { !p.getBoolean("tokenSent", false) }
        val ask = JSONObject()
            .put("have", maxOf(p.getLong("made", 0), p.getLong("ownAt", 0)))
            .put("mine", LiveModel.onlyMine(here))
            .put("ids", JSONArray(LiveModel.postedIds(WidgetStore.pending(c))))
        if (token != null) ask.put("token", token)
        val said = runInterruptible(Dispatchers.IO) { call.post("live", ask) }
        if (said.status != 200) return@withLock false
        val edit = p.edit()
        if (token != null) edit.putBoolean("tokenSent", true)
        said.body.optLong("now").takeIf { it > 0 }?.let { edit.putLong("ahead", it - System.currentTimeMillis()) }
        edit.apply()
        val applied = said.body.optJSONArray("applied")?.let { a -> (0 until a.length()).map { a.optString(it) }.toSet() } ?: emptySet()
        if (applied.isNotEmpty()) {
            keepGot(c, LiveModel.watchNames(WidgetStore.pending(c), applied))
            WidgetStore.clear(c, applied)
        }
        val theirs = said.body.optString("json").takeIf { it.isNotEmpty() } ?: return@withLock false
        // He opened the app meanwhile, or it still has something to tell: then its own word counts.
        if (open || System.currentTimeMillis() - p.getLong("unsentAt", 0) < UNSENT) return@withLock false
        keepGot(c, LiveModel.got(here))
        if (!WidgetStore.takeLive(c, theirs)) return@withLock false
        p.edit().putLong("made", said.body.optLong("made")).apply()
        true
    }

    /** The same as after a snapshot of the app: widgets, reminders, the clock's card, the watch. */
    suspend fun show(c: Context) {
        WidgetStore.checkCalendar(c, System.currentTimeMillis())
        Evening.check(c)
        val notes = Notes.check(c)
        Widgets.updateAll(c)
        // First to the watch: the phone may be waiting for what it says.
        WatchLink.sync(c)
        notes.join()
    }
}

class LiveWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        if (Live.sync(applicationContext)) Live.show(applicationContext)
        return Result.success()
    }
}

/** From Firebase, when something changed on the laptop. The message says nothing else. */
class LiveService : FirebaseMessagingService() {
    override fun onMessageReceived(message: RemoteMessage) = Live.heard(applicationContext)
    override fun onNewToken(token: String) = Live.newToken(applicationContext, token)
}
