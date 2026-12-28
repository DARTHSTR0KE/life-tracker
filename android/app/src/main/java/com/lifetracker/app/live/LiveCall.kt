package com.lifetracker.app.live

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** Asks one of the functions in his account (supabase/functions/live and answer), as this phone. */
class LiveCall(private val url: String, private val appKey: String, private val id: String, private val key: String) {
    /** status 0: no internet, or no answer. */
    data class Said(val status: Int, val body: JSONObject)

    fun post(function: String, body: JSONObject): Said = try {
        val c = URL("${url.trimEnd('/')}/functions/v1/$function").openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"
            c.connectTimeout = 10_000
            c.readTimeout = 20_000
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json")
            c.setRequestProperty("apikey", appKey)
            c.setRequestProperty("x-device", id)
            c.setRequestProperty("x-key", key)
            c.outputStream.use { it.write(body.toString().toByteArray()) }
            val status = c.responseCode
            val text = (if (status in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            Said(status, try { JSONObject(text) } catch (e: Exception) { JSONObject() })
        } finally {
            c.disconnect()
        }
    } catch (e: Exception) {
        Said(0, JSONObject())
    }
}
