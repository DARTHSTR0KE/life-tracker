package com.lifetracker.app.icons

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** JS: AppIcon.setPlan({ entries: [{ fromMs, id }] }), AppIcon.current(). Switching happens later, never while the app is open. */
@CapacitorPlugin(name = "AppIcon")
class AppIconPlugin : Plugin() {
    @PluginMethod
    fun setPlan(call: PluginCall) {
        val entries = call.getArray("entries") ?: return call.reject("entries missing")
        val json = JSObject().put("entries", entries).toString()
        AppIconSwitcher.savePlan(context, json)
        call.resolve()
    }

    @PluginMethod
    fun current(call: PluginCall) {
        call.resolve(JSObject().put("id", AppIconSwitcher.current(context)))
    }
}
