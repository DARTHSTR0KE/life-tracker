package com.lifetracker.app

import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.app.AlarmManager
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.annotation.RequiresApi
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject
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

    /**
     * Whether Android lets the app work while it is closed. free: it never stops it. blocked: he (or the
     * phone, after weeks) told it to: then nothing comes in at all.
     */
    @PluginMethod
    fun background(call: PluginCall) {
        val free = context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)
        val blocked = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && context.getSystemService(ActivityManager::class.java).isBackgroundRestricted
        call.resolve(JSObject().put("free", free && !blocked).put("blocked", blocked))
    }

    /** Android's own question, or its page for the app, where "Battery" is. */
    @SuppressLint("BatteryLife") // His own phone, and only when he taps it.
    @PluginMethod
    fun openBackground(call: PluginCall) {
        val app = Uri.fromParts("package", context.packageName, null)
        val free = context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)
        val blocked = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && context.getSystemService(ActivityManager::class.java).isBackgroundRestricted
        val page = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app)
        try {
            activity.startActivity(if (free || blocked) page else Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app))
        } catch (e: ActivityNotFoundException) {
            activity.startActivity(page)
        }
        call.resolve()
    }

    /** What decides whether a reminder reaches him (docs/FEATURE-ROUND-4.md § 13). live: null when this Android has no live updates. */
    @PluginMethod
    fun reach(call: PluginCall) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        call.resolve(
            JSObject()
                .put("notes", Notes.mayShow(context))
                .put("exact", Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms())
                .put("free", context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName) && !(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && context.getSystemService(ActivityManager::class.java).isBackgroundRestricted))
                .put("samsung", Build.MANUFACTURER.equals("samsung", ignoreCase = true))
                .put("live", if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA) ClockCard.live(context) else JSONObject.NULL),
        )
    }

    /** The page of Android (or Samsung) where one of them is set. */
    @PluginMethod
    fun openReach(call: PluginCall) {
        val app = Uri.fromParts("package", context.packageName, null)
        val page = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app)
        val to = when (call.getString("what")) {
            "exact" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app) else page
            "live" -> Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            // developer.samsung.com/mobile/app-management.html: 2 is "Never sleeping apps".
            "samsung" -> Intent("com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY").setPackage("com.samsung.android.lool").putExtra("activity_type", 2)
            else -> page
        }
        try {
            activity.startActivity(to)
        } catch (e: ActivityNotFoundException) {
            activity.startActivity(page)
        } catch (e: SecurityException) {
            activity.startActivity(page)
        }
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

    /** Puts a picture into the gallery. Before Android 10 that needs a permission: there he picks the place. */
    @PluginMethod
    fun savePicture(call: PluginCall) {
        val name = call.getString("name") ?: "life-tracker.png"
        val bytes = Base64.decode(call.getString("data") ?: "", Base64.DEFAULT)
        if (bytes.isEmpty()) return call.resolve(JSObject().put("saved", false))
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            val pick = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/png").putExtra(Intent.EXTRA_TITLE, name)
            return startActivityForResult(call, pick, "pictureSaved")
        }
        thread { call.resolve(JSObject().put("saved", toGallery(name, bytes))) }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun toGallery(name: String, bytes: ByteArray): Boolean {
        val about = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, name)
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Life Tracker")
            // Nobody sees it before all of it is there.
            put(MediaStore.Images.Media.IS_PENDING, 1)
        }
        val files = context.contentResolver
        val uri = runCatching { files.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), about) }.getOrNull() ?: return false
        return runCatching {
            files.openOutputStream(uri)!!.use { it.write(bytes) }
            files.update(uri, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null) == 1
        }.getOrDefault(false).also { if (!it) runCatching { files.delete(uri, null, null) } }
    }

    @ActivityCallback
    private fun pictureSaved(call: PluginCall?, result: ActivityResult) {
        if (call != null) write(call, result, Base64.decode(call.getString("data") ?: "", Base64.DEFAULT))
    }

    @ActivityCallback
    private fun fileSaved(call: PluginCall?, result: ActivityResult) {
        if (call != null) write(call, result, (call.getString("text") ?: "").toByteArray())
    }

    /** Writes it to the place he picked. */
    private fun write(call: PluginCall, result: ActivityResult, bytes: ByteArray) {
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) return call.resolve(JSObject().put("saved", false))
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
        call.resolve(JSObject().put("version", info.versionName ?: "").put("android", Build.VERSION.RELEASE).put("model", Build.MODEL))
    }
}
