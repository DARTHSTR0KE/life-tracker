package com.lifetracker.app.wear

import android.content.Context
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchPart
import java.io.File

/** What the watch keeps: the last plans from the phone, and at most two faces with their tokens. */
object Store {
    data class Kept(val name: String, val hash: String, val token: String, val file: File)

    private fun prefs(c: Context) = c.getSharedPreferences("lt-watch", Context.MODE_PRIVATE)
    private fun folder(c: Context) = File(c.filesDir, "faces").apply { mkdirs() }

    fun part(c: Context): WatchPart? = WatchModel.parse(prefs(c).getString("plans", null))
    fun plansAt(c: Context): Long = prefs(c).getLong("plansAt", 0)
    /** Whether anything is different: only then does the face have to read it again. */
    fun savePlans(c: Context, json: String): Boolean {
        if (WatchModel.parse(json) == null) return false
        val news = prefs(c).getString("plans", null) != json
        prefs(c).edit().putString("plans", json).putLong("plansAt", System.currentTimeMillis()).apply()
        return news
    }

    fun kept(c: Context): List<Kept> = WatchModel.THEMES.flatMap { t -> WatchModel.KINDS.map { t + it } }.mapNotNull { name ->
        val (hash, token) = prefs(c).getString("face-$name", null)?.split('\n')?.takeIf { it.size == 2 } ?: return@mapNotNull null
        File(folder(c), "$name.apk").takeIf { it.exists() }?.let { Kept(name, hash, token, it) }
    }

    /** `write` fills the file; it only counts once it is complete. */
    fun saveFace(c: Context, name: String, hash: String, token: String, write: (File) -> Unit) {
        val part = File(folder(c), "$name.part")
        write(part)
        check(part.renameTo(File(folder(c), "$name.apk"))) { "Could not keep the face" }
        prefs(c).edit().putString("face-$name", "$hash\n$token").apply()
    }

    fun dropFacesExcept(c: Context, names: Collection<String>) {
        for (k in kept(c)) if (k.name !in names) {
            prefs(c).edit().remove("face-${k.name}").apply()
            k.file.delete()
        }
    }

    /** The face we put on last: name and hash. */
    fun on(c: Context): Pair<String, String>? = prefs(c).getString("on", null)?.split('\n')?.takeIf { it.size == 2 }?.let { it[0] to it[1] }
    fun saveOn(c: Context, name: String, hash: String) = prefs(c).edit().putString("on", "$name\n$hash").apply()

    var Context.shownOnce: Boolean
        get() = prefs(this).getBoolean("shownOnce", false)
        set(v) = prefs(this).edit().putBoolean("shownOnce", v).apply()
    var Context.problem: String?
        get() = prefs(this).getString("problem", null)
        set(v) = prefs(this).edit().putString("problem", v).apply()
    /** How often in a row the face did not go on. */
    var Context.tries: Int
        get() = prefs(this).getInt("tries", 0)
        set(v) = prefs(this).edit().putInt("tries", v).apply()
}
