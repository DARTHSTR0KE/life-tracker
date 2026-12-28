package com.lifetracker.app.wear

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import com.lifetracker.app.watch.Clock12
import com.lifetracker.app.watch.WatchAsk
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchPart
import kotlin.math.ceil

/**
 * "How's it going?", "Leave now", a meeting and a task with a time on the wrist (docs/FEATURE-ROUND-4.md
 * § 12): the phone sends what is ahead, the watch buzzes at its minute by itself and says whether it could,
 * and an answer goes back to the phone, now or as soon as it is near again. "Back into it?", "Film starting?" and the clocks are the remote's (Remote.kt).
 */
object Asks {
    private const val PREFS = "lt-asks"
    private const val ID = 7
    private const val MIN = 60_000L
    const val AGAIN = 5
    /** "+15 min", src/rules/mentor.ts MENTOR.more. */
    const val MORE = 15
    const val HOUR = 60 * MIN
    /** So long it says "now". */
    private const val JUST = 5

    /** What the screen shows. */
    sealed interface Screen {
        /** all: what comes in the same minute, with this one. */
        data class Ask(val ask: WatchAsk, val all: List<WatchAsk> = listOf(ask)) : Screen
        data class Way(val ask: WatchAsk) : Screen
    }

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun lines(c: Context, key: String) = (prefs(c).getString(key, "") ?: "").split('\n').filter { it.isNotEmpty() }
    private fun done(c: Context) = lines(c, "done").toSet()
    private fun again(c: Context) = lines(c, "again").mapNotNull { l -> l.substringBefore('\t').toLongOrNull()?.let { l.substringAfter('\t') to it } }.toMap()
    private fun buzzed(c: Context) = lines(c, "buzzed").toSet()
    private fun keep(c: Context, key: String, values: Collection<String>) = prefs(c).edit().putString(key, values.toList().takeLast(40).joinToString("\n")).apply()

    /** What the phone asks, put right with what he did here since. */
    private fun part(c: Context, now: Long): WatchPart? = Store.part(c)?.let { it.copy(asks = Remote.asks(it, Remote.mine(c), now)) }

    fun screen(c: Context, now: Long = System.currentTimeMillis()): Screen? {
        val p = part(c, now) ?: return null
        val done = done(c)
        WatchModel.askAt(p, now, done, again(c))?.let { return Screen.Ask(it, WatchModel.together(p, now, done, again(c))) }
        return lines(c, "way").firstOrNull()?.let { key -> p.asks.firstOrNull { it.key == key && now < it.start } }?.let { Screen.Way(it) }
    }

