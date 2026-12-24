package com.lifetracker.app.watch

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

/** Settings, Watch (src/platform/watch.ts). */
@CapacitorPlugin(name = "Watch")
class WatchPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @PluginMethod
    fun status(call: PluginCall) {
        scope.launch {
            val s = WatchLink.status(context)
            call.resolve(
                JSObject()
                    .put("watch", s.watch ?: JSONObject.NULL)
                    .put("near", s.near)
                    .put("app", s.app)
                    .put("face", s.state?.on ?: JSONObject.NULL)
                    .put("active", s.state?.active ?: false)
                    .put("problem", s.state?.problem ?: JSONObject.NULL)
                    // It works, but doesn't show what is new.
                    .put("old", s.state != null && s.state.knows < WatchModel.KNOWS)
                    .put("sentAt", s.sentAt)
                    .put("faces", s.faces),
            )
        }
    }

    @PluginMethod
    fun send(call: PluginCall) {
        scope.launch { call.resolve(JSObject().put("sent", WatchLink.sync(context, again = true))) }
    }
}
