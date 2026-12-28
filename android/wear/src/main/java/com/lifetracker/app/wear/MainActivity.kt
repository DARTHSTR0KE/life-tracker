package com.lifetracker.app.wear

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.provider.Settings
import android.text.format.DateUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.lifetracker.app.wear.Store.problem
import com.lifetracker.app.wear.Store.shownOnce
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** The app in the watch's list. It opens the remote; before that, once, whether the face is on and what Android wants to be asked: to show it, and to buzz. */
class MainActivity : Activity() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var list: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(28), dp(36), dp(28), dp(48))
        }
        setContentView(ScrollView(this).apply {
            isFillViewport = true
            addView(list, MATCH_PARENT, WRAP_CONTENT)
        })
    }

    override fun onResume() {
        super.onResume()
        if (settled()) {
            // The face gets its turn all the same.
            val app = applicationContext
            CoroutineScope(Dispatchers.Default).launch { Faces.apply(app) }
            remote()
            finish()
        } else look()
    }
    private fun remote() = startActivity(Intent(this, RemoteActivity::class.java))

    /** Nothing left to say or to ask: from then on it is only the way in. */
    private fun settled() = Store.part(this) != null && Store.on(this) != null && problem == null && (Faces.mayShow(this) || shownOnce || asked()) && (Buzzer.mayShow(this) || getPreferences(MODE_PRIVATE).getInt("buzz", 0) > 1)

    private fun look() = scope.launch { show(Faces.apply(applicationContext)) }

    private fun show(now: Faces.Now) {
        list.removeAllViews()
        words(R.string.title, 20f, WHITE)
        val part = Store.part(this)
        when {
            !now.supported -> words(R.string.unsupported)
            problem != null -> words(R.string.problem)
            now.active -> words(R.string.showing)
            now.name == null -> words(R.string.waiting)
            !Faces.mayShow(this) && !shownOnce && !asked() -> {
                words(R.string.ask)
                button(R.string.ask_yes, ACCENT[part?.theme] ?: ACCENT.getValue("vice")) { requestPermissions(arrayOf(Faces.SHOW), 1) }
            }
            else -> {
                words(R.string.ready)
                words(R.string.by_hand)
            }
        }
        if (!Buzzer.mayShow(this) && problem == null) {
            words(R.string.may_buzz)
            button(R.string.buzz_yes, ACCENT[part?.theme] ?: ACCENT.getValue("vice")) {
                // After two times "no" Android doesn't ask any more: then its own page for this app.
                if (getPreferences(MODE_PRIVATE).getInt("buzz", 0) < 2) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2)
                else startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            }
        }
        if (part != null) button(R.string.open_it, ACCENT[part.theme] ?: ACCENT.getValue("vice"), ::remote)
        if (!now.supported) return
        val at = Store.plansAt(this)
        if (part == null) { if (now.name != null) words(R.string.no_plans, 13f, QUIET) }
        else line(getString(R.string.plans_from, DateUtils.getRelativeTimeSpanString(at, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS)), 13f, QUIET)
    }

    /** He has said no: from then on the screen says how to do it by hand. */
    private fun asked() = getPreferences(MODE_PRIVATE).getBoolean("asked", false)

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        val own = getPreferences(MODE_PRIVATE)
        if (requestCode == 2) own.edit().putInt("buzz", own.getInt("buzz", 0) + 1).apply() else own.edit().putBoolean("asked", true).apply()
        look()
    }

    private fun words(id: Int, size: Float = 15f, colour: Int = SOFT) = line(getString(id), size, colour)
    private fun line(text: String, size: Float, colour: Int) = list.addView(TextView(this).apply {
        this.text = text
        typeface = resources.getFont(R.font.text_inter_600)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setTextColor(colour)
        gravity = Gravity.CENTER
        setPadding(0, dp(4), 0, dp(4))
    }, MATCH_PARENT, WRAP_CONTENT)

    private fun button(id: Int, colour: Int, tap: () -> Unit) = list.addView(TextView(this).apply {
        setText(id)
        typeface = resources.getFont(R.font.text_inter_600)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        setTextColor(INK)
        gravity = Gravity.CENTER
        minHeight = dp(52)
        background = GradientDrawable().apply { cornerRadius = dp(26).toFloat(); setColor(colour) }
        setOnClickListener { tap() }
    }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(0, dp(8), 0, dp(8)) })

    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    private companion object {
        const val WHITE = 0xFFFFFFFF.toInt()
        const val SOFT = 0xFFE8E3F2.toInt()
        const val QUIET = 0xFFA9A2BE.toInt()
        const val INK = 0xFF12091F.toInt()
        val ACCENT = mapOf("vice" to 0xFFFF6FA8.toInt(), "skyline" to 0xFF45D7F5.toInt(), "firstlight" to 0xFFF0B45F.toInt())
    }
}
