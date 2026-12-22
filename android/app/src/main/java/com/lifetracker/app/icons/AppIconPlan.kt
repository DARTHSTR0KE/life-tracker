package com.lifetracker.app.icons

import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId

/**
 * The app works out which icon to show (src/rules/appIcon.ts) and hands over a short plan:
 * [{ fromMs, id }, ...], e.g. today's icon now, the movie-night icon from 17:00 and tomorrow's
 * icon from midnight. Pure, so it is unit tested on the JVM.
 */
object AppIconPlan {
    const val DEFAULT_ID = "ring-vice"
    private val OCCASIONS = setOf("date", "couple", "movie", "bday", "friend", "anniv", "streak", "diwali", "holi", "xmas", "newyear")
    private val INDIA: ZoneId = ZoneId.of("Asia/Kolkata")
    private val ID = Regex("^[a-z]+-(vice|firstlight|skyline|frontier)(-\\d{4})?$")

    data class Entry(val fromMs: Long, val id: String)

    fun parse(json: String?): List<Entry> {
        if (json.isNullOrBlank()) return emptyList()
        return try {
            val arr = JSONObject(json).optJSONArray("entries") ?: return emptyList()
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                val id = o.optString("id")
                if (ID.matches(id)) Entry(o.optLong("fromMs"), id) else null
            }.sortedBy { it.fromMs }
        } catch (e: Exception) {
            emptyList()
        }
    }

    /** The icon that should show at `nowMs`: the latest entry that has started. */
    fun target(entries: List<Entry>, nowMs: Long): String? = entries.lastOrNull { it.fromMs <= nowMs }?.id

    fun isOccasion(id: String) = id.substringBefore('-') in OCCASIONS

    fun day(ms: Long): String = Instant.ofEpochMilli(ms).atZone(INDIA).toLocalDate().toString()

    /**
     * Switch only when the app is not in front, and at most once a day; a switch to an occasion
     * icon (movie night from 17:00) may be the day's second.
     */
    fun shouldSwitch(current: String, target: String?, lastSwitchDay: String?, today: String, foreground: Boolean): Boolean {
        if (foreground || target == null || target == current) return false
        return lastSwitchDay != today || isOccasion(target)
    }

    /** "ring-vice" → "com.lifetracker.app.icon.RingVice" (the aliases npm run icons:art writes). */
    /** "newyear-vice-2028" → "com.lifetracker.app.icon.NewyearVice2028". */
    fun aliasClass(packageName: String, id: String): String =
        "$packageName.icon." + id.split('-').joinToString("") { it.replaceFirstChar(Char::uppercase) }

    data class Changes(val enable: List<String>, val disable: List<String>)

    /**
     * One fixed icon for now (the Vice Nights everyday ring). Given each launcher alias and
     * whether it is on, the changes that leave exactly the default on. Turn `enable` on first,
     * then `disable` off, so the phone never shows two icons for long or none at all.
     */
    fun backToDefault(packageName: String, enabled: Map<String, Boolean>): Changes {
        val default = aliasClass(packageName, DEFAULT_ID)
        val enable = if (enabled[default] == true) emptyList() else listOf(default)
        val disable = enabled.filter { (name, on) -> on && name != default }.keys.sorted()
        return Changes(enable, disable)
    }
}
