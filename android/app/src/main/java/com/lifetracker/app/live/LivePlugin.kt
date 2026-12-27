package com.lifetracker.app.live

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.json.JSONObject

/** The app's side of Live.kt (src/platform/live.ts). */
@CapacitorPlugin(name = "Live")
class LivePlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @PluginMethod
    fun setUp(call: PluginCall) {
        val url = call.getString("url")
        val key = call.getString("key")
        if (url.isNullOrBlank() || key.isNullOrBlank()) return call.reject("Not set up in this build")
        scope.launch {
            val me = Live.setUp(context, url, key)
            call.resolve(JSObject().put("id", me.id).put("hash", me.hash).put("token", me.token ?: JSONObject.NULL))
        }
    }

    @PluginMethod
    fun status(call: PluginCall) = call.resolve(JSObject().put("set", Live.hasToken(context)).put("heardAt", Live.heardAt(context)))

    @PluginMethod
    fun unsent(call: PluginCall) {
        Live.unsent(context, call.getBoolean("some", false) == true)
        call.resolve()
    }

    @PluginMethod
    fun forget(call: PluginCall) {
        scope.launch {
            Live.forget(context)
            call.resolve()
        }
    }
}
