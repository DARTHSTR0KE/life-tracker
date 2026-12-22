package com.lifetracker.app.icons

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

/**
 * One fixed app icon for now: the Vice Nights everyday ring. Icon switching is off.
 * Phones that were on another icon (from the earlier switching) are moved back to the default
 * while the app is closed, turning the default on before the others go off.
 */
object AppIconSwitcher {
    private const val PREFS = "lt-appicon"

    /** True while an activity of the app is on screen (MainActivity onResume/onPause). */
    @Volatile var foreground = false

    fun current(c: Context): String = AppIconPlan.DEFAULT_ID

    /** Safe to call from the worker and from onStop. Returns true when something changed. */
    @Synchronized
    fun ensureDefault(c: Context): Boolean {
        if (foreground) return false
        val pm = c.packageManager
        return try {
            val info = pm.getPackageInfo(c.packageName, PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS)
            val aliases = info.activities.orEmpty()
                .filter { it.targetActivity != null && it.name.startsWith("${c.packageName}.icon.") }
                .associate { a ->
                    val state = pm.getComponentEnabledSetting(ComponentName(c, a.name))
                    val on = when (state) {
                        PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
                        PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> a.enabled
                        else -> false
                    }
                    a.name to on
                }
            val changes = AppIconPlan.backToDefault(c.packageName, aliases)
            for (name in changes.enable) {
                pm.setComponentEnabledSetting(ComponentName(c, name), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
            }
            for (name in changes.disable) {
                pm.setComponentEnabledSetting(ComponentName(c, name), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
            }
            // The old plan is no longer used.
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
            changes.enable.isNotEmpty() || changes.disable.isNotEmpty()
        } catch (e: Exception) {
            false
        }
    }
}
