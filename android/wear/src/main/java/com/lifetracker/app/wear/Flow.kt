package com.lifetracker.app.wear

import com.lifetracker.app.watch.RemoteEvent
import com.lifetracker.app.watch.RemoteFilm
import com.lifetracker.app.watch.RemoteModel
import com.lifetracker.app.watch.RemotePart
import com.lifetracker.app.watch.RemoteTask
import com.lifetracker.app.watch.WatchPart
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.TextStyle
import java.util.Locale
import kotlin.math.ceil
import java.util.UUID

/** The screens of the remote, by their names in design/round-3/watch-remote. PICK: which of two games. */
enum class Scr { MENU, PICK, ASK, RUN, DAY, WHEN, FIVEUP, KEPT, LIMIT, STILL, ENDED, PAGES, COUNT, PLANK, RATE, CAME, HELD, BACK, SAY, SAYOK, NIGHT, SLEEP, DONE }
/** ASK two short, END one long, SOFT three soft, TICK one step of the bezel. */
enum class Buzz { ASK, TASK, END, SOFT, TICK }
/** A time for a task from the calendar. day: null for now. */
data class Slot(val at: Long, val min: Int, val big: String, val sub: String, val now: Boolean = false)
/** What comes back when, for "Something came up". */
data class When(val at: Long, val say: String)
/** A line of his day: a task or something from his calendar. */
data class Item(val task: RemoteTask?, val event: RemoteEvent?) {
    val name: String get() = task?.t ?: event!!.t
}
data class Said(val id: String, val target: String, val ts: Long)
data class Ui(
    val scr: Scr,
    /** What the bezel has turned to: a place in a list, a number, a time in minutes. */
    val v: Int = 0,
    /** Since when this screen stands, or since the last turn. */
    val at: Long = 0,
    val event: RemoteEvent? = null,
    val slots: List<Slot> = emptyList(),
    val whens: List<When> = emptyList(),
    /** The clock that is being stopped, and when it stopped. */
    val clock: Clock? = null, val to: Long = 0,
    val words: String = "", /** The microphone is for: a thought, or what a moment was. */ val what: String = "say",
    /** He chose the day himself. */
    val set: Boolean = false,
    val heart: Boolean = false,
    val ups: Int = 0, val len: Int = 0, val until: Long = 0,
    val moment: String = "", val film: RemoteFilm? = null, val held: Held? = null, val key: String = "",
    val big: String = "", val sub: String = "", val pic: String? = null,
    /** Not sent yet: until he taps the tick, leaves, or ten seconds have gone by. */
    val wait: List<Said> = emptyList(),
    val undo: Pair<Ui, Mine>? = null,
)

/**
 * The remote without its drawing: which screen stands, what a turn and a tap do, and what goes to the
 * phone (docs/FEATURE-WATCH-INPUT.md). Nothing in here needs a watch, so all of it is tested on the JVM.
 */
class Flow(part: WatchPart, mine: Mine, now: Long, private val zone: ZoneId = ZoneId.systemDefault(), private val name: () -> String, private val hm: (Long) -> String, /** Of what becomes a row of his data: Supabase takes nothing but this kind. */ private val row: () -> String = { UUID.randomUUID().toString() }) {
    var part: WatchPart = part
        private set
    var mine: Mine = mine
        private set
    var ui: Ui = Ui(Scr.MENU)
        private set
    /** To be felt, and then taken away. */
    val buzz = ArrayDeque<Buzz>()
    /** Nothing more to show: back to the face. */
    var over = false
        private set
    val p: RemotePart? get() = part.remote

    init {
        open(now)
    }

    // ── Where it begins ───────────────────────────────────────────────────────────────────────

    /** What waits for an answer, else what runs, else the ring with the guess on top. */
    fun open(now: Long) {
        over = false
        ui = due(now) ?: running?.let { Ui(Scr.RUN, at = now) } ?: Ui(Scr.MENU, RemoteModel.RING.indexOf(guess(now)), now)
    }
    /** New plans from the phone, while it is open. */
    fun heard(news: WatchPart, now: Long) {
        part = news
        mine = mine.tidy(p, now)
        if (ui.scr in setOf(Scr.RUN, Scr.LIMIT, Scr.STILL, Scr.FIVEUP) && running == null) open(now)
    }
    /** The ring, also while something runs: "All" on the tile. */
    fun menu(k: String?, now: Long) {
        commit()
        over = false
        ui = Ui(Scr.MENU, RemoteModel.RING.indexOf(k ?: guess(now)), now)
    }
    /** For the tile: what it would show, without changing anything. */
    fun card(k: String): Sheet = Sheet(menu(k), lines = listOf(Big(title(k), 46f)), buttons = listOf(Btn(TILE[k] ?: "play", GO.getValue(k), "go", Look.Y), Btn(null, "All", "all", Look.Q, "All")))
    fun runs(): Sheet? = running?.let { c -> Sheet(scene(c.k), lines = listOf(Big(if (c.k == "walk") WALK else c.t, 46f), Sub("Since ${hm(c.from - c.before)}")), buttons = listOf(Btn("play", "Open", "open", Look.Y), Btn(null, "All", "all", Look.Q, "All"))) }
    private fun title(k: String) = if (k == "keep" && p?.plain == true) "Keep this moment" else NAMES.getValue(k)
    /** What goes to Google's queue, and what arrived, is told from outside (Remote.kt). */
    fun mark(f: (Mine) -> Mine) { mine = f(mine) }

    /** What runs, wherever it was started. */
    val running: Clock? get() = mine.running(p)
    private fun day(ms: Long): ZonedDateTime = Instant.ofEpochMilli(ms).atZone(zone)
    private fun midnight(ms: Long, plus: Long = 0): Long = day(ms).toLocalDate().plusDays(plus).atStartOfDay(zone).toInstant().toEpochMilli()

    fun guess(now: Long): String {
        val p = p ?: return "day"
        val k = RemoteModel.guessAt(p, now)
        val home = if (p.games.isEmpty() && p.book != null) "read" else "game"
        return when {
            k == "night" && now < mine.asleep -> "day"
            k == "move" && (mine.planked(p, since(p, now)) || mine.ups(p, since(p, now)) >= p.ups) -> home
            k == "day" && !Mine.has("day", p) -> "say"
            k == "five" && !Mine.has("five", p) -> "day"
            else -> k
        }
    }
    /** From when on what he did belongs to this evening: he woke. */
    private fun since(p: RemotePart, now: Long): Long = p.sleep.lastOrNull { it.to <= now }?.to ?: (now - 18 * HOUR)

