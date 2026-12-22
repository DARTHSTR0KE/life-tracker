package com.lifetracker.app.icons

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

/** Enables one launcher alias and disables the rest (DONT_KILL_APP), following the saved plan. */
object AppIconSwitcher {
    private const val PREFS = "lt-appicon"
    private const val PLAN = "plan"
    private const val CURRENT = "current"
    private const val LAST_DAY = "lastSwitchDay"

    /** True while an activity of the app is on screen (MainActivity onResume/onPause). */
    @Volatile var foreground = false

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun savePlan(c: Context, json: String) = prefs(c).edit().putString(PLAN, json).apply()

    fun current(c: Context): String = prefs(c).getString(CURRENT, null) ?: AppIconPlan.DEFAULT_ID

    /** Apply the plan if it's time. Safe to call from the worker and from onStop. Returns the switched-to id. */
    @Synchronized
    fun applyIfDue(c: Context, nowMs: Long = System.currentTimeMillis()): String? {
        val p = prefs(c)
        val target = AppIconPlan.target(AppIconPlan.parse(p.getString(PLAN, null)), nowMs)
        val today = AppIconPlan.day(nowMs)
        if (!AppIconPlan.shouldSwitch(current(c), target, p.getString(LAST_DAY, null), today, foreground)) return null
        if (!switchTo(c, target!!)) return null
        p.edit().putString(CURRENT, target).putString(LAST_DAY, today).apply()
        return target
    }

    private fun switchTo(c: Context, id: String): Boolean {
        val pm = c.packageManager
        val wanted = ComponentName(c, AppIconPlan.aliasClass(c.packageName, id))
        return try {
            // Turn the new one on first, so there is never a moment with no launcher entry.
            pm.setComponentEnabledSetting(wanted, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
            val info = pm.getPackageInfo(c.packageName, PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS)
            for (a in info.activities.orEmpty()) {
                if (a.targetActivity == null || !a.name.startsWith("${c.packageName}.icon.") || a.name == wanted.className) continue
                pm.setComponentEnabledSetting(ComponentName(c, a.name), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
            }
            true
        } catch (e: Exception) {
            false
        }
    }
}
