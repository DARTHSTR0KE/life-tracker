package com.lifetracker.app

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlin.concurrent.thread

/** Small things for Settings > This phone: put a widget on the home screen, open Android's page for the app, which version this is. */
@CapacitorPlugin(name = "Phone")
class PhonePlugin : Plugin() {
    /** Asks the home screen to add one of the widgets; Android shows its own small dialog. */
    @PluginMethod
    fun addWidget(call: PluginCall) {
        val receiver = when (call.getString("kind")) {
            "now" -> "DayWidgetReceiver"
            "plan" -> "DateDayWidgetReceiver"
            "habits" -> "HabitsWidgetReceiver"
            "note" -> "NoteWidgetReceiver"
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

    /** Saves a text file (a backup) where he picks. A web page can't download one inside an app. */
    @PluginMethod
    fun saveFile(call: PluginCall) {
        val pick = Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name") ?: "life-tracker.json")
        startActivityForResult(call, pick, "fileSaved")
    }

    @ActivityCallback
    private fun fileSaved(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) return call.resolve(JSObject().put("saved", false))
        val bytes = (call.getString("text") ?: "").toByteArray()
        thread {
            // Only "saved" when all of it can be read back.
            val saved = runCatching {
                context.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(bytes) }
                context.contentResolver.openInputStream(uri)!!.use { it.readBytes() }.contentEquals(bytes)
            }.getOrDefault(false)
            call.resolve(JSObject().put("saved", saved && bytes.isNotEmpty()))
        }
    }

    @PluginMethod
    fun version(call: PluginCall) {
        val info = context.packageManager.getPackageInfo(context.packageName, 0)
        call.resolve(JSObject().put("version", info.versionName ?: "").put("android", android.os.Build.VERSION.RELEASE).put("model", android.os.Build.MODEL))
    }
}