    // ── What it asks by itself ────────────────────────────────────────────────────────────────

    /** The film in his plans that asks "Film starting?" (rules/notes.ts, kind film), and what the phone holds for him. */
    private fun films() = part.asks.filter { it.kind == "film" && it.key !in mine.asked }
    /** What comes back: held here, or on another device. */
    fun held(): List<Held> = listOfNotNull(mine.held) + part.asks.filter { a -> a.kind == "held" && a.target.isNotEmpty() && a.target != mine.held?.id && p?.let { mine.about(it, a.target) } != true && a.target != running?.id }
        .map { a -> p?.tasks?.firstOrNull { it.id == a.target }.let { t -> Held(a.target, t?.t ?: a.line, t?.line, a.at, part.round) } }
    /** What waits for him now. */
    private fun due(now: Long): Ui? {
        if (now < mine.asleep) return null
        val c = running
        if (c != null && !c.paused) {
            if (c.k == "five" && now >= c.end!!) return Ui(Scr.FIVEUP, at = now, clock = c)
            if (rings(c) && now >= c.limit!!) return Ui(Scr.LIMIT, at = now, clock = c)
            if (now >= (stillAt(c) ?: Long.MAX_VALUE)) return Ui(Scr.STILL, at = now, clock = c)
        }
        // While a film runs nothing asks.
        if (c?.k == "film") return null
        films().firstOrNull { now >= it.at && now < it.until }?.let { a -> p?.films?.firstOrNull { it.id == a.target }?.let { f -> return Ui(Scr.ASK, at = now, film = f, key = a.key) } }
        held().filter { now >= it.at && now < it.at + 2 * HOUR }.maxByOrNull { it.at }?.let { return Ui(Scr.BACK, at = now, held = it) }
        return null
    }
    /** A time to stop buzzes when he set it here, for a game always; for a book of the phone's only if he wants that on his wrist. */
    private fun rings(c: Clock) = c.limit != null && (c.k == "game" || mine.clock?.run == c.run || part.asks.any { it.kind == "clock" })
    fun stillAt(c: Clock): Long? = mine.still?.takeIf { it.first == c.run }?.second ?: RemoteModel.forgotAfter(c.k, c.min)?.let { c.from - c.before + it }
    /** The next moments at which something has to happen, with the buzz for it: the alarm is set for the first. */
    fun ahead(now: Long): List<Pair<Long, Buzz?>> {
        if (now < mine.asleep) return emptyList()
        val c = running?.takeIf { !it.paused }
        return listOfNotNull(
            c?.takeIf { it.k == "five" }?.let { it.end!! to Buzz.END },
            c?.takeIf(::rings)?.let { it.limit!! to Buzz.END },
            c?.let(::stillAt)?.let { it to Buzz.ASK },
            c?.let(::sleepsAt)?.let { it to null },
        ).plus(films().map { it.at to Buzz.ASK }).plus(held().map { it.at to Buzz.ASK }).filter { it.first > now }.sortedBy { it.first }
    }
    /** What stands now and has to be felt, by a name of its own: each only once. */
    fun knock(): Pair<String, Buzz>? = when (ui.scr) {
        Scr.FIVEUP -> "five:${ui.clock!!.run}" to Buzz.END
        Scr.LIMIT -> "limit:${ui.clock!!.run}:${ui.clock!!.limit}" to Buzz.END
        Scr.STILL -> "still:${ui.clock!!.run}:${stillAt(ui.clock!!)}" to Buzz.ASK
        Scr.BACK -> "held:${ui.held!!.id}:${ui.held!!.at / MIN}" to Buzz.ASK
        Scr.ASK -> ui.key to Buzz.ASK
        else -> null
    }
    /** Forgotten until he sleeps: then it is over by itself. */
    private fun sleepsAt(c: Clock): Long? = if (c.k == "work") null else p?.sleep?.firstOrNull { it.from > c.from }?.from

    /** He went to sleep and never said when he stopped: his usual length, and the phone asks in the morning. */
    fun forgotten(now: Long): Boolean {
        val c = running ?: return false
        val at = sleepsAt(c) ?: return false
        if (now < at) return false
        val usual = p?.usual?.get(c.k) ?: 30
        val to = when (c.k) { "five" -> c.end!!; "film" -> c.from + (c.min ?: RemoteModel.FILM) * MIN; else -> c.from - c.before + usual * MIN }
        ui = Ui(Scr.MENU, at = now)
        put(listOf(stop(c, (c.pausedAt ?: to.coerceIn(c.from, now)), now, forgot = true)))
        open(now)
        return true
    }

    // ── Answers ───────────────────────────────────────────────────────────────────────────────

    private fun say(a: String, now: Long, f: JSONObject.() -> Unit = {}): Said {
        val i = name()
        return Said(i, Mine.REMOTE + JSONObject().put("i", i).put("a", a).apply(f), now)
    }
    private fun put(list: List<Said>) {
        if (list.isNotEmpty()) mine = mine.copy(out = mine.out + list.map { Out(it.id, it.target, it.ts) })
    }
    /** What waited goes on its way: nothing takes it back any more. */
    private fun commit() {
        put(ui.wait)
        ui = ui.copy(wait = emptyList(), undo = null)
    }
    /** He looks away, or the app is closed. */
    fun leave() = commit()

    /** From outside too: "Good" on "How's it going?", "Start" on a task that rings. */
    fun begin(k: String, id: String, t: String, from: Long, min: Int?, now: Long) {
        // One clock at a time: what ran ends here, as in the app.
        running?.let { mine = mine.copy(ended = mine.ended + it.run) }
        val run = row()
        val a = say("start", now) { put("k", k); put("run", run); put("id", id); put("t", t); put("from", from); min?.let { put("min", it) } }
        put(listOf(a))
        mine = mine.copy(clock = Clock(k, run, id, t, from, min, by = a.id), still = null, held = mine.held?.takeIf { it.id != id })
        ui = Ui(Scr.RUN, at = now)
    }
    /** "Done" at the end of a round, from outside. */
    fun finish(id: String, now: Long) {
        running?.takeIf { it.id == id }?.let { mine = mine.copy(clock = null, ended = mine.ended + it.run) }
        put(listOf(say("done", now) { put("id", id) }))
    }
    private fun stop(c: Clock, to: Long, now: Long, forgot: Boolean = false): Said {
        mine = mine.copy(clock = null, ended = mine.ended + c.run, still = null)
        return say("stop", now) { put("k", c.k); put("run", c.run); put("to", to); if (forgot) put("forgot", true) }
    }
    /** The phone's clock becomes his own once he changes something here. */
    private fun own(c: Clock, change: Clock.() -> Clock) { mine = mine.copy(clock = c.change()) }
    /** Something is done: said once more with Undo, for ten seconds. `was`: what Undo brings back. */
    private fun done(big: String, sub: String, pic: String?, wait: List<Said>, was: Pair<Ui, Mine>, now: Long) {
        ui = Ui(Scr.DONE, at = now, big = big, sub = sub, pic = pic, wait = wait, undo = was)
    }

