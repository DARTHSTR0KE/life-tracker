package com.lifetracker.app

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.ContentUris
import android.content.Intent
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * The phone's calendars for the web app (src/platform/calendar.ts). See PhoneCalendars for what is
 * read and written. "insert" needs no permission: it opens the calendar app's new-event screen,
 * filled in, and nothing is saved until you tap Save there.
 */
@CapacitorPlugin(
    name = "PhoneCalendar",
    permissions = [Permission(strings = [Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR], alias = "calendar")],
)
class PhoneCalendarPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var watching: ContentObserver? = null
    private val main = Handler(Looper.getMainLooper())
    private val tell = Runnable { notifyListeners("changed", JSObject()) }

    private fun state(): JSObject {
        val asked = getPermissionState("calendar")
        return JSObject()
            .put("read", PhoneCalendars.canRead(context))
            .put("write", PhoneCalendars.canWrite(context))
            // Android won't ask again: only its own page for the app can.
            .put("denied", asked == PermissionState.DENIED)
    }

    /** Hears about every change in the phone's calendars, from any app, while this one is open. */
    private fun watch() {
        if (watching != null || !PhoneCalendars.canRead(context)) return
        val o = object : ContentObserver(main) {
            override fun onChange(selfChange: Boolean) {
                main.removeCallbacks(tell)
                main.postDelayed(tell, 1500)
            }
        }
        context.contentResolver.registerContentObserver(CalendarContract.CONTENT_URI, true, o)
        watching = o
    }

    override fun handleOnDestroy() {
        watching?.let { context.contentResolver.unregisterContentObserver(it) }
        watching = null
        main.removeCallbacks(tell)
    }

    @PluginMethod
    fun access(call: PluginCall) {
        watch()
        call.resolve(state())
    }

    @PluginMethod
    fun ask(call: PluginCall) {
        if (PhoneCalendars.canRead(context) && PhoneCalendars.canWrite(context)) call.resolve(state())
        else requestPermissionForAlias("calendar", call, "asked")
    }

    @PermissionCallback
    private fun asked(call: PluginCall) {
        watch()
        call.resolve(state())
    }

    /** Off the main thread; an answer always comes. */
    private fun work(call: PluginCall, f: () -> JSObject) {
        scope.launch {
            try {
                call.resolve(f())
            } catch (e: Exception) {
                call.reject(e.message ?: e.javaClass.simpleName)
            }
        }
    }

    @PluginMethod
    fun calendars(call: PluginCall) = work(call) { JSObject().put("calendars", PhoneCalendars.list(context)) }

    @PluginMethod
    fun events(call: PluginCall) = work(call) {
        val ids = (call.getArray("calendars") ?: JSArray()).toList<Any>().mapNotNull { it.toString().toLongOrNull() }
        JSObject().put("events", PhoneCalendars.events(context, ids, call.getLong("from")!!, call.getLong("to")!!))
    }

    @PluginMethod
    fun own(call: PluginCall) = work(call) { JSObject().put("events", PhoneCalendars.own(context)) }

    @PluginMethod
    fun save(call: PluginCall) = work(call) {
        val plan = call.getString("plan")!!
        val title = call.getString("title") ?: ""
        val place = call.getString("place") ?: ""
        val begin = call.getLong("begin")!!
        val end = call.getLong("end")!!
        val allDay = call.getBoolean("allDay", false)!!
        val weekly = call.getBoolean("weekly", false)!!
        val event = call.getString("event")
        val id = if (event == null) PhoneCalendars.insert(context, call.getString("calendar")!!.toLong(), plan, title, place, begin, end, allDay, weekly)
        else if (PhoneCalendars.update(context, event.toLong(), plan, title, place, begin, end, allDay, weekly)) event else null
        JSObject().put("id", id ?: org.json.JSONObject.NULL)
    }

    @PluginMethod
    fun remove(call: PluginCall) = work(call) { JSObject().put("removed", PhoneCalendars.remove(context, call.getString("event")!!.toLong(), call.getString("plan")!!)) }

    private fun start(call: PluginCall, intent: Intent) {
        val opened = try {
            activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (e: ActivityNotFoundException) {
            false
        }
        call.resolve(JSObject().put("opened", opened))
    }

    /** "Open in Calendar": the calendar app shows this time of the event. */
    @PluginMethod
    fun open(call: PluginCall) {
        val event = call.getString("event")?.toLongOrNull() ?: return call.reject("event is required")
        start(
            call,
            Intent(Intent.ACTION_VIEW).setData(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, event))
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, call.getLong("begin") ?: 0L)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, call.getLong("end") ?: 0L),
        )
    }

    /** The calendar app's new-event screen, filled in. All-day events use UTC midnights. */
    @PluginMethod
    fun insert(call: PluginCall) {
        val begin = call.getLong("beginMs")
        val end = call.getLong("endMs")
        if (begin == null || end == null) return call.reject("beginMs and endMs are required")
        start(
            call,
            Intent(Intent.ACTION_INSERT)
                .setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, begin)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end)
                .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, call.getBoolean("allDay", false) ?: false)
                .putExtra(CalendarContract.Events.TITLE, call.getString("title") ?: "")
                .putExtra(CalendarContract.Events.EVENT_LOCATION, call.getString("location") ?: ""),
        )
    }
}
