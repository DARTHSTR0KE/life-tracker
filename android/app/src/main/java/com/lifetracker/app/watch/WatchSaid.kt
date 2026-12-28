package com.lifetracker.app.watch

import org.json.JSONObject

/**
 * What the watch's remote says (docs/FEATURE-WATCH-INPUT.md § 11): "r:" and the answer. The app does what it
 * says; here is only what the phone has to know before the app reads it.
 */
object WatchSaid {
    private const val REMOTE = "r:"
    private const val MIN = 60_000L
    /** The film that keeps the phone still, or his night, and until when. */
    data class Still(val run: String, val until: Long)
    private const val NIGHT = "night"

    fun of(target: String): JSONObject? = if (!target.startsWith(REMOTE)) null else try { JSONObject(target.removePrefix(REMOTE)) } catch (e: Exception) { null }
    /** The task that is done with it: gone from the widgets at once. */
    fun done(target: String): String? = of(target)?.takeIf { it.optString("a") == "done" }?.optString("id")?.takeIf { it.isNotEmpty() }
    /** The task he does something about: what the phone says about it goes. */
    fun about(target: String): String {
        if (!target.startsWith(REMOTE)) return target.substringAfter(':', "")
        val o = of(target) ?: return ""
        return if (o.optString("a") in setOf("done", "hold") || o.optString("a") == "start" && o.optString("k") in setOf("work", "five")) o.optString("id") else ""
    }
    /** While a film runs, and from Good night until he wakes, nothing buzzes (§ 6). wake: when that is. */
    fun still(was: Still?, target: String, ts: Long, wake: Long?): Still? {
        val o = of(target) ?: return was
        return when (o.optString("a")) {
            "start" -> if (o.optString("k") == "film") Still(o.optString("run"), o.optLong("from", ts) + ((if (o.isNull("min")) RemoteModel.FILM else o.optInt("min")) + 30) * MIN) else null
            "pause", "stop" -> was?.takeIf { it.run != o.optString("run") }
            NIGHT -> wake?.takeIf { it > ts }?.let { Still(NIGHT, it) }
            else -> was
        }
    }
}