    // ── The bezel ─────────────────────────────────────────────────────────────────────────────

    /** One step; false when there is nothing to turn. */
    fun turn(d: Int, now: Long): Boolean {
        fun to(v: Int, a: Int, b: Int) = v.coerceIn(a, b.coerceAtLeast(a))
        val p = p
        val v = ui.v + d
        val next = when (ui.scr) {
            Scr.MENU -> ui.copy(v = Math.floorMod(v, RemoteModel.RING.size))
            Scr.PICK -> ui.copy(v = to(v, 0, p!!.games.size - 1))
            Scr.DAY -> ui.copy(v = to(v, 0, items(now).size - 1))
            Scr.RUN -> return limit(d, now)
            Scr.PAGES -> ui.copy(v = to(v, from(), p?.book?.of ?: 5_000))
            Scr.COUNT -> ui.copy(v = to(v, 0, 300))
            Scr.PLANK -> (ui.len + d * 10).coerceIn(10, 600).let { ui.copy(len = it, until = ui.until + (it - ui.len) * 1_000L) }
            Scr.RATE -> ui.copy(v = to(v, 0, 5))
            Scr.WHEN -> ui.copy(v = to(v, 0, ui.slots.size - 1))
            Scr.CAME -> ui.copy(v = to(v, 0, ui.whens.size - 1))
            Scr.SAYOK -> ui.copy(v = to(v, 0, 7), set = true)
            Scr.ENDED -> ui.copy(to = ended(ui.to, d, now))
            else -> return false
        }
        if (next == ui) return false
        ui = if (next.scr == Scr.PLANK) next else next.copy(at = now)
        buzz += Buzz.TICK
        return true
    }
    private fun from(): Int = p?.let { mine.page(it) } ?: 0
    /** In steps of five minutes, from five minutes after the start until now. */
    private fun ended(was: Long, d: Int, now: Long): Long {
        val five = 5 * MIN
        val next = if (d > 0) (was / five + 1) * five else ((was + five - 1) / five - 1) * five
        return next.coerceIn((ui.clock!!.from + five).coerceAtMost(now), now)
    }
    /** A time to stop, in quarters of an hour; it is sent once he has stopped turning. */
    private fun limit(d: Int, now: Long): Boolean {
        val c = running ?: return false
        if (c.paused || (c.k != "game" && c.k != "read")) return false
        val quarter = 15 * MIN
        val first = (now + 10 * MIN + quarter - 1) / quarter * quarter
        val next = (if (c.limit != null) c.limit + d * quarter else if (d > 0) first else return false).takeIf { it >= first }
        own(c) { copy(limit = next) }
        ui = ui.copy(at = now, wait = listOf(say("limit", now) { put("run", c.run); put("at", next ?: JSONObject.NULL) }))
        buzz += Buzz.TICK
        return true
    }

    // ── A tap ─────────────────────────────────────────────────────────────────────────────────

    fun tap(act: String, now: Long) {
        val was = ui to mine
        val p = p
        // On the way to the next screen of one thing nothing is sent yet: Undo takes all of it back.
        if (act !in KEEPS) commit()
        when (act) {
            "go" -> go(RemoteModel.RING[ui.v], was, now)
            "play" -> p?.games?.getOrNull(ui.v)?.let { begin("game", it.id, it.t, now, null, now) }
            // ── My day
            "begin" -> items(now).getOrNull(ui.v)?.task?.let { begin("work", it.id, it.t, now, it.min ?: part.round, now) }
            "tick" -> items(now).getOrNull(ui.v)?.task?.let { t -> done(DONE, t.t, "plan", listOf(say("done", now) { put("id", t.id) }), was, now) }
            "plus" -> items(now).getOrNull(ui.v)?.event?.let { e -> ui = Ui(Scr.WHEN, at = now, event = e, slots = slots(e, now)) }
            "whenok" -> plan(was, now)
            // ── A round, five minutes
            "workdone" -> running?.let { c ->
                mine = mine.copy(clock = null, ended = mine.ended + c.run)
                done(DONE, c.t, "work", listOf(say("done", now) { put("id", c.id) }), was, now)
            }
            "carry" -> running?.let { c ->
                put(listOf(stop(c, c.end!!.coerceAtMost(now), now)))
                begin("work", c.id, c.t, now, part.round, now)
            }
            "enough" -> running?.let { c ->
                val to = (c.end ?: now).coerceAtMost(now)
                val ran = c.copy(pausedAt = null).ran(to)
                done(words(ran), COUNTS, "work", listOf(stop(c, to, now)), was, now)
            }
            // ── Keep this
            "words" -> ui = ui.copy(scr = Scr.SAY, what = "kept", at = now)
            // ── The film asks
            "yes" -> ui.film?.let { f -> mine = mine.copy(asked = mine.asked + ui.key); begin("film", f.id, f.t, f.at.coerceAtMost(now), f.min, now) }
            "no" -> { mine = mine.copy(asked = mine.asked + ui.key); over = true }
            // ── A clock
            "pause" -> running?.let { pause(it, now) }
            "stop" -> running?.let { c -> if (c.k == "five") tap("enough", now) else stopped(c, c.pausedAt ?: now, was, now) }
            "more" -> running?.let { c ->
                val at = now + 15 * MIN
                own(c) { copy(limit = at) }
                put(listOf(say("limit", now) { put("run", c.run); put("at", at) }))
                ui = Ui(Scr.RUN, at = now)
            }
            "still" -> running?.let { c -> mine = mine.copy(still = c.run to now + RemoteModel.AGAIN * MIN); ui = Ui(Scr.RUN, at = now) }
            "notstill" -> running?.let { c -> ui = Ui(Scr.ENDED, at = now, clock = c, to = guessEnd(c, now)) }
            "endedok" -> running?.let { c -> stopped(c, ui.to, was, now) }
            "pagesok" -> pages(was, now)
            "rateok" -> ui.clock?.let { c ->
                val min = minutes(c.copy(pausedAt = null).ran(ui.to))
                val t = say("rate", now) { put("run", c.run); put("t", c.t); put("from", c.from); put("min", min); put("n", ui.v) }
                done(SAVED, "Film, ${words(min * MIN)}", film(), ui.wait + t, ui.undo ?: was, now)
            }
            // ── Something came up
            "hand" -> running?.let { ui = Ui(Scr.CAME, v = 2, at = now, clock = it, whens = whens(now)) }
            "cameok" -> ui.clock?.let { c -> hold(c.id, c.t, ui.whens[ui.v].at, (c.min ?: part.round) - (c.ran(now) / MIN).toInt(), now); mine = mine.copy(clock = null, ended = mine.ended + c.run) }
            "backok" -> ui.held?.let { h -> begin("work", h.id, h.t, now, h.min, now) }
            "backlater" -> ui.held?.let { h -> hold(h.id, h.t, now + 15 * MIN, h.min, now) }
            // ── A thought
            "again" -> ui = Ui(Scr.SAY, at = now, what = ui.what)
            "sayok" -> thought(was, now)
            // ── Push-ups and the plank
            "countok" -> {
                val said = if (ui.v > 0) listOf(say("count", now) { put("n", ui.v) }) else emptyList()
                val len = p?.plank?.takeIf { it > 0 } ?: 60
                ui = Ui(Scr.PLANK, at = now, ups = ui.v, len = len, until = now + len * 1_000L, wait = said, undo = was)
            }
            // ── Good night
            "heart" -> ui = ui.copy(heart = !ui.heart)
            "moon" -> {
                // What still ran is over now too.
                val last = running?.let { listOf(stop(it, it.pausedAt ?: now, now)) } ?: emptyList()
                put(last + say("night", now) { put("heart", ui.heart) })
                mine = mine.copy(asleep = p?.let { RemoteModel.night(it, now)?.to } ?: (now + 7 * HOUR), held = null)
                ui = Ui(Scr.SLEEP, at = now)
            }
            // ── Undo, and fine
            "undo" -> ui.undo?.let { (before, then) -> mine = then.copy(out = mine.out); ui = before.copy(at = now) }
            "ok" -> over = true
        }
    }

