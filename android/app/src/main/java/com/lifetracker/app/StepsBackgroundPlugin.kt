package com.lifetracker.app

import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import com.getcapacitor.JSArray
import com.lifetracker.app.widgets.WidgetModel
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant
import java.util.concurrent.TimeUnit

/**
 * Background steps for the web app (src/platform/health.ts): the "read in the background"
 * permission, the 15-minute WorkManager job (StepsWorker) and its last reading.
 * Foreground reads and the Steps permission itself go through @capgo/capacitor-health.
 */
@CapacitorPlugin(name = "StepsBackground")
class StepsBackgroundPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    private fun available() = HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE

    private suspend fun backgroundGranted(): Boolean {
        if (!available()) return false
        val granted = HealthConnectClient.getOrCreate(context).permissionController.getGrantedPermissions()
        return granted.contains(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND)
    }

    @PluginMethod
    fun status(call: PluginCall) {
        scope.launch {
            val ret = JSObject()
            ret.put("available", available())
            ret.put("background", try { backgroundGranted() } catch (e: Exception) { false })
            call.resolve(ret)
        }
    }

    @PluginMethod
    fun requestBackground(call: PluginCall) {
        if (!available()) {
            call.resolve(JSObject().put("background", false))
            return
        }
        try {
            val intent = PermissionController.createRequestPermissionResultContract()
                .createIntent(context, setOf(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND))
            startActivityForResult(call, intent, "onBackgroundResult")
        } catch (e: Exception) {
            call.resolve(JSObject().put("background", false))
        }
    }

    @ActivityCallback
    private fun onBackgroundResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        scope.launch {
            call.resolve(JSObject().put("background", try { backgroundGranted() } catch (e: Exception) { false }))
        }
    }

    @PluginMethod
    fun schedule(call: PluginCall) {
        val rollover = call.getInt("rolloverMin") ?: 0
        val every = (call.getInt("everyMin") ?: 15).coerceAtLeast(15).toLong()
        // A changed day start waits until the running day is over (src/rules/day.ts changeRollover).
        StepsStore.setDayStart(context, rollover, call.getInt("nextMin") ?: rollover, call.getLong("nextAt") ?: 0L)
        val request = PeriodicWorkRequestBuilder<StepsWorker>(every, TimeUnit.MINUTES).build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork("lt-steps", ExistingPeriodicWorkPolicy.KEEP, request)
        call.resolve()
    }

    @PluginMethod
    fun lastReading(call: PluginCall) {
        val r = StepsStore.last(context)
        val ret = JSObject()
        if (r == null) {
            ret.put("steps", JSONObject.NULL)
            ret.put("startMs", JSONObject.NULL)
            ret.put("readAt", JSONObject.NULL)
        } else {
            ret.put("steps", r.steps ?: JSONObject.NULL)
            ret.put("noRecords", r.steps == null)
            ret.put("startMs", r.startMs)
            ret.put("readAt", r.readAt)
        }
        val err = StepsStore.lastError(context)
        ret.put("error", err?.first ?: JSONObject.NULL)
        ret.put("errorAt", err?.second ?: JSONObject.NULL)
        call.resolve(ret)
    }

    /**
     * For the Steps check in Settings: read the steps between startMs and endMs straight from
     * Health Connect (one aggregate, the same call the background job makes), with any error.
     */
    @PluginMethod
    fun readNow(call: PluginCall) {
        val startMs = call.getLong("startMs")
        val endMs = call.getLong("endMs")
        if (startMs == null || endMs == null) {
            call.reject("startMs and endMs are required")
            return
        }
        scope.launch {
            val ret = JSObject()
            try {
                if (!available()) throw IllegalStateException("Health Connect is not available")
                val result = HealthConnectClient.getOrCreate(context).aggregate(
                    AggregateRequest(
                        metrics = setOf(StepsRecord.COUNT_TOTAL),
                        timeRangeFilter = TimeRangeFilter.between(Instant.ofEpochMilli(startMs), Instant.ofEpochMilli(endMs)),
                    ),
                )
                // null from Health Connect: no step records at all in the range (not 0 steps).
                val steps: Long? = result[StepsRecord.COUNT_TOTAL]
                ret.put("steps", steps ?: JSONObject.NULL)
                ret.put("noRecords", steps == null)
                ret.put("error", JSONObject.NULL)
            } catch (e: Exception) {
                ret.put("steps", JSONObject.NULL)
                ret.put("error", e.message ?: e.javaClass.simpleName)
            }
            call.resolve(ret)
        }
    }

    /**
     * For the Steps check: which apps wrote step records between startMs and endMs, how many,
     * and when each one's newest record ended. Shows whether Samsung Health writes at all.
     */
    @PluginMethod
    fun sources(call: PluginCall) {
        val startMs = call.getLong("startMs")
        val endMs = call.getLong("endMs")
        if (startMs == null || endMs == null) {
            call.reject("startMs and endMs are required")
            return
        }
        scope.launch {
            val ret = JSObject()
            try {
                if (!available()) throw IllegalStateException("Health Connect is not available")
                val client = HealthConnectClient.getOrCreate(context)
                val records = mutableListOf<Pair<String, Long>>()
                var token: String? = null
                do {
                    val page = client.readRecords(
                        ReadRecordsRequest(
                            recordType = StepsRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(Instant.ofEpochMilli(startMs), Instant.ofEpochMilli(endMs)),
                            pageSize = 1000,
                            pageToken = token,
                        ),
                    )
                    page.records.forEach { records.add(it.metadata.dataOrigin.packageName to it.endTime.toEpochMilli()) }
                    token = page.pageToken
                } while (token != null && records.size < 5000)
                val list = JSArray()
                WidgetModel.summariseSources(records).forEach {
                    list.put(JSObject().put("app", it.app).put("records", it.records).put("lastEnd", it.lastEnd))
                }
                ret.put("sources", list)
                ret.put("error", JSONObject.NULL)
            } catch (e: Exception) {
                ret.put("sources", JSArray())
                ret.put("error", e.message ?: e.javaClass.simpleName)
            }
            call.resolve(ret)
        }
    }
}
