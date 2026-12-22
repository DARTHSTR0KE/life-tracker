package com.lifetracker.app

import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.CalendarContract
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * "Also add to my phone's calendar" for a plan: opens the calendar app's new-event screen,
 * filled in. Nothing is saved until you tap Save there, and no calendar permission is needed.
 * All-day events use UTC midnights, as Android's calendar expects.
 */
@CapacitorPlugin(name = "PhoneCalendar")
class PhoneCalendarPlugin : Plugin() {
    @PluginMethod
    fun insert(call: PluginCall) {
        val begin = call.getLong("beginMs")
        val end = call.getLong("endMs")
        if (begin == null || end == null) {
            call.reject("beginMs and endMs are required")
            return
        }
        val intent = Intent(Intent.ACTION_INSERT)
            .setData(CalendarContract.Events.CONTENT_URI)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, begin)
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end)
            .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, call.getBoolean("allDay", false) ?: false)
            .putExtra(CalendarContract.Events.TITLE, call.getString("title") ?: "")
            .putExtra(CalendarContract.Events.EVENT_LOCATION, call.getString("location") ?: "")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val ret = JSObject()
        try {
            activity.startActivity(intent)
            ret.put("opened", true)
        } catch (e: ActivityNotFoundException) {
            ret.put("opened", false)
        }
        call.resolve(ret)
    }
}
