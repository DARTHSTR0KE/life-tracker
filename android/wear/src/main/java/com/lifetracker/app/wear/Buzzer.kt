package com.lifetracker.app.wear

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.BatteryManager
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import com.lifetracker.app.watch.WatchModel

/**
 * The buzz itself (docs/FEATURE-ROUND-4.md § 12). A notification channel doesn't buzz from the background on
 * every watch, so the app vibrates by itself, as an alarm: Android lets a background app do that. An alarm
 * goes through Do not disturb, so the watch asks first whether it may, and says to the phone what came of it.
 */
object Buzzer {
    /** An app can't change a channel once it is there: new ones, without a vibration of their own. */
    const val CHANNEL = "asks-5"
    private val OLD = listOf("asks", "ends")
    private const val HOLD = 5_000L

    private val PATTERNS = mapOf(
        Buzz.ASK to longArrayOf(0, 180, 130, 180, 130, 180),
        Buzz.TASK to longArrayOf(0, 260, 180, 260),
        Buzz.END to longArrayOf(0, 900),
        Buzz.SOFT to longArrayOf(0, 70, 160, 70, 160, 70),
        Buzz.TICK to longArrayOf(0, 12),
    )
    private const val SOFT = 110

    /** Why it may not buzz now; null: it may. */
    fun whyNot(c: Context): String? {
        val battery = c.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        return WatchModel.whyNot(
            off = !mayShow(c),
            charging = (battery?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0 || c.getSystemService(BatteryManager::class.java).isCharging,
            theatre = on(c, "theater_mode_on"),
            bedtime = on(c, "bedtime_mode") || on(c, "setting_bedtime_mode_running_state"),
            quiet = c.getSystemService(NotificationManager::class.java).currentInterruptionFilter.let { it != NotificationManager.INTERRUPTION_FILTER_ALL && it != NotificationManager.INTERRUPTION_FILTER_UNKNOWN },
        )
    }
    /** Not every watch lets an app read these; both also switch Do not disturb on, and that one it can always see. */
    private fun on(c: Context, key: String): Boolean = try { Settings.Global.getInt(c.contentResolver, key, 0) == 1 } catch (e: Exception) { false }

    /** Allowed, and he has not switched its questions off in the watch's settings. */
    fun mayShow(c: Context): Boolean = c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED &&
        c.getSystemService(NotificationManager::class.java).let { it.areNotificationsEnabled() && it.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE }

    fun ring(c: Context, b: Buzz) {
        // The alarm keeps the watch awake only until its receiver has returned.
        if (b != Buzz.TICK) c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "LifeTracker:buzz").acquire(HOLD)
        val v = c.getSystemService(Vibrator::class.java) ?: return
        val p = PATTERNS.getValue(b)
        val strong = if (b == Buzz.SOFT) SOFT else 255
        val effect = if (b != Buzz.TICK && v.hasAmplitudeControl()) VibrationEffect.createWaveform(p, IntArray(p.size) { if (it % 2 == 0) 0 else strong }, -1) else VibrationEffect.createWaveform(p, -1)
        v.vibrate(effect, VibrationAttributes.createForUsage(if (b == Buzz.TICK) VibrationAttributes.USAGE_TOUCH else VibrationAttributes.USAGE_ALARM))
    }

    fun channel(c: Context, manager: NotificationManager): String {
        OLD.forEach(manager::deleteNotificationChannel)
        manager.createNotificationChannel(NotificationChannel(CHANNEL, c.getString(R.string.asks), NotificationManager.IMPORTANCE_HIGH).apply {
            enableVibration(false)
            setSound(null, null)
        })
        return CHANNEL
    }
    /** What the watch's own notifications have in common. */
    fun note(c: Context, manager: NotificationManager): Notification.Builder =
        Notification.Builder(c, channel(c, manager)).setSmallIcon(R.drawable.ic_road).setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setLocalOnly(true)
}
