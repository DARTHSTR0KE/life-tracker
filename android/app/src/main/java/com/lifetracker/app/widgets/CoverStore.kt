package com.lifetracker.app.widgets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Small local copies of the book and game covers for the widgets (a widget can't load a web
 * image). The app's snapshot names each cover's file (cover-<hash>.png) and where to get it;
 * missing ones are downloaded here, shrunk to 160 px wide, and old ones are removed.
 */
object CoverStore {
    const val DIR = "covers"
    private const val WIDTH = 160

    /** Downloads any missing covers in the snapshot. Returns true when one was added. */
    suspend fun ensure(context: Context, s: Snapshot?): Boolean = withContext(Dispatchers.IO) {
        if (s == null) return@withContext false
        val dir = File(context.filesDir, DIR).apply { mkdirs() }
        val wanted = listOfNotNull(s.book, s.game).filter { it.cover != null && it.coverUrl != null }
        var added = false
        for (m in wanted) {
            val file = File(dir, m.cover!!)
            if (file.exists()) continue
            if (download(m.coverUrl!!, file)) added = true
        }
        // Keep only the covers in use.
        val keep = wanted.mapNotNull { it.cover }.toSet()
        dir.listFiles()?.forEach { if (it.name !in keep) it.delete() }
        added
    }

    private fun download(url: String, file: File): Boolean {
        var conn: HttpURLConnection? = null
        return try {
            conn = (URL(url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 10_000
                readTimeout = 15_000
                instanceFollowRedirects = true
            }
            if (conn.responseCode !in 200..299) return false
            val bytes = conn.inputStream.use { it.readBytes() }
            val src = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return false
            val h = (src.height.toFloat() * WIDTH / src.width).toInt().coerceAtLeast(1)
            val small = Bitmap.createScaledBitmap(src, WIDTH, h, true)
            val tmp = File(file.parentFile, "${file.name}.tmp")
            tmp.outputStream().use { small.compress(Bitmap.CompressFormat.PNG, 100, it) }
            tmp.renameTo(file)
        } catch (e: Exception) {
            false
        } finally {
            conn?.disconnect()
        }
    }
}
