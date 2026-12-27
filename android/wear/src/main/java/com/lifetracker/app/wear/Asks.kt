package com.lifetracker.app.wear

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.os.BatteryManager
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.lifetracker.app.watch.WatchAsk
import com.lifetracker.app.watch.WatchClock
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchPart
import org.json.JSONObject
import java.util.UUID
import kotlin.math.ceil

/**
 * "How's it going?", "Back into it?", "Leave now" and a task with a time on the wrist (docs/FEATURE-ROUND-3.md § 10): the
 * phone sends what is ahead, the watch buzzes at its minute by itself, and an answer goes back to the
 * phone, now or as soon as it is near again.
 */
object Asks {
    private const val PREFS = "lt-asks"
    private const val CHANNEL = "asks"
    private const val ID = 7
    private const val MIN = 60_000L
    const val AGAIN = 5
    const val HOUR = 60 * MIN

    /** What the screen shows. */
    sealed interface Screen {
        data class Ask(val ask: WatchAsk) : Screen
        data class Ring(val clock: WatchClock) : Screen
        data class Way(val ask: WatchAsk) : Screen
        data class Holding(val ask: WatchAsk) : Screen
    }

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun lines(c: Context, key: String) = (prefs(c).getString(key, "") ?: "").split('\n').filter { it.isNotEmpty() }
    private fun done(c: Context) = lines(c, "done").toSet()
    private fun again(c: Context) = lines(c, "again").mapNotNull { l -> l.substringBefore('\t').toLongOrNull()?.let { l.substringAfter('\t') to it } }.toMap()
    private fun buzzed(c: Context) = lines(c, "buzzed").toSet()
    private fun keep(c: Context, key: String, values: Collection<String>) = prefs(c).edit().putString(key, values.toList().takeLast(40).joinToString("\n")).apply()

    /** The clock he started here, until the phone sends its own. */
    private fun own(c: Context): WatchClock? = prefs(c).getString("clock", null)?.split('\n')?.takeIf { it.size == 4 }?.let { WatchClock(it[0], it[1], it[2].toLong(), it[3].toInt()) }

    fun screen(c: Context, now: Long = System.currentTimeMillis()): Screen? {
        val p = Store.part(c) ?: return null
        val done = done(c)
        WatchModel.askAt(p, now, done, again(c))?.let { return Screen.Ask(it) }
        lines(c, "way").firstOrNull()?.let { key -> p.asks.firstOrNull { it.key == key && now < it.start } }?.let { return Screen.Way(it) }
        listOfNotNull(own(c), p.clock).filter { now in it.from until it.end }.maxByOrNull { it.from }?.let { return Screen.Ring(it) }
        return WatchModel.holding(p, now, done)?.let { Screen.Holding(it) }
    }

