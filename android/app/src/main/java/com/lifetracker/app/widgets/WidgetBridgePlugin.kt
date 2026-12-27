package com.lifetracker.app.widgets

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * The app's side of the widgets (src/platform/widgets.ts): it hands over the snapshot and
 * collects the Done taps, which it applies through the rules engine (src/data/widgetActions.ts).
 */
@CapacitorPlugin(name = "WidgetBridge")
class WidgetBridgePlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    companion object {
        private var running = java.lang.ref.WeakReference<WidgetBridgePlugin>(null)
        /** Something waits in the queue: the app, if it is still in memory, does it now. */
        fun tell() {
            running.get()?.notifyListeners("action", JSObject())
        }
    }

    override fun load() {
        running = java.lang.ref.WeakReference(this)
        WidgetRefreshWorker.schedule(context)
    }

    @PluginMethod
    fun saveSnapshot(call: PluginCall) {
        val json = call.getString("json")
        if (json.isNullOrBlank() || WidgetModel.parse(json) == null) {
            call.reject("A snapshot is needed")
            return
        }
        WidgetStore.saveSnapshot(context, json)
        com.lifetracker.app.live.Live.own(context)
        com.lifetracker.app.Evening.check(context)
        com.lifetracker.app.Notes.check(context)
        scope.launch {
            Widgets.updateAll(context)
            call.resolve()
            com.lifetracker.app.watch.WatchLink.soon(context)
        }
    }

    @PluginMethod
    fun pendingActions(call: PluginCall) {
        call.resolve(JSObject().put("actions", JSArray(WidgetStore.handOut(context).toString())))
    }

    @PluginMethod
    fun clearActions(call: PluginCall) {
        val ids = call.getArray("ids")?.toList<String>()?.toSet() ?: emptySet()
        WidgetStore.clear(context, ids)
        call.resolve()
    }
}
