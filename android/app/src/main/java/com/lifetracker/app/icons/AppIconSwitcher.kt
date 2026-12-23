package com.lifetracker.app.icons

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Shows the planned icon by turning one launcher alias on and the others off. Only once the app
 * has been closed for a couple of minutes: turning an alias off also drops the app from Recents,
 * which must not happen while you are only away for a barcode scan or a permission screen.
 */
object AppIconSwitcher {
    private const val PREFS = "lt-appicon"
    private const val AWAY_MS = 2 * 60_000L

    /** True while an activity of the app is on screen (MainActivity onResume/onPause). */
    @Volatile private var foreground = false
    /** When it was last left (elapsed time); 0 when this process never showed the app. */
    @Volatile private var leftAt = 0L

    fun setForeground(on: Boolean) {
        foreground = on
        if (!on) leftAt = SystemClock.elapsedRealtime()
    }

    private fun closed() = !foreground && (leftAt == 0L || SystemClock.elapsedRealtime() - leftAt >= AWAY_MS)

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun savePlan(c: Context, json: String) = prefs(c).edit().putString("plan", json).apply()

    /** Look again soon after the app is left, instead of waiting for the 15-minute refresh. */
    fun checkSoon(c: Context) {
        val request = OneTimeWorkRequestBuilder<AppIconWorker>().setInitialDelay(3, TimeUnit.MINUTES).build()
        WorkManager.getInstance(c).enqueueUniqueWork("lt-appicon", ExistingWorkPolicy.REPLACE, request)
    }

    fun enabledAliases(c: Context): List<String> {
        val pm = c.packageManager
        val info = pm.getPackageInfo(c.packageName, PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS)
        return info.activities.orEmpty()
            .filter { it.targetActivity != null && it.name.startsWith("${c.packageName}.icon.") }
            .filter { a ->
                when (pm.getComponentEnabledSetting(ComponentName(c, a.name))) {
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
                    PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> a.enabled
                    else -> false
                }
            }
            .map { it.name }
    }

    /** Safe to call at any time from a worker. Returns true when the icon changed. */
    @Synchronized
    fun apply(c: Context): Boolean {
        return try {
            val now = System.currentTimeMillis()
            val today = AppIconPlan.day(now)
            val p = prefs(c)
            val target = AppIconPlan.target(AppIconPlan.parse(p.getString("plan", null)), now)
            val changes = AppIconPlan.changes(c.packageName, enabledAliases(c), target, p.getString("changed", null), today, closed()) ?: return false
            set(c, changes)
            p.edit().putString("changed", today).apply()
            true
        } catch (e: Exception) {
            false
        }
    }

    private fun set(c: Context, changes: AppIconPlan.Changes) {
        val pm = c.packageManager
        val on = PackageManager.COMPONENT_ENABLED_STATE_ENABLED
        val off = PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            // All at once, so the launcher never sees two icons or none.
            pm.setComponentEnabledSettings(
                changes.enable.map { PackageManager.ComponentEnabledSetting(ComponentName(c, it), on, PackageManager.DONT_KILL_APP) } +
                    changes.disable.map { PackageManager.ComponentEnabledSetting(ComponentName(c, it), off, PackageManager.DONT_KILL_APP) },
            )
        } else {
            for (name in changes.enable) pm.setComponentEnabledSetting(ComponentName(c, name), on, PackageManager.DONT_KILL_APP)
            for (name in changes.disable) pm.setComponentEnabledSetting(ComponentName(c, name), off, PackageManager.DONT_KILL_APP)
        }
    }
}

class AppIconWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        AppIconSwitcher.apply(applicationContext)
        return Result.success()
    }
}
