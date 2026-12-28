package com.lifetracker.app.wear

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup

/** The question or "Leave now", whatever it is right now. It closes when there is nothing to say. */
class AskActivity : Activity() {
    private val hands = Handler(Looper.getMainLooper())
    private lateinit var view: AskView
    private val tick = object : Runnable {
        override fun run() {
            look()
            hands.postDelayed(this, 1000 - System.currentTimeMillis() % 1000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setShowWhenLocked(true)
        setTurnScreenOn(true)
        view = AskView(this, Store.part(this)?.theme ?: "vice", ::answer)
        setContentView(view, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    }

    private fun answer(act: String) {
        (view.screen as? Asks.Screen.Ask)?.let { Asks.answer(this, it.ask.key, act) }
        // The next round has begun: its clock.
        if (act in setOf("good", "start", "more") && Remote.with(this) { it.running } != null) startActivity(Intent(this, RemoteActivity::class.java))
        // On his way he sees how long he has; the rest needs nothing more from him.
        if (act == "left") look() else finish()
    }

    private fun look() {
        val now = Asks.screen(this) ?: return finish()
        if (now != view.screen) view.screen = now else view.invalidate()
    }

    override fun onResume() {
        super.onResume()
        tick.run()
    }
    override fun onPause() {
        hands.removeCallbacks(tick)
        super.onPause()
    }
}
