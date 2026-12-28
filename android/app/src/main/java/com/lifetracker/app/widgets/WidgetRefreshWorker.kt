package com.lifetracker.app.widgets

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Every 15 minutes: redraw the widgets so the character's line changes and the timer clears,
 * and change the app icon when its plan says so (midnight, movie night) while the app is closed.
 * And tell the watch (WatchLink), which skips what it already has.
 */
class WidgetRefreshWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        // Without a message from Firebase the phone still catches up, at the latest now.
        com.lifetracker.app.live.Live.sync(applicationContext)
        WidgetStore.checkCalendar(applicationContext, System.currentTimeMillis())
        Widgets.updateAll(applicationContext)
        com.lifetracker.app.Evening.check(applicationContext)
        com.lifetracker.app.Notes.check(applicationContext).join()
        com.lifetracker.app.icons.AppIconSwitcher.apply(applicationContext)
        com.lifetracker.app.watch.WatchLink.sync(applicationContext)
        return Result.success()
    }

    companion object {
        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<WidgetRefreshWorker>(15, TimeUnit.MINUTES).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork("lt-widgets", ExistingPeriodicWorkPolicy.KEEP, request)
        }
    }
}