    /** New plans, a buzz, a restart: buzz for what is due, and set the alarm for the next one. */
    @Synchronized
    fun check(c: Context, now: Long = System.currentTimeMillis(), news: Boolean = false) {
        Remote.check(c, news)
        val p = part(c, now) ?: return
        val done = done(c)
        val again = again(c)
        val due = WatchModel.askAt(p, now, done, again)
        val manager = c.getSystemService(NotificationManager::class.java)
        if (due == null) manager.cancel(ID)
        else {
            val all = WatchModel.together(p, now, done, again)
            fun once(a: WatchAsk) = "${a.key}@${again[a.key] ?: 0}"
            if (once(due) !in buzzed(c)) {
                val new = all.filter { once(it) !in buzzed(c) }
                keep(c, "buzzed", buzzed(c) + new.map(::once))
                val why = Buzzer.whyNot(c)
                // The phone has rung already: here it only stands.
                val here = due.key !in p.said || due.key in again
                if (why == null && here) Buzzer.ring(c, buzzOf(due))
                show(c, manager, p, due, all, now)
                if (here) for (a in new) send(c, if (why == null) WatchModel.rangText(a.key) else WatchModel.silentText(a.key, why), now)
                // He felt it: it stands as asked on all devices.
                if (due.kind == "ask" && why == null && here) send(c, "asked:${due.key.substringBefore(':')}:${due.target}${if (due.nr >= 0) ":${due.nr}" else ""}", now)
            }
        }
        val next = WatchModel.nextAsk(p, now, done, again)
        val ring = PendingIntent.getBroadcast(c, ID, Intent(c, AskReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val alarms = c.getSystemService(AlarmManager::class.java)
        if (next == null) alarms.cancel(ring) else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring)
    }

    /** Three short ones for a question, two for a task, a meeting or leaving, one long one when another clock is over. */
    fun buzzOf(a: WatchAsk): Buzz = when {
        a.kind in setOf("task", "meeting", "leave") -> Buzz.TASK
        a.kind == "clock" -> Buzz.END
        else -> Buzz.ASK
    }
    /** The end of a clock on a task: then the buttons are about the task. */
    fun ended(a: WatchAsk): Boolean = a.kind == "ask" && a.key.startsWith("round:") && a.target.isNotEmpty()

    /** What the buttons do, and what they are called. icon 0: only the word. */
    data class Button(val act: String, val label: Int, val icon: Int)
    fun buttons(a: WatchAsk, more: Boolean = false): List<Button> = when {
        a.kind == "leave" -> listOf(Button("left", R.string.my_way, R.drawable.ic_tick), Button("again", R.string.again, R.drawable.ic_later))
        a.kind == WatchModel.TEST -> listOf(Button("seen", R.string.good, R.drawable.ic_tick))
        a.kind == "meeting" -> listOf(Button("there", R.string.there, R.drawable.ic_tick))
        a.kind == "task" -> listOf(if (more) Button("seen", R.string.got_it, R.drawable.ic_tick) else Button("start", R.string.start, R.drawable.ic_play), Button("hour", R.string.in_hour, R.drawable.ic_hour))
        ended(a) -> listOf(Button("more", R.string.more, 0), Button("done", R.string.done, 0), Button("again", R.string.ask_again, 0))
        else -> listOf(Button("good", R.string.good, R.drawable.ic_good), Button("stuck", R.string.stuck, R.drawable.ic_stuck))
    }
    fun title(c: Context, a: WatchAsk, all: List<WatchAsk> = listOf(a)): String = when (a.kind) {
        "leave" -> c.getString(R.string.leave_now)
        "task", "meeting" -> WatchModel.names(all.map { it.line })
        WatchModel.TEST -> c.getString(R.string.test)
        // Each mentor in his own words (docs/COPY.md § 3).
        else -> a.say.ifEmpty { c.getString(when (Store.part(c)?.theme) { "skyline" -> R.string.how_skyline; "firstlight" -> R.string.how_firstlight; else -> R.string.how }) }
    }
    /** The small line: "in 10 minutes", "now", and after a meeting "from 3:00 pm". */
    fun line(c: Context, a: WatchAsk, now: Long): String = if (a.kind != "task" && a.kind != "meeting") a.line else ceil((a.start - now) / MIN.toDouble()).toInt().let {
        if (it > 0) c.resources.getQuantityString(R.plurals.in_min, it, it) else if (it > -JUST) c.getString(R.string.now) else c.getString(R.string.from, Clock12.at(a.start))
    }
    fun mentor(theme: String): Int = when (theme) { "skyline" -> R.drawable.mentor_skyline; "firstlight" -> R.drawable.mentor_firstlight; else -> R.drawable.mentor_vice }

    fun quietChannel(c: Context, manager: NotificationManager, id: String) = manager.createNotificationChannel(NotificationChannel(id, c.getString(R.string.runs), NotificationManager.IMPORTANCE_LOW))

    private fun show(c: Context, manager: NotificationManager, p: WatchPart, a: WatchAsk, all: List<WatchAsk>, now: Long) {
        if (!Buzzer.mayShow(c)) return
        val open = PendingIntent.getActivity(c, ID, Intent(c, AskActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val note = Buzzer.note(c, manager)
            .setLargeIcon(BitmapFactory.decodeResource(c.resources, mentor(p.theme)))
            .setContentTitle(title(c, a, all))
            .setContentText(line(c, a, now))
            .setContentIntent(open)
            .setTimeoutAfter((a.until - System.currentTimeMillis()).coerceAtLeast(MIN))
        buttons(a, all.size > 1).forEachIndexed { i, b ->
            val go = PendingIntent.getBroadcast(c, ID + 1 + i, Intent(c, AskReceiver::class.java).setAction("${a.key}#${b.act}").putExtra("key", a.key).putExtra("act", b.act), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            note.addAction(Notification.Action.Builder(if (b.icon == 0) null else Icon.createWithResource(c, b.icon), c.getString(b.label), go).build())
        }
        manager.notify(ID, note.build())
    }

    /** An answer, from the screen or the notification. */
    @Synchronized
    fun answer(c: Context, key: String, act: String, now: Long = System.currentTimeMillis()) {
        val p = part(c, now) ?: return
        val a = p.asks.firstOrNull { it.key == key } ?: return
        c.getSystemService(NotificationManager::class.java).cancel(ID)
        // Three at the same time are answered together; and the rings of a task are one: all are answered, or all come an hour later.
        val all = WatchModel.together(p, now, done(c), again(c)).takeIf { l -> l.any { it.key == key } } ?: listOf(a)
        val same = if (a.kind == "task") p.asks.filter { x -> x.kind == "task" && all.any { it.target == x.target } } else listOf(a)
        fun later(to: (WatchAsk) -> Long) = keep(c, "again", lines(c, "again").filter { l -> same.none { it.key == l.substringAfter('\t') } } + same.map { "${to(it)}\t${it.key}" })
        if (act == "again") later { now + AGAIN * MIN }
        else if (act == "hour") {
            val before = again(c)
            later { (before[it.key] ?: it.at) + HOUR }
            for (x in all) send(c, "$act:${x.target}", now)
        } else {
            keep(c, "done", lines(c, "done") + same.map { it.key })
            val id = if (a.target.isEmpty()) "" else ":${a.target}"
            when (act) {
                // The next round, with its clock here at once.
                "good", "start" -> if (a.target.isEmpty()) send(c, act, now) else Remote.with(c) { f -> f.begin("work", a.target, f.p?.tasks?.firstOrNull { it.id == a.target }?.t ?: a.line.trim('“', '”'), now, p.round, now) }
                "more" -> Remote.with(c) { f -> f.begin("work", a.target, f.p?.tasks?.firstOrNull { it.id == a.target }?.t ?: a.line.trim('“', '”'), now, MORE, now) }
                "done" -> Remote.with(c) { f -> f.finish(a.target, now) }
                "there" -> send(c, act + id, now)
                // Seen here: the phone needn't keep it.
                "seen" -> if (a.kind == "task") for (x in all) send(c, "ok:${x.target}", now)
                "left" -> {
                    keep(c, "way", listOf(key))
                    if (a.target.isNotEmpty()) send(c, act + id, now)
                }
                // There is too little room here for what comes next.
                "stuck" -> c.sendBroadcast(Intent(c, OpenOnPhone::class.java).putExtra(OpenOnPhone.ROUTE, if (a.target.isEmpty()) "fits" else "focus/${a.target}?v=stuck"))
            }
        }
        check(c, now)
    }

    private fun send(c: Context, target: String, now: Long) = Remote.send(c, target, now)
}

/** The alarm, and the buttons of the notification. */
class AskReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val key = intent.getStringExtra("key")
        val act = intent.getStringExtra("act")
        if (key != null && act != null) Asks.answer(context, key, act) else Asks.check(context)
    }
}
