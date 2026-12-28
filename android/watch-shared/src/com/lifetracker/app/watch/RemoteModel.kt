package com.lifetracker.app.watch

import org.json.JSONArray
import org.json.JSONObject

/**
 * What the watch needs to be a remote (docs/FEATURE-WATCH-INPUT.md), as the phone hands it over
 * (src/rules/remote.ts). Everything carries its time, so the watch gets by without the phone for a day.
 */
data class Span(val from: Long, val to: Long)
data class RemoteTask(val id: String, val t: String, val at: Long?, val min: Int?, /** Where he was. */ val line: String?)
/** A calendar entry; task: what a task made from it is called. */
data class RemoteEvent(val id: String, val t: String, val task: String, val at: Long, val to: Long)
/** A gap in his day. next: what ends it. eve: after work. */
data class RemoteFree(val from: Long, val to: Long, val next: String?, val eve: Boolean)
data class RemoteFilm(val id: String, val t: String, val at: Long, val min: Int)
data class Named(val id: String, val t: String)
data class RemoteBook(val id: String, val t: String, val page: Int, val of: Int?)
/** A real moment to bring something back at: lunch, stop, morning. */
data class Came(val k: String, val at: Long)
data class Guess(val from: Long, val k: String)
/** The one clock that runs, wherever it was started. k: work, five, game, read, film, walk. */
data class PhoneClock(val k: String, val run: String, val id: String, val t: String, val from: Long, val min: Int?, val limit: Long?, val paused: Boolean)
data class RemotePart(
    val guess: List<Guess>, val to: Long, val tasks: List<RemoteTask>, val events: List<RemoteEvent>, val free: List<RemoteFree>, val first: String?,
    val games: List<Named>, val book: RemoteBook?, val films: List<RemoteFilm>, val ar: List<Span>,
    val ups: Int, val plank: Int, val pages: Int, val haveDay: String, val haveUps: Int, val havePages: Int,
    val usual: Map<String, Int>, val came: List<Came>, val clock: PhoneClock?, val sleep: List<Span>, val closed: String?, val plain: Boolean,
    /** The number of its picture on the face, for what the watch starts by itself. */
    val pics: Map<String, Int>,
    /** The answers of the watch that are in his data by now. */
    val got: Set<String>,
)

object RemoteModel {
    /** The ring, in its order. */
    val RING = listOf("game", "read", "film", "keep", "say", "day", "five", "walk", "move", "night")
    /** Forgot to stop? After so many minutes it asks (src/rules/remote.ts FORGOT); a film: its length and a bit. */
    const val FILM = 150
    private val FORGOT = mapOf("game" to 180, "read" to 120, "walk" to 120)
    const val AGAIN = 60
    private const val MIN = 60_000L

    fun parse(o: JSONObject?): RemotePart? {
        if (o == null) return null
        fun <T> list(a: JSONArray?, f: (JSONObject) -> T): List<T> = if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let(f) }
        fun JSONObject.long(k: String): Long? = if (isNull(k)) null else optLong(k)
        fun JSONObject.int(k: String): Int? = if (isNull(k)) null else optInt(k)
        fun JSONObject.text(k: String): String? = if (isNull(k)) null else optString(k).takeIf { it.isNotEmpty() }
        fun ints(m: JSONObject?): Map<String, Int> = m?.keys()?.asSequence()?.associateWith { m.optInt(it) } ?: emptyMap()
        val goal = o.optJSONObject("goal") ?: JSONObject()
        val have = o.optJSONObject("have") ?: JSONObject()
        return RemotePart(
            guess = list(o.optJSONArray("guess")) { Guess(it.optLong("from"), it.optString("k")) }.filter { it.k in RING }.sortedBy { it.from },
            to = o.optLong("to"),
            tasks = list(o.optJSONArray("tasks")) { RemoteTask(it.optString("id"), it.optString("t"), it.long("at"), it.int("min"), it.text("line")) },
            events = list(o.optJSONArray("events")) { RemoteEvent(it.optString("id"), it.optString("t"), it.optString("as"), it.optLong("at"), it.optLong("to")) },
            free = list(o.optJSONArray("free")) { RemoteFree(it.optLong("from"), it.optLong("to"), it.text("next"), it.optBoolean("eve")) },
            first = o.text("first"),
            games = list(o.optJSONArray("games")) { Named(it.optString("id"), it.optString("t")) },
            book = o.optJSONObject("book")?.let { RemoteBook(it.optString("id"), it.optString("t"), it.optInt("page"), it.int("of")) },
            films = list(o.optJSONArray("films")) { RemoteFilm(it.optString("id"), it.optString("t"), it.optLong("at"), it.optInt("min", FILM)) },
            ar = list(o.optJSONArray("ar")) { Span(it.optLong("from"), it.optLong("to")) },
            ups = goal.optInt("ups", 20), plank = goal.optInt("plank", 60), pages = goal.optInt("pages", 10),
            haveDay = have.optString("day"), haveUps = have.optInt("ups"), havePages = have.optInt("pages"),
            usual = ints(o.optJSONObject("usual")),
            came = list(o.optJSONArray("came")) { Came(it.optString("k"), it.optLong("at")) }.sortedBy { it.at },
            clock = o.optJSONObject("clock")?.let { PhoneClock(it.optString("k"), it.optString("run"), it.optString("id"), it.optString("t"), it.optLong("from"), it.int("min"), it.long("limit"), it.optBoolean("paused")) },
            sleep = list(o.optJSONArray("sleep")) { Span(it.optLong("from"), it.optLong("to")) }.sortedBy { it.from },
            closed = o.text("closed"),
            plain = o.optBoolean("plain"),
            pics = ints(o.optJSONObject("pics")),
            got = o.optJSONArray("got")?.let { a -> (0 until a.length()).map { a.optString(it) }.toSet() } ?: emptySet(),
        )
    }

    /** What stands on top of the ring at a moment. Past the end of what is known: his day. */
    fun guessAt(p: RemotePart, now: Long): String = if (now >= p.to) "day" else p.guess.lastOrNull { it.from <= now }?.k ?: "day"

    /** After how long it asks whether he forgot to stop; null: never by itself (a task has its own question). */
    fun forgotAfter(k: String, min: Int?): Long? = (if (k == "film") (min ?: FILM) + 30 else FORGOT[k])?.let { it * MIN }
    /** The film that starts now: twenty minutes before it until a quarter of an hour after. */
    fun filmNow(p: RemotePart, now: Long): RemoteFilm? = p.films.firstOrNull { now >= it.at - 20 * MIN && now < it.at + 15 * MIN }
    /** The night a moment lies in, or the next one. */
    fun night(p: RemotePart, now: Long): Span? = p.sleep.firstOrNull { it.to > now }

    /** The phone's pictures, with one of the watch's own from `from` until `to`. By day or at night stays as the phone says. */
    fun withPicture(now: List<NowFrom>, n: Int, from: Long, to: Long): List<NowFrom> {
        if (n <= 0 || to <= from || now.isEmpty()) return now
        val first = now.lastOrNull { it.from <= from } ?: now.first()
        val last = now.lastOrNull { it.from <= to } ?: first
        return (now.filter { it.from < from } + first.copy(from = from, n = n) + now.filter { it.from in (from + 1) until to }.map { it.copy(n = n) } + last.copy(from = to) + now.filter { it.from > to })
    }
}
