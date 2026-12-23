package com.lifetracker.app.wear

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Toast
import androidx.concurrent.futures.await
import androidx.wear.remote.interactions.RemoteActivityHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout

/** A tap on the next plan: the phone app opens at it. Nothing to see here but a short word. */
class OpenOnPhoneActivity : Activity() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val route = intent.getStringExtra(ROUTE) ?: "today"
        val open = Intent(Intent.ACTION_VIEW).addCategory(Intent.CATEGORY_BROWSABLE).setData(Uri.parse("lifetracker://$route"))
        scope.launch {
            val said = try {
                withTimeout(8_000) { RemoteActivityHelper(applicationContext).startRemoteActivity(open).await() }
                R.string.on_phone
            } catch (e: Exception) {
                R.string.no_phone
            }
            Toast.makeText(applicationContext, said, Toast.LENGTH_SHORT).show()
            finish()
        }
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        const val ROUTE = "route"
    }
}