    private fun go(k: String, was: Pair<Ui, Mine>, now: Long) {
        val p = p
        if (!Mine.has(k, p)) return
        when (k) {
            "game" -> if (p!!.games.size > 1) ui = Ui(Scr.PICK, at = now) else begin("game", p.games[0].id, p.games[0].t, now, null, now)
            "read" -> p!!.book!!.let { begin("read", it.id, it.t, now, null, now) }
            "film" -> p?.let { RemoteModel.filmNow(it, now) }.let { f -> begin("film", f?.id ?: "", f?.t ?: A_FILM, f?.at?.coerceAtMost(now) ?: now, f?.min, now) }
            "keep" -> {
                val id = name()
                ui = Ui(Scr.KEPT, at = now, to = now, moment = id, wait = listOf(say("moment", now) { put("id", id); put("at", now) }), undo = was)
            }
            "say" -> ui = Ui(Scr.SAY, at = now)
            "day" -> items(now).let { list -> ui = Ui(Scr.DAY, at = now, v = list.indexOfFirst { it.task?.id == p?.first }.takeIf { it >= 0 } ?: list.indexOfFirst { (it.task?.at ?: it.event?.at ?: 0) >= now }.coerceAtLeast(0)) }
            "five" -> items(now).mapNotNull { it.task }.let { list -> list.firstOrNull { it.id == p?.first } ?: list.firstOrNull() }?.let { begin("five", it.id, it.t, now, 5, now) }
            "walk" -> begin("walk", "", "", now, null, now)
            "move" -> ui = Ui(Scr.COUNT, at = now)
            "night" -> ui = Ui(Scr.NIGHT, at = now)
        }
    }

    // ── My day ────────────────────────────────────────────────────────────────────────────────

    /** By time, the ones without a time after; what he ticked or made here is gone from it. */
    fun items(now: Long): List<Item> {
        val p = p ?: return emptyList()
        val done = mine.done(p)
        val all = p.tasks.filter { it.id !in done }.map { Item(it, null) } + p.events.filter { it.to > now && it.id !in mine.made }.map { Item(null, it) }
        return all.sortedBy { it.task?.let { t -> t.at ?: Long.MAX_VALUE } ?: it.event!!.at }
    }
    /** Up to four that fit: now, the next two today, and tomorrow's first. */
    fun slots(e: RemoteEvent, now: Long): List<Slot> {
        val p = p ?: return emptyList()
        val tomorrow = midnight(now, 1)
        val round = { t: Long -> (t + 5 * MIN - 1) / (5 * MIN) * 5 * MIN }
        val open = p.free.map { it.copy(from = maxOf(it.from, round(now))) }.filter { it.to - it.from >= 10 * MIN }
        // For a call it has to be before it; anything else can be at any time.
        val fits = open.filter { e.task == e.t || it.from < e.at }
        val min = e.task.let { if (it == e.t) ((e.to - e.at) / MIN).toInt() else ROUND }.coerceIn(5, 120)
        val nowTo = p.free.firstOrNull { now >= it.from - 5 * MIN && now < it.to }?.let { f -> (f.to - now) / MIN to f.next } ?: p.events.filter { it.at > now }.minByOrNull { it.at }?.let { (it.at - now) / MIN to null }
        val slots = mutableListOf<Slot>()
        val runs = p.events.any { now >= it.at && now < it.to }
        if (!runs) (nowTo ?: (60L to null)).let { (left, next) ->
            val n = left.coerceAtMost(ROUND.toLong()).toInt()
            if (n >= 5) slots += Slot(now, n, NOW, "$n min${if (next != null && left < 60) ", before $next" else ""}", now = true)
        }
        // The gap he is in is "Now".
        val day = fits.filter { it.from < tomorrow && !it.eve }.filter { slots.isEmpty() || it.from > now + 5 * MIN }.ifEmpty { fits.filter { it.from < tomorrow && it.eve && it.from > now + 5 * MIN } }
        day.take(2).forEach { slots += Slot(it.from, minOf(min.toLong(), (it.to - it.from) / MIN).toInt(), "$TODAY, ${hm(it.from)}", "You’re free till ${hm(it.to)}") }
        fits.firstOrNull { it.from >= tomorrow }?.let {
            val early = day(it.from).hour < 12 && it.to - it.from >= 2 * HOUR
            slots += Slot(it.from, minOf(min.toLong(), (it.to - it.from) / MIN).toInt(), "$TOMORROW, ${hm(it.from)}", if (early) "The morning is open" else "You’re free till ${hm(it.to)}")
        }
        return slots.ifEmpty { listOf(Slot(now, ROUND, NOW, "$ROUND min", now = true)) }
    }
    private fun plan(was: Pair<Ui, Mine>, now: Long) {
        val e = ui.event ?: return
        val s = ui.slots[ui.v]
        val id = row()
        val at = day(s.at)
        val a = say("task", now) { put("id", id); put("t", e.task); put("day", at.toLocalDate().toString()); put("time", "%02d:%02d".format(at.hour, at.minute)); put("min", s.min); put("ev", e.id) }
        mine = mine.copy(made = mine.made + e.id)
        if (s.now) { put(listOf(a)); return begin("work", id, e.task, now, s.min, now) }
        done(GOT, "${e.task}. ${s.big}", "plan", listOf(a), was, now)
    }

