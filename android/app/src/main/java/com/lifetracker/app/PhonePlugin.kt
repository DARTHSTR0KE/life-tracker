package com.lifetracker.app

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Small things for Settings > This phone: put a widget on the home screen, open Android's page for the app, which version this is. */
@CapacitorPlugin(name = "Phone")
class PhonePlugin : Plugin() {
    /** Asks the home screen to add one of the widgets; Android shows its own small dialog. */
    @PluginMethod
    fun addWidget(call: PluginCall) {
        val receiver = when (call.getString("kind")) {
            "day" -> "DayWidgetReceiver"
            "dateday" -> "DateDayWidgetReceiver"
            "together" -> "TogetherWidgetReceiver"
            else -> return call.reject("Unknown widget")
        }
        val manager = AppWidgetManager.getInstance(context)
        val asked = manager.isRequestPinAppWidgetSupported &&
            manager.requestPinAppWidget(ComponentName(context.packageName, "com.lifetracker.app.widgets.$receiver"), null, null)
        call.resolve(JSObject().put("asked", asked))
    }

    /** Android's own page for this app: permissions and notifications. */
    @PluginMethod
    fun openAppSettings(call: PluginCall) {
        activity.startActivity(
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        call.resolve()
    }

    @PluginMethod
    fun version(call: PluginCall) {
        val info = context.packageManager.getPackageInfo(context.packageName, 0)
        call.resolve(JSObject().put("version", info.versionName ?: "").put("android", android.os.Build.VERSION.RELEASE).put("model", android.os.Build.MODEL))
    }
}
