package com.lifetracker.app.watch

import java.time.Instant
import java.time.ZoneId

/** Times as he reads them, whatever the phone or the watch is set to: src/rules/clock12.ts, with the same tests. */
object Clock12 {
    private fun bare(min: Int): String = Math.floorMod(min, 1440).let { "${if (it / 60 % 12 == 0) 12 else it / 60 % 12}:${(it % 60).toString().padStart(2, '0')}" }
    private fun half(min: Int) = if (Math.floorMod(min, 1440) < 720) "am" else "pm"

    /** Minutes of a day: 930 is "3:30 pm", 1470 (tonight) "12:30 am". */
    fun say(min: Int): String = "${bare(min)} ${half(min)}"
    /** The clock at a moment. */
    fun at(ms: Long, zone: ZoneId = ZoneId.systemDefault()): String = Instant.ofEpochMilli(ms).atZone(zone).let { say(it.hour * 60 + it.minute) }
    /** "3:30 to 4:15 pm", "11:30 am to 12:15 pm". */
    fun span(from: Int, to: Int): String = if (half(from) == half(to)) "${bare(from)} to ${say(to)}" else "${say(from)} to ${say(to)}"
}