    // ── Clocks ────────────────────────────────────────────────────────────────────────────────

    private fun pause(c: Clock, now: Long) {
        if (!c.paused) {
            own(c) { copy(pausedAt = now) }
            put(listOf(say("pause", now) { put("k", c.k); put("run", c.run) }))
            return
        }
        val ran = c.ran(now)
        // A game goes on as a new sitting; a book, a film or a walk is the same one, later.
        val again = if (c.k == "game") c.copy(run = row(), from = now, before = ran, pausedAt = null) else c.copy(from = now - ran, before = 0, pausedAt = null)
        val a = say("start", now) { put("k", c.k); put("run", again.run); put("id", c.id); put("t", c.t); put("from", again.from); c.min?.let { put("min", it) }; c.limit?.let { put("limit", it) } }
        put(listOf(a))
        mine = mine.copy(clock = again.copy(by = a.id), ended = if (c.k == "game") mine.ended + c.run else mine.ended)
    }
    /** Stopped: a book asks for the page, a film how it was, the rest is said. */
    private fun stopped(c: Clock, to: Long, was: Pair<Ui, Mine>, now: Long) {
        val a = listOf(stop(c, to, now))
        when (c.k) {
            "read" -> ui = Ui(Scr.PAGES, v = from(), at = now, clock = c, to = to, wait = a, undo = was)
            "film" -> ui = Ui(Scr.RATE, at = now, clock = c, to = to, wait = a, undo = was)
            else -> done(words(c.copy(pausedAt = null).ran(to)), if (c.k == "game") c.t else WALK, scene(c.k), a, was, now)
        }
    }
    /** The last time he moved the wrist, else his usual length. */
    private fun guessEnd(c: Clock, now: Long): Long {
        val usual = c.from - c.before + (p?.usual?.get(c.k) ?: 30) * MIN
        val t = (if (mine.moved > c.from + 5 * MIN) mine.moved else usual) / (5 * MIN) * (5 * MIN)
        return t.coerceIn((c.from + 5 * MIN).coerceAtMost(now), now)
    }
    private fun pages(was: Pair<Ui, Mine>, now: Long) {
        val (p, page) = (p ?: return) to ui.v
        val n = page - from()
        val all = n + readToday()
        val a = if (n > 0) listOf(say("pages", now) { put("id", p.book!!.id); put("page", page) }) else emptyList()
        done(if (n == 1) "1 page" else "$n pages", if (p.pages in 1..all) "Reading, done" else "Every page counts", "read", ui.wait + a, ui.undo ?: was, now)
    }
    /** What he has read today before this. */
    /** What he has read today before this. */
    private fun readToday(): Int = p?.let { it.havePages + from() - (it.book?.page ?: 0) } ?: 0

    // ── Something came up ─────────────────────────────────────────────────────────────────────

    /** Real moments only: lunch and the end of his day when they are still ahead, and the first thing tomorrow. */
    fun whens(now: Long): List<When> {
        val tomorrow = midnight(now, 1)
        val came = p?.came?.filter { it.at > now + 5 * MIN } ?: emptyList()
        return listOf(5, 15, 30).map { When(now + it * MIN, "in $it min") } + When(now + HOUR, "in 1 hour") + listOfNotNull(
            came.firstOrNull { it.k == "lunch" && it.at < tomorrow }?.let { When(it.at, "after lunch") },
            came.firstOrNull { it.k == "stop" && it.at < tomorrow }?.let { When(it.at, "before I stop") },
            (came.firstOrNull { it.k == "morning" && it.at >= tomorrow }?.at ?: (tomorrow + 10 * HOUR)).let { When(it, "tomorrow, ${hm(it)}") },
        )
    }
    private fun hold(id: String, t: String, at: Long, min: Int, now: Long) {
        put(listOf(say("hold", now) { put("id", id); put("at", at) }))
        val line = p?.tasks?.firstOrNull { it.id == id }?.line ?: ui.held?.line
        mine = mine.copy(held = Held(id, t, line, at, min.coerceIn(5, 180)))
        val say = ui.whens.getOrNull(ui.v)?.takeIf { it.at == at }?.say ?: "in ${words(at - now)}"
        ui = Ui(Scr.HELD, at = now, sub = "Back $say")
    }

    // ── A thought, and what a moment was ──────────────────────────────────────────────────────

