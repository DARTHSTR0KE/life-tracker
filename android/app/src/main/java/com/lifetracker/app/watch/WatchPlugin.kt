package com.lifetracker.app.watch

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.lifetracker.app.Notes
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.json.JSONObject

/** Settings, Watch (src/platform/watch.ts). */
@CapacitorPlugin(name = "Watch")
class WatchPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    /** look: ask the watch itself, for a few seconds. */
    @PluginMethod
    fun status(call: PluginCall) {
        scope.launch {
            val s = if (call.getBoolean("look") == true) WatchLink.look(context) else WatchLink.status(context)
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
                    // Why it would not buzz now (WatchModel.whyNot).
                    .put("quiet", s.state?.quiet ?: JSONObject.NULL)
                    .put("sentAt", s.sentAt)
                    .put("faces", s.faces),
            )
        }
    }

    /** "Buzz my watch now". why: null when it buzzed; then the phone stays quiet too, unless `both`. */
    @PluginMethod
    fun test(call: PluginCall) {
        scope.launch { call.resolve(JSObject().put("why", Notes.test(context, call.getBoolean("both") == true) ?: JSONObject.NULL)) }
    }

    /** The last five, newest first (Notes.kt). */
    @PluginMethod
    fun last(call: PluginCall) = call.resolve(JSObject().put("list", JSArray(Notes.log(context).toString())))

    @PluginMethod
    fun send(call: PluginCall) {
        scope.launch { call.resolve(JSObject().put("sent", WatchLink.sync(context, again = true))) }
    }
}
