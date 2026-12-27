package com.lifetracker.app.wear

import android.app.RemoteInput
import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognizerIntent
import android.view.HapticFeedbackConstants
import android.view.InputDevice
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.wear.ambient.AmbientLifecycleObserver
import androidx.wear.input.RemoteInputIntentHelper
import com.lifetracker.app.watch.RemoteModel
import com.lifetracker.app.watch.WatchModel
import java.time.Instant
import java.time.ZoneId
import kotlin.math.abs

/** The remote's screen: a tap on Ro, the app itself, the tile, or a buzz. */
class RemoteActivity : ComponentActivity() {
    private val hands = Handler(Looper.getMainLooper())
    private lateinit var view: RemoteView
    private var theme = ""
    /** The watch's own page for speaking is in front. */
    private var speaks = false
    private var dim = false
    private var left = 0L
    private val tick = object : Runnable {
        override fun run() {
            if (dim) return
            now { f, t -> f.tick(t) }
            hands.postDelayed(this, 1000 - System.currentTimeMillis() % 1000)
        }
    }

    private val speech = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        speaks = false
        val said = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() ?: r.data?.let { RemoteInput.getResultsFromIntent(it)?.getCharSequence(SAID)?.toString() }
        now { f, t -> f.hear(said, t) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setShowWhenLocked(true)
        setTurnScreenOn(true)
        speaks = savedInstanceState?.getBoolean("speaks") ?: false
        look(Store.part(this)?.theme ?: "vice")
        lifecycle.addObserver(AmbientLifecycleObserver(this, object : AmbientLifecycleObserver.AmbientLifecycleCallback {
            override fun onEnterAmbient(ambientDetails: AmbientLifecycleObserver.AmbientDetails) { dim = true; quiet() }
            override fun onUpdateAmbient() = quiet()
            override fun onExitAmbient() { dim = false; hands.removeCallbacks(tick); tick.run() }
        }))
        if (savedInstanceState == null) came(intent)
    }
    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        out.putBoolean("speaks", speaks)
    }
    private fun look(name: String) {
        theme = name
        view = RemoteView(this, Skin(this, name), turn = { d -> now { f, t -> f.turn(d, t) } }, tap = { a -> now { f, t -> if (a == "open") f.open(t) else f.tap(a, t) } })
        setContentView(view, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        came(intent)
    }
    /** From the tile: one of the ring straight away, or the whole ring. */
    private fun came(intent: Intent) {
        val go = intent.getStringExtra(GO)
        intent.removeExtra(GO)
        now { f, t ->
            when (go) {
                null -> f.open(t)
                ALL -> f.menu(null, t)
                else -> if (go in RemoteModel.RING) { f.menu(go, t); f.tap("go", t) }
            }
        }
        left = 0
    }

    /** Everything that happens goes through here: do it, feel it, and show what stands now. */
    private fun now(f: (Flow, Long) -> Unit) {
        val t = System.currentTimeMillis()
        val sheet = Remote.with(this) { x ->
            f(x, t)
            if (x.over) null else {
                x.knock()?.let { k -> x.mark { if (k.first in it.buzzed) it else it.copy(buzzed = it.buzzed + k.first) } }
                Triple(x.sheet(t), generateSequence { x.buzz.removeFirstOrNull() }.toList(), x.ui.scr)
            }
        } ?: return finish()
        for (b in sheet.second) if (b == Buzz.TICK) view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK) else Remote.feel(this, b)
        val part = Store.part(this)
        if (part != null && part.theme != theme) look(part.theme)
        view.show(sheet.first, part?.let { WatchModel.nightAt(it, t, PlansSource.minuteOf(t), Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()).dayOfYear) } ?: true)
        // On the floor, and while he speaks, it stays on.
        val on = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        if (sheet.third in setOf(Scr.COUNT, Scr.PLANK, Scr.SAY)) window.addFlags(on) else window.clearFlags(on)
        if (sheet.third == Scr.SAY && !speaks) listen()
    }

    /** The microphone at once; without a page for that, the watch's own keyboard, which has one too. */
    private fun listen() {
        speaks = true
        val hear = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN").putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
        try {
            speech.launch(hear)
        } catch (e: ActivityNotFoundException) {
            val type = RemoteInputIntentHelper.createActionRemoteInputIntent()
            RemoteInputIntentHelper.putRemoteInputsExtra(type, listOf(RemoteInput.Builder(SAID).setLabel(getString(R.string.say)).build()))
            try {
                speech.launch(type)
            } catch (e: ActivityNotFoundException) {
                speaks = false
                now { f, t -> f.hear(null, t) }
            }
        }
    }

    /** The wrist is down. Nothing runs: then the face comes back. */
    private fun quiet() {
        val t = System.currentTimeMillis()
        val run = Remote.with(this) { x -> x.tick(t); x.running?.let { c -> c to x.clock(c, t) } }
        if (run == null) return if (speaks) Unit else finish()
        val (c, long) = run
        view.quiet(Remote.clock(this, t), c.t.ifEmpty { Flow.NAMES[c.k] }, long)
    }

    // ── The bezel ─────────────────────────────────────────────────────────────────────────────

    private var turned = 0f
    override fun dispatchGenericMotionEvent(e: MotionEvent): Boolean {
        if (e.action != MotionEvent.ACTION_SCROLL || !e.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) return super.dispatchGenericMotionEvent(e)
        val d = -e.getAxisValue(MotionEvent.AXIS_SCROLL)
        // A bezel clicks once for each step; a crown runs, and has to add up.
        if (packageManager.hasSystemFeature("android.hardware.rotaryencoder.lowres")) turned += Math.signum(d) * maxOf(1f, abs(d))
        else turned += d * ViewConfiguration.get(this).scaledVerticalScrollFactor / 60f
        while (abs(turned) >= 1f) {
            val one = if (turned > 0) 1 else -1
            turned -= one
            now { f, t -> f.turn(one, t) }
        }
        return true
    }

    /** Every touch says he is awake and wears it: from there "I stopped at" begins. */
    override fun onUserInteraction() {
        super.onUserInteraction()
        Remote.with(this) { f -> f.mark { it.copy(moved = System.currentTimeMillis()) } }
    }

    override fun onResume() {
        super.onResume()
        Remote.open = true
        // A question of the phone's comes first.
        if (!asked && Asks.screen(this) != null) {
            asked = true
            startActivity(Intent(this, AskActivity::class.java))
        }
        val t = System.currentTimeMillis()
        if (!speaks && left > 0) now { f, _ -> if (t - left > 60_000 || f.ui.scr in setOf(Scr.MENU, Scr.DONE, Scr.HELD, Scr.SLEEP, Scr.RUN)) f.open(t) }
        tick.run()
    }
    private var asked = false
    override fun onPause() {
        hands.removeCallbacks(tick)
        left = System.currentTimeMillis()
        Remote.open = false
        if (!speaks) {
            Remote.with(this) { it.leave() }
            Asks.check(this)
        }
        super.onPause()
    }

    companion object {
        const val GO = "go"
        const val ALL = "all"
        private const val SAID = "said"
    }
}