    /** What the microphone heard; null or nothing: back to where he was. */
    fun hear(text: String?, now: Long) {
        val t = text?.trim()?.replace(Regex("\\s+"), " ")?.take(200) ?: ""
        if (ui.scr != Scr.SAY) return
        if (ui.what == "kept") {
            if (t.isEmpty()) { ui = ui.copy(scr = Scr.KEPT, at = now); return }
            val a = say("moment", ui.to) { put("id", ui.moment); put("at", ui.to); put("w", t) }
            return done(KEPT, t, date(), listOf(a), ui.undo ?: (ui.copy(scr = Scr.KEPT) to mine), now)
        }
        if (t.isEmpty()) { ui = Ui(Scr.MENU, RemoteModel.RING.indexOf("say"), now); return }
        val (heard, d) = dayIn(t, now)
        ui = Ui(Scr.SAYOK, at = now, words = t, sub = heard, v = d ?: SOMEDAY)
    }
    /** Today, the next six by name, Someday. */
    fun dayName(i: Int, now: Long): String = when (i) { 0 -> TODAY; SOMEDAY -> SOMEDAY_WORD; else -> day(midnight(now, i.toLong())).dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH) }
    /** Only the names of the days, "today" and "tomorrow": the rest the phone finds. What he said comes back without it, to be shown. */
    fun dayIn(t: String, now: Long): Pair<String, Int?> {
        val names = (1..7).associateBy { day(midnight(now, it.toLong())).dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH).lowercase() } + mapOf("today" to 0, "tonight" to 0, "tomorrow" to 1)
        val m = Regex("(?i)(?:^|\\s)(?:on |by |this )?(${names.keys.joinToString("|")})(?=$|[\\s,.!])").findAll(t).lastOrNull() ?: return t to null
        val rest = t.removeRange(m.range).replace(Regex("\\s+"), " ").trim(' ', ',', '.')
        val i = names.getValue(m.groupValues[1].lowercase())
        // A week from today is the same name again: the phone knows that one, here it is "Someday" to turn from.
        return rest.replaceFirstChar { it.uppercase() }.ifEmpty { t } to i.takeIf { it < SOMEDAY }
    }
    private fun thought(was: Pair<Ui, Mine>, now: Long) {
        val d = if (ui.v == SOMEDAY) null else day(midnight(now, ui.v.toLong())).toLocalDate().toString()
        val a = say("task", now) { put("id", row()); put("t", ui.words); put("day", d ?: JSONObject.NULL); put("said", true); if (ui.set) put("set", true) }
        done(GOT, "${ui.sub}, ${dayName(ui.v, now).let { if (ui.v == SOMEDAY) it.lowercase() else it }}", "steps", listOf(a), was, now)
    }

    // ── Time goes by ──────────────────────────────────────────────────────────────────────────

    /** Once a second or so while it is open. True when another screen stands. */
    fun tick(now: Long): Boolean {
        val was = ui.scr
        when (ui.scr) {
            Scr.DONE -> if (now - ui.at >= UNDO) { commit(); over = true }
            Scr.HELD, Scr.SLEEP -> if (now - ui.at >= 5_000) over = true
            Scr.RUN -> {
                if (ui.wait.isNotEmpty() && now - ui.at >= 2_500) commit()
                due(now)?.takeIf { it.scr != Scr.ASK }?.let(::show)
                if (running == null) open(now)
            }
            Scr.PLANK -> if (now >= ui.until) {
                val p = p
                val all = p?.let { mine.ups(it, since(it, now)) + ui.ups } ?: ui.ups
                buzz += Buzz.SOFT
                done(DONE, listOfNotNull(if (ui.ups > 0) "${ui.ups} push-ups" else null, "${words(ui.len * 1_000L)} plank").joinToString(", "), "home", ui.wait + say("plank", now) { put("s", ui.len) }, ui.undo ?: (Ui(Scr.COUNT, v = all) to mine), now)
            }
            Scr.MENU, Scr.DAY -> due(now)?.let(::show)
            else -> {}
        }
        return ui.scr != was
    }

    private fun show(next: Ui) {
        commit()
        ui = next
        buzz += if (next.scr == Scr.FIVEUP || next.scr == Scr.LIMIT) Buzz.END else Buzz.ASK
    }

    // ── What stands on it ─────────────────────────────────────────────────────────────────────

    private fun date() = if (p?.plain == true) "walk" else "date"
    private fun film() = if (p?.plain == true) "cinema_1" else "cinema_2"
    private fun scene(k: String): String = when (k) { "game", "read" -> k; "film" -> film(); "walk" -> "steps"; else -> "work" }
    private fun menu(k: String): String = when (k) { "keep" -> date(); "say" -> "steps"; "day" -> "plan"; "move" -> "pushups"; "night" -> "sleep"; else -> scene(k) }

    fun sheet(now: Long): Sheet {
        val p = p
        val u = ui
        return when (u.scr) {
            Scr.MENU -> RemoteModel.RING[u.v].let { k ->
                val has = Mine.has(k, p)
                val name = title(k)
                Sheet(menu(k), band = true, ring = Ring(ICONS, 36f, u.v, true), top = 116f, side = if (name.length > 12) 78f else 44f, lines = listOfNotNull(Big(name, if (name.length > 12) 40f else 46f), if (has) null else Sub(MISSING.getValue(k))), buttons = if (has) listOf(Btn(null, GO.getValue(k), "go")) else emptyList(), turns = true)
            }
            Scr.PICK -> Sheet(null, ring = Ring(p!!.games.map { "game" }, 40f, u.v), top = 112f, side = 78f, lines = listOf(Big(p.games[u.v].t, 46f, min = 2)), buttons = listOf(Btn(null, "Start", "play")), turns = true)
            Scr.ASK -> Sheet(film(), lines = listOf(Big("Film starting?", 46f), Sub("${u.film!!.t}, ${hm(u.film.at)}")), buttons = listOf(Btn("tick", "Yes, start", "yes", Look.Y), Btn("close", "Not yet", "no", Look.Q)))
            Scr.RUN -> run(running, now)
            Scr.DAY -> {
                val list = items(now)
                val x = list.getOrNull(u.v.coerceAtMost(list.size - 1)) ?: return Sheet(null, lines = listOf(Big("Nothing left", 46f)), buttons = listOf(Btn("tick", FINE, "ok", Look.Y)))
                Sheet(null, ring = Ring(list.map { if (it.event != null) "calendar" else "tasks" }, 40f, u.v), top = 112f, side = 78f, lines = listOf(Big(x.name, 46f, min = 2), Sub(about(x, now))),
                    buttons = if (x.event != null) listOf(Btn(null, MAKE, "plus")) else listOf(Btn("play", "Start", "begin", Look.Y), Btn("tick", DONE, "tick")), turns = true)
            }
            Scr.WHEN -> u.slots[u.v].let { s -> Sheet(null, ticks = 56 to (u.v + 1) * 56 / u.slots.size, top = 80f, side = 64f, lines = listOf(Sub(u.event!!.task, gap = 0f), Big(s.big.replace(", ", "\n"), 56f, gap = 20f, after = 12f), Sub(s.sub)), buttons = listOf(Btn("tick", MAKE, "whenok", Look.Y)), turns = true) }
            Scr.FIVEUP -> Sheet(null, head = true, top = 176f, lines = listOf(Big("That’s five", 46f), Sub("Carry on, or stop here?")), buttons = listOf(Btn("play", "Carry on", "carry", Look.Y), Btn("stop", "Stop here", "enough", Look.Q)))
            Scr.KEPT -> Sheet(date(), lines = listOf(Big(KEPT, 62f), Sub(hm(u.to) + if (p?.plain == true) "" else ", with Ar")), buttons = listOf(Btn("say", "Say what it was", "words", Look.Q), Btn("tick", FINE, "ok", Look.Y)))
            Scr.LIMIT -> Sheet(scene(u.clock!!.k), top = 52f, lines = listOf(Big(hm(now), 74f), Sub("You wanted to stop here")), buttons = listOf(Btn("stop", "Stop", "stop", Look.Y), Btn(null, "15 more minutes", "more", Look.Q, "+15")))
            Scr.STILL -> Sheet(null, head = true, top = 176f, lines = listOf(Big("Still ${when (u.clock!!.k) { "read" -> "reading"; "walk" -> "walking"; "film" -> "watching"; else -> "playing" }}?", 42f), Sub("Since ${hm(u.clock.from - u.clock.before)}")), buttons = listOf(Btn("tick", "Yes", "still"), Btn("close", "No", "notstill", Look.Y)))
            Scr.ENDED -> (u.clock!!.copy(pausedAt = null).ran(u.to)).let { ran -> Sheet(null, ticks = 48 to (Math.round(ran / (5.0 * MIN)).toInt() % 49), top = 92f, lines = listOf(Sub("I stopped at", gap = 0f), Big(hm(u.to), 68f, gap = 14f, after = 14f), Sub(words(ran))), buttons = listOf(Btn("tick", SAVE, "endedok", Look.Y)), turns = true) }
            Scr.PAGES -> (u.v - from()).let { n -> Sheet(null, ticks = 60 to n.coerceAtMost(60), top = 82f, lines = listOf(Sub("I’m on page", gap = 0f), Big("${u.v}", 120f, gap = 4f, after = 4f), Sub("${n + readToday()} today")), buttons = listOf(Btn("tick", SAVE, "pagesok", Look.Y)), turns = true) }
            Scr.COUNT -> {
                val had = p?.let { mine.ups(it, since(it, now)) } ?: 0
                val of = p?.ups ?: 20
                Sheet(null, ticks = 60 to u.v.coerceAtMost(60), top = 82f, lines = listOf(Sub("Push-ups", gap = 0f), Big("${u.v}", 120f, gap = 4f, after = 4f), Sub(if (u.v + had >= of) "That’s all of them" else if (had > 0) "${u.v + had} of $of today" else "of $of")), buttons = listOf(Btn("tick", "Save and go to the plank", "countok", Look.Y)), turns = true)
            }
            Scr.PLANK -> ceil((u.until - now).coerceAtLeast(0) / 1000.0).toInt().let { left -> Sheet("pushups", arc = 1f - left.toFloat() / u.len, set = true, top = 46f, lines = listOf(Big("$left", 100f), Sub("Plank. Eyes on the floor")), turns = true) }
            Scr.RATE -> Sheet(film(), top = 70f, lines = listOf(Big("How was it?", 46f), Hearts(u.v)), buttons = listOf(Btn("tick", SAVE, "rateok", Look.Y)), turns = true)
            Scr.CAME -> Sheet(null, ticks = 56 to (u.v + 1) * 56 / u.whens.size, top = 84f, lines = listOf(Sub("Hold: ${u.clock!!.t}", gap = 0f, one = true), Big("Back\n${u.whens[u.v].say}", 52f, gap = 18f, after = 12f)), buttons = listOf(Btn("tick", "Hold it", "cameok", Look.Y)), turns = true)
            Scr.HELD -> Sheet("work", lines = listOf(Big("I’ve got it", 46f), Sub(u.sub)))
            Scr.BACK -> u.held!!.let { h -> Sheet(null, head = true, top = 174f, side = 52f, lines = listOf(Big("Back into it?", 40f), Sub(h.line ?: h.t)), buttons = listOf(Btn("tick", "Get back in", "backok", Look.Y), Btn("later", "Later", "backlater", Look.Q))) }
            Scr.SAY -> Sheet(null, top = 60f, lines = listOf(Mic, Bars, Say("Listening")))
            Scr.SAYOK -> Sheet(null, ticks = 56 to (u.v + 1) * 7, top = 80f, lines = listOf(Big(u.sub, 50f), Chip(dayName(u.v, now))), buttons = listOf(Btn("tick", SAVE, "sayok", Look.Y), Btn("say", "Say it again", "again", Look.Q)), turns = true)
            Scr.NIGHT -> Sheet("sleep", top = 56f, lines = listOf(Big("Good night", 52f), Sub(if (u.heart) "This day is kept" else "Remember this day?")), buttons = listOf(Btn(if (u.heart) "keep" else "heart", "Remember this day", "heart", if (u.heart) Look.P else Look.Q), Btn("night", "Close the day", "moon", Look.Y)))
            Scr.SLEEP -> Sheet(null, off = true, top = 150f, lines = listOf(Big(hm(now), 86f), Sub("Sleep well")))
            Scr.DONE -> Sheet(u.pic, lines = listOf(Big(u.big, 58f), Sub(u.sub)), buttons = listOf(Btn("back", "Undo", "undo", Look.Q), Btn("tick", FINE, "ok", Look.Y)))
        }
    }

    private fun run(c: Clock?, now: Long): Sheet {
        if (c == null) return Sheet(null, lines = emptyList())
        val ran = c.ran(now)
        val left = c.end?.let { (it - (c.pausedAt ?: now)).coerceAtLeast(0) }
        val sub = when {
            c.paused -> "Paused"
            c.k == "film" -> "Quiet till you stop"
            c.k == "work" || c.k == "five" -> c.t
            c.limit != null -> "Stops you at ${hm(c.limit)}"
            c.k == "walk" -> WALK
            else -> c.t
        }
        return Sheet(
            scene(c.k), arc = share(c, now), set = c.limit != null, top = 52f, lines = listOf(Big(clock(c, now), 74f, tight = true), Sub(sub)),
            buttons = when (c.k) {
                "work" -> listOf(Btn("came", "Something came up", "hand", Look.Y), Btn("tick", DONE, "workdone"))
                "film", "five" -> listOf(Btn("stop", "Stop", "stop", Look.Y))
                else -> listOf(if (c.paused) Btn("play", "Go on", "pause") else Btn("pause", "Pause", "pause"), Btn("stop", "Stop", "stop", Look.Y))
            },
            turns = !c.paused && (c.k == "game" || c.k == "read"),
            say = if (left != null && c.k != "film") null else "${words(ran)}. $sub",
        )
    }
    /** "24 min" for a task, 4:12 for five minutes, 1:05 for what runs up. Over its time a task shows how long it took. */
    fun clock(c: Clock, now: Long): String {
        val t = c.pausedAt ?: now
        val left = c.end?.minus(t) ?: 0
        return when {
            c.k == "five" -> ceil(left.coerceAtLeast(0) / 1000.0).toInt().let { "${it / 60}:${"%02d".format(it % 60)}" }
            c.k == "work" && left > 0 -> "${ceil(left / MIN.toDouble()).toInt()} min"
            c.k == "work" -> words(c.ran(now))
            else -> (c.ran(now) / MIN).let { "${it / 60}:${"%02d".format(it % 60)}" }
        }
    }
    /** How much of the ring: of the round, until he wants to stop, of the film, else of the hour. */
    private fun share(c: Clock, now: Long): Float {
        val t = c.pausedAt ?: now
        val ran = c.ran(now).toFloat()
        return when {
            c.k == "work" || c.k == "five" -> ran / (c.min!! * MIN)
            c.limit != null -> (t - (c.from - c.before)).toFloat() / (c.limit - (c.from - c.before))
            c.k == "film" -> ran / ((c.min ?: RemoteModel.FILM) * MIN)
            else -> ran % HOUR / HOUR
        }.coerceIn(0f, 1f)
    }
    /** "Task, 10 min", "Task, 17:00", "Calendar, tomorrow 10:00". */
    private fun about(x: Item, now: Long): String {
        val at = x.event?.at ?: x.task?.at
        val time = at?.let {
            when (midnight(it)) { midnight(now) -> ""; midnight(now, 1) -> "tomorrow "; else -> "${day(it).dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH)} " } + hm(it)
        }
        return if (x.event != null) "Calendar, $time" else listOfNotNull("Task", time ?: x.task?.min?.let { "$it min" }).joinToString(", ")
    }

    companion object {
        private const val MIN = 60_000L
        private const val HOUR = 60 * MIN
        private const val UNDO = 10_000L
        /** As long as "Now" can be at most. */
        private const val ROUND = 20
        private const val SOMEDAY = 7
        /** These go on with what is not sent yet. */
        private val KEEPS = setOf("words", "pagesok", "rateok", "heart", "undo")
        private const val TODAY = "Today"
        private const val TOMORROW = "Tomorrow"
        private const val NOW = "Now"
        private const val SOMEDAY_WORD = "Someday"
        private const val DONE = "Done"
        private const val GOT = "Got it"
        private const val SAVED = "Saved"
        private const val KEPT = "Kept"
        private const val FINE = "Fine"
        private const val SAVE = "Save"
        private const val MAKE = "Make it a task"
        private const val COUNTS = "That counts"
        private const val WALK = "Walk"
        private const val A_FILM = "A film"
        val NAMES = mapOf("game" to "Game", "read" to "Read", "film" to "Film", "keep" to "Keep this", "say" to "Say it", "day" to "My day", "five" to "Five minutes", "walk" to "Walk", "move" to "Push-ups", "night" to "Good night")
        val GO = mapOf("game" to "Start", "read" to "Start", "film" to "Start", "keep" to "Keep", "say" to "Speak", "day" to "Open", "five" to "Start", "walk" to "Start", "move" to "Start", "night" to "Close day")
        private val MISSING = mapOf("game" to "Pick a game on your phone first", "read" to "Pick a book on your phone first", "day" to "Nothing planned", "five" to "No task for it yet")
        private val TILE = mapOf("keep" to "keep", "say" to "say", "day" to "day", "night" to "night")
        val ICONS = listOf("game", "read", "film", "keep", "say", "day", "five", "walk", "move", "night")

        private fun minutes(ms: Long): Int = Math.round(ms / MIN.toDouble()).toInt().coerceAtLeast(1)
        /** "1 h 5 min" */
        fun words(ms: Long): String = minutes(ms).let { m -> listOfNotNull(if (m >= 60) "${m / 60} h" else null, if (m % 60 > 0) "${m % 60} min" else null).joinToString(" ") }
    }
}