    /** New plans, a buzz, a restart: buzz for what is due, and set the alarm for the next one. */
    @Synchronized
    fun check(c: Context, now: Long = System.currentTimeMillis()) {
        val p = Store.part(c) ?: return
        val done = done(c)
        val again = again(c)
        val due = WatchModel.askAt(p, now, done, again)
        val manager = c.getSystemService(NotificationManager::class.java)
        if (due == null) manager.cancel(ID)
        else {
            val once = "${due.key}@${again[due.key] ?: 0}"
            if (once !in buzzed(c)) {
                keep(c, "buzzed", buzzed(c) + once)
                buzz(c, manager, p, due, now)
                // On his wrist, and it may buzz: then the phone needn't.
                if (due.kind == "task" && heard(c)) send(c, WatchModel.RANG + due.key, now)
                // It counts as one of the day's questions on all devices.
                if (due.kind == "ask" || due.kind == "held") send(c, "asked:${due.key.substringBefore(':')}:${due.target}", now)
            }
        }
        val next = WatchModel.nextAsk(p, now, done, again)
        val ring = PendingIntent.getBroadcast(c, ID, Intent(c, AskReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val alarms = c.getSystemService(AlarmManager::class.java)
        if (next == null) alarms.cancel(ring) else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring)
    }

    /** Would he notice it here? Not on the charger, not while the watch is told to be quiet. */
    fun heard(c: Context): Boolean = mayBuzz(c) && c.getSystemService(NotificationManager::class.java).currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL && !c.getSystemService(BatteryManager::class.java).isCharging
    fun mayBuzz(c: Context): Boolean = c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** What the two round buttons do, and what they are called. */
    data class Button(val act: String, val label: Int, val icon: Int)
    fun buttons(a: WatchAsk): List<Button> = when (a.kind) {
        "held" -> listOf(Button("two", R.string.two, R.drawable.ic_play), Button("later", R.string.later, R.drawable.ic_later))
        "leave" -> listOf(Button("left", R.string.my_way, R.drawable.ic_tick), Button("again", R.string.again, R.drawable.ic_later))
        "task" -> listOf(Button("start", R.string.start, R.drawable.ic_play), Button("hour", R.string.in_hour, R.drawable.ic_hour))
        "clock" -> listOf(Button("ok", R.string.ok, R.drawable.ic_tick))
        else -> listOf(Button("good", R.string.good, R.drawable.ic_good), Button("stuck", R.string.stuck, R.drawable.ic_stuck))
    }
    fun title(c: Context, a: WatchAsk): String = when (a.kind) {
        "held" -> c.getString(R.string.back_into, a.line)
        "leave" -> c.getString(R.string.leave_now)
        "task" -> a.line
        "clock" -> c.getString(R.string.clock_over)
        else -> c.getString(R.string.how)
    }
    /** The small line: "in 10 minutes", "now". */
    fun line(c: Context, a: WatchAsk, now: Long): String = if (a.kind != "task") a.line else ceil((a.start - now) / MIN.toDouble()).toInt().let { if (it < 1) c.getString(R.string.now) else c.resources.getQuantityString(R.plurals.in_min, it, it) }
    fun mentor(theme: String): Int = when (theme) { "skyline" -> R.drawable.mentor_skyline; "firstlight" -> R.drawable.mentor_firstlight; else -> R.drawable.mentor_vice }

    private fun buzz(c: Context, manager: NotificationManager, p: WatchPart, a: WatchAsk, now: Long) {
        if (!mayBuzz(c)) return
        manager.createNotificationChannel(NotificationChannel(CHANNEL, c.getString(R.string.asks), NotificationManager.IMPORTANCE_HIGH).apply {
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 160, 110, 160)
            setSound(null, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build())
        })
        val open = PendingIntent.getActivity(c, ID, Intent(c, AskActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val note = Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_road)
            .setLargeIcon(BitmapFactory.decodeResource(c.resources, mentor(p.theme)))
            .setContentTitle(title(c, a))
            .setContentText(if (a.kind == "held") null else line(c, a, now))
            .setCategory(Notification.CATEGORY_REMINDER)
            .setContentIntent(open)
            .setTimeoutAfter((a.until - System.currentTimeMillis()).coerceAtLeast(MIN))
            .setAutoCancel(true)
            .setLocalOnly(true)
        // Straight to its own screen, where Android lets it.
        if (manager.canUseFullScreenIntent()) note.setFullScreenIntent(open, true)
        buttons(a).forEachIndexed { i, b ->
            val go = PendingIntent.getBroadcast(c, ID + 1 + i, Intent(c, AskReceiver::class.java).setAction("${a.key}#${b.act}").putExtra("key", a.key).putExtra("act", b.act), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            note.addAction(Notification.Action.Builder(Icon.createWithResource(c, b.icon), c.getString(b.label), go).build())
        }
        manager.notify(ID, note.build())
    }

    /** An answer, from the screen or the notification. */
    @Synchronized
    fun answer(c: Context, key: String, act: String, now: Long = System.currentTimeMillis()) {
        val p = Store.part(c) ?: return
        val a = p.asks.firstOrNull { it.key == key } ?: return
        c.getSystemService(NotificationManager::class.java).cancel(ID)
        // The two rings of a task are one: both are answered, or both come an hour later.
        val same = if (a.kind == "task") p.asks.filter { it.kind == "task" && it.target == a.target } else listOf(a)
        fun later(to: (WatchAsk) -> Long) = keep(c, "again", lines(c, "again").filter { l -> same.none { it.key == l.substringAfter('\t') } } + same.map { "${to(it)}\t${it.key}" })
        if (act == "again") later { now + AGAIN * MIN }
        else if (act == "hour") {
            val before = again(c)
            later { (before[it.key] ?: it.at) + HOUR }
            send(c, "$act:${a.target}", now)
        } else {
            keep(c, "done", lines(c, "done") + same.map { it.key })
            val id = if (a.target.isEmpty()) "" else ":${a.target}"
            when (act) {
                "good", "two", "start" -> {
                    if (a.target.isNotEmpty()) prefs(c).edit().putString("clock", listOf(a.target, a.line, "$now", "${if (act == "two") 2 else p.round}").joinToString("\n")).apply()
                    send(c, act + id, now)
                }
                "left" -> {
                    keep(c, "way", listOf(key))
                    if (a.target.isNotEmpty()) send(c, act + id, now)
                }
                "later" -> send(c, act + id, now)
                // There is too little room here for what comes next.
                "stuck" -> c.sendBroadcast(Intent(c, OpenOnPhone::class.java).putExtra(OpenOnPhone.ROUTE, if (a.target.isEmpty()) "fits" else "focus/${a.target}?v=stuck"))
            }
        }
        check(c, now)
    }

    /** Kept by Google's Data Layer until the phone is near. */
    private fun send(c: Context, target: String, now: Long) {
        val item = PutDataMapRequest.create("${WatchModel.ANSWER}/${UUID.randomUUID()}").apply { dataMap.putString("json", JSONObject().put("target", target).put("ts", now).toString()) }
        Wearable.getDataClient(c).putDataItem(item.asPutDataRequest().setUrgent())
    }
}

/** The alarm, and the buttons of the notification. */
class AskReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val key = intent.getStringExtra("key")
        val act = intent.getStringExtra("act")
        if (key != null && act != null) Asks.answer(context, key, act) else Asks.check(context)
    }
}
