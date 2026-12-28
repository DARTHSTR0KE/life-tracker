package com.lifetracker.app.live

import com.lifetracker.app.watch.WatchSaid
import com.lifetracker.app.widgets.WidgetModel
import org.json.JSONArray
import org.json.JSONObject

/**
 * "The phone hears the laptop while its app is closed" (docs/FEATURE-ROUND-3.md § 12), the part without
 * Android: which answers go out and when, and how what the laptop made is put over what is here.
 */
object LiveModel {
    /** The app has these and is at it: they are not sent meanwhile. */
    const val HOLD = 60_000L
    private const val MIN = 60_000L
    private const val GOT = 120
    private const val MOST = 50

    private fun objects(a: JSONArray?): List<JSONObject> = if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it) }
    private fun strings(a: JSONArray?): List<String> = if (a == null) emptyList() else (0 until a.length()).map { a.optString(it) }

    // ── The answers ───────────────────────────────────────────────────────────────────────────
    // Each is done once. The app does its own at once; one that was sent (or may have been) it first asks for.

    /** The app takes them now. */
    fun handOut(queue: JSONArray, now: Long): JSONArray = queue.also { objects(it).filter { a -> !a.optBoolean("sent") }.forEach { a -> a.put("handed", now) } }
    /** The ones to send, marked before they go: when the line breaks nobody knows whether they arrived. */
    fun toSend(queue: JSONArray, now: Long): List<JSONObject> = objects(queue).filter { !it.optBoolean("posted") && (it.optBoolean("sent") || now - it.optLong("handed") > HOLD) }.take(MOST).onEach { it.put("sent", true) }
    fun posted(queue: JSONArray, ids: Set<String>): JSONArray = queue.also { objects(it).filter { a -> a.optString("id") in ids }.forEach { a -> a.put("posted", true) } }
    fun postedIds(queue: JSONArray): List<String> = objects(queue).filter { it.optBoolean("posted") }.map { it.optString("id") }.take(MOST)
    /** What the function `answer` reads. */
    fun answers(list: List<JSONObject>): JSONObject = JSONObject().put("answers", JSONArray(list.map { JSONObject().put("id", it.optString("id")).put("ts", it.optLong("ts")).put("act", JSONObject().put("type", it.optString("type")).put("target", it.optString("target")).put("day", it.optString("day"))) }))
    /** The watch's own names of the answers with these ids: it holds each until it hears that it was done. */
    fun watchNames(queue: JSONArray, ids: Set<String>): List<String> = objects(queue).filter { it.optString("id") in ids }.mapNotNull { WatchSaid.of(it.optString("target"))?.optString("i")?.takeIf { i -> i.isNotEmpty() } }

    // ── What the laptop made ──────────────────────────────────────────────────────────────────

    fun onlyMine(json: String?): Boolean = try { JSONObject(json ?: "{}").optBoolean("onlyMine") } catch (e: Exception) { false }
    fun got(json: String?): List<String> = try { strings(JSONObject(json ?: "{}").optJSONObject("watch")?.optJSONObject("remote")?.optJSONArray("got")) } catch (e: Exception) { emptyList() }
    /** The watch part. The laptop knows only the answers it did itself. */
    fun withGot(json: String, more: List<String>): String {
        if (more.isEmpty()) return json
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        val remote = o.optJSONObject("remote") ?: return json
        val all = (more + strings(remote.optJSONArray("got"))).distinct().takeLast(GOT)
        if (all == strings(remote.optJSONArray("got"))) return json
        remote.put("got", JSONArray(all))
        return o.toString()
    }
    /** Theirs, with what only this phone knows: more steps, and the taps nobody has done yet. Null: not readable, keep what is here. */
    fun over(theirs: String, own: String?, queue: JSONArray, now: Long): String? {
        val s = WidgetModel.parse(theirs) ?: return null
        var out = theirs
        val here = try { JSONObject(own ?: "{}") } catch (e: Exception) { JSONObject() }
        if (here.optString("day") == s.day) out = WidgetModel.withSteps(out, here.optLong("steps"), s.day)
        for (a in objects(queue)) {
            val target = a.optString("target")
            out = when (a.optString("type")) {
                "task_done" -> WidgetModel.markDone(out, "task", target, now)
                "habit_done" -> if (a.optString("day") == s.day) WidgetModel.markDone(out, "habit", target, now) else out
                "note" -> when {
                    target.startsWith("hour:") -> WidgetModel.moveHour(out, target.removePrefix("hour:"))
                    target.startsWith("there:") -> WidgetModel.markDone(out, "meeting", target.removePrefix("there:"), now)
                    else -> (if (target.startsWith("done:")) target.removePrefix("done:") else WatchSaid.done(target))?.let { WidgetModel.markDone(out, "task", it, now) } ?: out
                }
                else -> out
            }
        }
        return out
    }

    // ── The clock that runs ───────────────────────────────────────────────────────────────────

    /** task: empty for his book. */
    data class Clock(val task: String, val title: String, val from: Long, val min: Int) {
        val end: Long get() = from + min * MIN
        /** He goes on after the end: so long the card counts up. src/app/useNotes.ts sends it as long. */
        val gone: Long get() = end + OVER * MIN
    }
    const val OVER = 60
    /** What the snapshot says, and what he did on the phone or the watch since: one that ends, or one that starts. */
    fun clock(json: String?, queue: JSONArray, now: Long): Clock? {
        val o = try { JSONObject(json ?: return null) } catch (e: Exception) { return null }
        if (!o.optBoolean("clockCard", true)) return null
        val watch = o.optJSONObject("watch") ?: return null
        val titles = objects(watch.optJSONObject("remote")?.optJSONArray("tasks")).associate { it.optString("id") to it.optString("t") }
        fun round(id: String, min: Int, ts: Long) = titles[id]?.let { Clock(id, it, ts, min) }
        var c = watch.optJSONObject("clock")?.let { Clock(it.optString("id"), it.optString("line"), it.optLong("from"), it.optInt("min")) }
        for (a in objects(queue).sortedBy { it.optLong("ts") }) {
            val ts = a.optLong("ts")
            if (ts < (c?.from ?: 0)) continue
            val target = a.optString("target")
            val id = target.substringAfter(':', "")
            val r = WatchSaid.of(target)
            c = when {
                a.optString("type") == "timer_stop" -> null
                a.optString("type") == "task_done" -> c?.takeIf { it.task != target }
                a.optString("type") != "note" -> c
                r != null -> when (r.optString("a")) {
                    "start" -> if (r.optString("k") in setOf("work", "five")) round(r.optString("id"), if (r.isNull("min")) 20 else r.optInt("min", 20), r.optLong("from", ts)) else null
                    "pause", "stop", "night" -> null
                    "done", "hold" -> c?.takeIf { it.task != r.optString("id") }
                    else -> c
                }
                target.startsWith("done:") || target.startsWith("later:") || target.startsWith("tomorrow:") -> c?.takeIf { it.task != id }
                (target.startsWith("good:") || target.startsWith("start:")) && id.isNotEmpty() -> round(id, watch.optInt("round", 20), ts)
                target.startsWith("two:") -> round(id, 2, ts)
                target.startsWith("more:") -> round(id, 15, ts)
                else -> c
            }
        }
        return c?.takeIf { it.min > 0 && now >= it.from - MIN && now < it.gone }
    }
}
