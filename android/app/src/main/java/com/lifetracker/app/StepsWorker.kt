package com.lifetracker.app

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.lifetracker.app.widgets.WidgetStore
import com.lifetracker.app.widgets.Widgets
import java.time.ZonedDateTime

/**
 * Every 15 minutes (WorkManager): read today's steps from Health Connect, store them, and put
 * them on the home-screen widget (same day only, never lower).
 * Needs Steps read access and "read in the background" (Android 14+). Without them it does
 * nothing; the app still reads steps itself on open and resume.
 */
class StepsWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val ctx = applicationContext
        if (HealthConnectClient.getSdkStatus(ctx) != HealthConnectClient.SDK_AVAILABLE) return Result.success()
        return try {
            val client = HealthConnectClient.getOrCreate(ctx)
            val granted = client.permissionController.getGrantedPermissions()
            val needed = setOf(
                HealthPermission.getReadPermission(StepsRecord::class),
                HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND,
            )
            if (!granted.containsAll(needed)) {
                StepsStore.saveError(ctx, "Background read not allowed", System.currentTimeMillis())
                return Result.success()
            }
            val now = ZonedDateTime.now(StepsStore.INDIA)
            val start = StepsStore.stepsStart(now, StepsStore.rolloverMin(ctx))
            val result = client.aggregate(
                AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(start.toInstant(), StepsStore.stepsEnd(now, start).toInstant()),
                ),
            )
            // null: no step records at all for today (Samsung Health isn't sharing), not 0 steps.
            val steps: Long? = result[StepsRecord.COUNT_TOTAL]
            StepsStore.save(ctx, steps, start.toInstant().toEpochMilli(), System.currentTimeMillis())
            if (steps != null) {
                // Show it on the home screen now, without waiting for the app to open.
                WidgetStore.applySteps(ctx, steps, StepsStore.dayKey(now, StepsStore.rolloverMin(ctx)))
                Widgets.updateAll(ctx)
            }
            Result.success()
        } catch (e: Exception) {
            // Rate limits or a sleeping provider: try again on the next run (the Steps check shows it).
            StepsStore.saveError(ctx, e.message ?: e.javaClass.simpleName, System.currentTimeMillis())
            Result.success()
        }
    }
}
