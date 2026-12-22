package com.lifetracker.app.icons

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** JS: AppIcon.setPlan({ entries }) and AppIcon.current(). The switch itself waits until the app is closed. */
@CapacitorPlugin(name = "AppIcon")
class AppIconPlugin : Plugin() {
    @PluginMethod
    fun setPlan(call: PluginCall) {
        AppIconSwitcher.savePlan(context, call.data.toString())
        call.resolve()
    }

    @PluginMethod
    fun current(call: PluginCall) {
        call.resolve(JSObject().put("alias", AppIconSwitcher.enabledAliases(context).firstOrNull()))
    }
}
