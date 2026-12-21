package com.lifetracker.app

import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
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
        val rollover = call.getInt("rolloverMin") ?: 240
        val every = (call.getInt("everyMin") ?: 15).coerceAtLeast(15).toLong()
        StepsStore.setRolloverMin(context, rollover)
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
            ret.put("steps", r.steps)
            ret.put("startMs", r.startMs)
            ret.put("readAt", r.readAt)
        }
        call.resolve(ret)
    }
}
