package com.lifetracker.app.wear

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.text.format.DateFormat
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.wear.ongoing.OngoingActivity
import androidx.wear.ongoing.Status
import androidx.wear.tiles.TileService
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.lifetracker.app.watch.NowFrom
import com.lifetracker.app.watch.RemoteModel
import com.lifetracker.app.watch.WatchAsk
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchPart
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * The remote and the watch around it (docs/FEATURE-WATCH-INPUT.md § 11): there is one Flow, whether its screen
 * is open or not. After every change what is new is kept, sent on its way, and the next buzz is set.
 */
object Remote {
    private const val PREFS = "lt-remote"
    private const val ID = 8
    private const val RUNS = 9
    private const val RUN_CHANNEL = "runs"
    private const val MIN = 60_000L

    private var flow: Flow? = null
    /** Its screen is in front: then the screen says it and buzzes, and not a notification. */
    var open = false

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun id() = List(10) { "abcdefghijkmnpqrstuvwxyz23456789".random() }.joinToString("")
    fun clock(c: Context, ms: Long): String = Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern(if (DateFormat.is24HourFormat(c)) "HH:mm" else "h:mm"))

    /** Do something with it, and keep what came of it. Null before the phone has ever sent his plans. */
    @Synchronized
    fun <T> with(c: Context, f: (Flow) -> T): T? {
        val app = c.applicationContext
        val now = System.currentTimeMillis()
        val x = flow ?: Flow(Store.part(app) ?: return null, Mine.parse(prefs(app).getString("mine", null)), now, name = ::id, hm = { clock(app, it) }).also { flow = it }
        val was = x.mine
        val out = f(x)
        if (x.mine != was) {
            save(app, x)
            post(app, x)
            if (x.mine.clock != was.clock || x.mine.asleep != was.asleep || x.mine.ended != was.ended) shown(app, x)
        }
        return out
    }
    private fun save(c: Context, x: Flow) = prefs(c).edit().putString("mine", x.mine.json()).apply()
    /** The face, the tile and the small clock at the edge of the face. */
    private fun shown(c: Context, x: Flow) {
        Faces.refresh(c)
        TileService.getUpdater(c).requestUpdate(RemoteTile::class.java)
        ongoing(c, x)
    }

    /** An answer that isn't the remote's ("walk", "asked:…"), on the same way. */
    fun send(c: Context, target: String, now: Long) { with(c) { x -> x.mark { it.copy(out = it.out + Out(id(), target, now)) } } }

    /** Google's Data Layer keeps an item until the phone is near, also through a restart. Its name is the answer's, so once more is still once. */
    private fun post(c: Context, x: Flow) {
        for (o in x.mine.out) if (!o.put) {
            val item = PutDataMapRequest.create("${WatchModel.ANSWER}/${o.id}").apply { dataMap.putString("json", JSONObject().put("target", o.target).put("ts", o.ts).toString()) }
            Wearable.getDataClient(c).putDataItem(item.asPutDataRequest().setUrgent())
                .addOnSuccessListener { with(c) { f -> f.mark { m -> m.copy(out = m.out.map { if (it.id == o.id) it.copy(put = true) else it }) } } }
                .addOnFailureListener { Log.w("LifeTracker", "An answer waits", it) }
        }
    }

    /** New plans, an alarm, a restart: what is over is over, what is due buzzes, and the next alarm is set. */
    @Synchronized
    fun check(c: Context, news: Boolean = false) {
        val now = System.currentTimeMillis()
        with(c) { x ->
            if (news || !open) Store.part(c)?.let { x.heard(it, now) }
            if (x.forgotten(now)) Log.i("LifeTracker", "Stopped by itself")
            if (!open) x.open(now)
            post(c, x)
            val manager = c.getSystemService(NotificationManager::class.java)
            val knock = x.knock()
            if (knock == null || open) manager.cancel(ID)
            else if (knock.first !in x.mine.buzzed) {
                x.mark { it.copy(buzzed = it.buzzed + knock.first) }
                notify(c, manager, x, knock.second, now)
                if (x.ui.scr == Scr.BACK) x.mark { m -> m.copy(out = m.out + Out(id(), "asked:held:${x.ui.held!!.id}", now)) }
            }
            // Every time: the time on it goes on by itself, but a restart takes it away.
            ongoing(c, x)
            val next = x.ahead(now).firstOrNull()?.first
            val ring = PendingIntent.getBroadcast(c, ID, Intent(c, AskReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val alarms = c.getSystemService(AlarmManager::class.java)
            if (next == null) alarms.cancel(ring) else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring)
        }
    }

    // ── What the rest of the watch gets from it ───────────────────────────────────────────────

    fun mine(c: Context): Mine = Mine.parse(prefs(c).getString("mine", null))

    /** The phone's questions, without what the watch knows better by now; and its own at the end of a round the phone hasn't heard of. */
    fun asks(p: WatchPart, m: Mine, now: Long): List<WatchAsk> {
        val r = p.remote ?: return p.asks
        val runs = m.running(r)
        // "Buzz my watch now": he is asking himself.
        val test = p.asks.filter { it.kind == WatchModel.TEST }
        // While a film runs, and after Good night until he wakes, nothing buzzes.
        if (now < m.asleep || runs?.k == "film" && !runs.paused) return test
        val own = m.alone(r)?.takeIf { it.k == "work" }
        return test + p.asks.filter { a ->
            when (a.kind) {
                "ask" -> own == null && !(a.target.isNotEmpty() && (m.about(r, a.target) || runs?.k == "five" && runs.id == a.target))
                "task" -> a.target != runs?.id && !m.about(r, a.target)
                "leave" -> true
                // "Back into it?", the time to stop and the film have their screens in the remote.
                else -> false
            }
        } + listOfNotNull(own?.let { WatchAsk("round:${it.id}:${it.run}", "ask", it.end!!, it.end!! + 30 * MIN, "“${it.t}”", it.id, "", 0) })
    }

    /** The phone's pictures, with the one for what he does here and the phone doesn't know yet. */
    fun pictures(p: WatchPart, m: Mine, now: Long): List<NowFrom> {
        val r = p.remote ?: return p.now
        if (now < m.asleep) return RemoteModel.withPicture(p.now, r.pics["night"] ?: 0, now, m.asleep)
        val c = m.alone(r)?.takeIf { !it.paused } ?: return p.now
        val to = c.end ?: (c.from - c.before + (RemoteModel.forgotAfter(c.k, c.min) ?: (3 * 60 * MIN)))
        return RemoteModel.withPicture(p.now, r.pics[c.k] ?: 0, c.from, maxOf(to, now + MIN))
    }

    // ── Buzzing ───────────────────────────────────────────────────────────────────────────────

    private val PATTERNS = mapOf(Buzz.ASK to longArrayOf(0, 160, 110, 160), Buzz.END to longArrayOf(0, 520), Buzz.SOFT to longArrayOf(0, 70, 160, 70, 160, 70), Buzz.TICK to longArrayOf(0, 12))
    /** While its screen is open. */
    fun feel(c: Context, b: Buzz) {
        val v = c.getSystemService(Vibrator::class.java) ?: return
        val p = PATTERNS.getValue(b)
        v.vibrate(if (b == Buzz.SOFT && v.hasAmplitudeControl()) VibrationEffect.createWaveform(p, IntArray(p.size) { if (it % 2 == 0) 0 else 110 }, -1) else VibrationEffect.createWaveform(p, -1))
    }

    private fun screen(c: Context) = PendingIntent.getActivity(c, ID, Intent(c, RemoteActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    private fun notify(c: Context, manager: NotificationManager, x: Flow, b: Buzz, now: Long) {
        if (!Asks.mayBuzz(c)) return
        val note = Notification.Builder(c, Asks.channel(c, manager, b))
            .setSmallIcon(R.drawable.ic_road)
            .setLargeIcon(BitmapFactory.decodeResource(c.resources, Asks.mentor(x.part.theme)))
            .setContentTitle(x.sheet(now).lines.filterIsInstance<Big>().firstOrNull()?.text ?: c.getString(R.string.app_name))
            .setContentText(x.sheet(now).lines.filterIsInstance<Sub>().firstOrNull()?.text)
            .setCategory(Notification.CATEGORY_REMINDER)
            .setContentIntent(screen(c))
            .setAutoCancel(true)
            .setLocalOnly(true)
        if (manager.canUseFullScreenIntent()) note.setFullScreenIntent(screen(c), true)
        manager.notify(ID, note.build())
    }

    /** What runs stands as a small clock on the face, and a tap on it brings it back. */
    private fun ongoing(c: Context, x: Flow) {
        val manager = c.getSystemService(NotificationManager::class.java)
        val r = x.running
        if (r == null || !Asks.mayBuzz(c)) return manager.cancel(RUNS)
        Asks.quietChannel(c, manager, RUN_CHANNEL)
        val since = SystemClock.elapsedRealtime() - r.ran(System.currentTimeMillis())
        val note = NotificationCompat.Builder(c, RUN_CHANNEL)
            .setSmallIcon(ICON[r.k] ?: R.drawable.ic_day)
            .setContentTitle(r.t.ifEmpty { Flow.NAMES[r.k] ?: "" })
            .setOngoing(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_STOPWATCH).setLocalOnly(true)
        val part = if (r.end != null && r.k != "film") Status.TimerPart(since + r.min!! * MIN, r.paused.let { p -> if (p) SystemClock.elapsedRealtime() else -1L }) else Status.StopwatchPart(since, if (r.paused) SystemClock.elapsedRealtime() else -1L)
        OngoingActivity.Builder(c, RUNS, note)
            .setStaticIcon(ICON[r.k] ?: R.drawable.ic_day)
            .setTouchIntent(screen(c))
            .setStatus(Status.Builder().addTemplate("#time#").addPart("time", part).build())
            .build().apply(c)
        manager.notify(RUNS, note.build())
    }
    private val ICON = mapOf("work" to R.drawable.ic_day, "five" to R.drawable.ic_five, "game" to R.drawable.ic_game, "read" to R.drawable.ic_read, "film" to R.drawable.ic_film, "walk" to R.drawable.ic_walk)
}
