package com.lifetracker.app.icons

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** JS: AppIcon.current(). Icon switching is off for now (one fixed icon); setPlan is ignored. */
@CapacitorPlugin(name = "AppIcon")
class AppIconPlugin : Plugin() {
    @PluginMethod
    fun setPlan(call: PluginCall) {
        call.resolve()
    }

    @PluginMethod
    fun current(call: PluginCall) {
        call.resolve(JSObject().put("id", AppIconSwitcher.current(context)))
    }
}
