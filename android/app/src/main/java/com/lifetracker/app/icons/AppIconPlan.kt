package com.lifetracker.app.icons

import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId

/**
 * The app works out which icon to show (src/rules/appIcon.ts) and hands over a short plan:
 * [{ fromMs, id }, ...], e.g. today's icon now, the movie-night icon from 17:00 and tomorrow's
 * icon from midnight. Here: what the phone should show from that. Pure, so it is unit tested on
 * the JVM. Ids are "vice", "vice-date", ...: the names in design/round-3/icons/phone.
 */
object AppIconPlan {
    const val DEFAULT_ID = "vice"
    private val THEMES = listOf("vice", "firstlight", "skyline")
    /**
     * The word each icon's launcher alias uses. These are the names from the first version, so a
     * phone keeps the icon it is on through an update (same map in scripts/app-icons.mjs).
     */
    private val WORDS = mapOf(
        "" to "Ring", "date" to "Date", "movie" to "Movie", "birthday" to "Bday", "milestone" to "Streak",
        "diwali" to "Diwali", "holi" to "Holi", "christmas" to "Xmas", "newyear" to "Newyear",
    )
    val IDS: List<String> = THEMES.flatMap { t -> WORDS.keys.map { if (it.isEmpty()) t else "$t-$it" } }
    private val INDIA: ZoneId = ZoneId.of("Asia/Kolkata")

    data class Entry(val fromMs: Long, val id: String)

    fun parse(json: String?): List<Entry> {
        if (json.isNullOrBlank()) return emptyList()
        return try {
            val arr = JSONObject(json).optJSONArray("entries") ?: return emptyList()
            (0 until arr.length()).mapNotNull { i ->
                val o = arr.optJSONObject(i) ?: return@mapNotNull null
                val id = o.optString("id")
                if (id in IDS) Entry(o.optLong("fromMs"), id) else null
            }.sortedBy { it.fromMs }
        } catch (e: Exception) {
            emptyList()
        }
    }

    /** The icon that should show at `nowMs`: the latest entry that has started. */
    fun target(entries: List<Entry>, nowMs: Long): String? = entries.lastOrNull { it.fromMs <= nowMs }?.id

    fun day(ms: Long): String = Instant.ofEpochMilli(ms).atZone(INDIA).toLocalDate().toString()

    /** "vice" → "….icon.RingVice", "skyline-date" → "….icon.DateSkyline". */
    fun aliasClass(packageName: String, id: String): String =
        "$packageName.icon.${WORDS.getValue(id.substringAfter('-', ""))}${id.substringBefore('-').replaceFirstChar(Char::uppercase)}"

    private fun idOf(packageName: String, alias: String): String? = IDS.firstOrNull { aliasClass(packageName, it) == alias }

    /** The everyday icon for an alias only older versions used ("CompanionSkyline" → "skyline"). */
    private fun everydayFor(alias: String?): String =
        THEMES.firstOrNull { alias?.substringAfterLast('.')?.contains(it.replaceFirstChar(Char::uppercase)) == true } ?: DEFAULT_ID

    /** Turn `enable` on first, then `disable` off, so the phone is never without an icon. */
    data class Changes(val id: String, val enable: List<String>, val disable: List<String>)

    /**
     * What to change, or null to leave things alone. `on` is every launcher alias that is on now.
     * Nothing changes while the app is open, or when an icon was already changed today; only a
     * phone with two icons, none, or one from an older version is put right at once.
     */
    fun changes(packageName: String, on: List<String>, target: String?, lastChangeDay: String?, today: String, closed: Boolean): Changes? {
        if (!closed) return null
        val current = on.singleOrNull()?.let { idOf(packageName, it) }
        if (current != null && (target == null || target == current || lastChangeDay == today)) return null
        val id = target ?: everydayFor(on.minOrNull())
        val alias = aliasClass(packageName, id)
        return Changes(id, if (alias in on) emptyList() else listOf(alias), on.filter { it != alias }.sorted())
    }
}
