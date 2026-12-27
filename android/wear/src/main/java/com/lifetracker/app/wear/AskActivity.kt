package com.lifetracker.app.wear

import android.app.Activity
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup

/** The clock, the question or "Leave now", whatever it is right now. It closes when there is nothing to say. */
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
        // "Again" and "Later" need nothing more from him.
        if (act == "again" || act == "later" || act == "hour" || act == "ok" || act == "stuck") finish() else look()
    }

    private fun look() {
        val now = Asks.screen(this) ?: return finish()
        if (now != view.screen || now is Asks.Screen.Ring) view.screen = now else view.invalidate()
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