// ── What a screen is made of (RemoteView.kt draws it) ─────────────────────────────────────────

/** Y: the one to tap. Q: the quiet one. P: a heart. T: light. */
enum class Look { Y, Q, P, T }
/** icon null and no text: the wide button with its words. */
data class Btn(val icon: String?, val label: String, val act: String, val look: Look = Look.T, val text: String? = null)
/** wrap: it goes round. */
data class Ring(val icons: List<String>, val step: Float, val on: Int, val wrap: Boolean = false)
sealed interface Line
data class Big(val text: String, val size: Float, val gap: Float = 0f, val after: Float = 0f, /** At least so many lines high. */ val min: Int = 1, /** Numbers that change: they keep their place. */ val tight: Boolean = false) : Line
data class Sub(val text: String, val gap: Float = 8f, val one: Boolean = false) : Line
data class Say(val text: String) : Line
data class Chip(val text: String) : Line
data class Hearts(val n: Int) : Line
data object Mic : Line
data object Bars : Line
/** pic: the picture behind it, null for the world's dark colour. ticks: how many, and how many of them are lit. set: the ring in the colour of a time he set. */
data class Sheet(
    val pic: String?, val arc: Float? = null, val set: Boolean = false, val ticks: Pair<Int, Int>? = null, val ring: Ring? = null, val band: Boolean = false, val head: Boolean = false,
    val top: Float = 62f, val side: Float = 44f, val lines: List<Line>, val buttons: List<Btn> = emptyList(), /** The bezel does something here. */ val turns: Boolean = false, val off: Boolean = false, private val say: String? = null,
) {
    /** For TalkBack. */
    val said: String get() = say ?: lines.mapNotNull { when (it) { is Big -> it.text.replace('\n', ' '); is Sub -> it.text; is Say -> it.text; is Chip -> it.text; is Hearts -> "${it.n} of 5 hearts"; else -> null } }.joinToString(". ")
}
