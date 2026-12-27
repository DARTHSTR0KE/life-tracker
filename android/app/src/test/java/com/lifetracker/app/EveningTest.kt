package com.lifetracker.app

import com.lifetracker.app.widgets.WidgetModel
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class EveningTest {
    private fun JSONArray.texts() = (0 until length()).map { getString(it) }

    @Test fun `says the same as the app`() {
        val cases = JSONArray(javaClass.getResource("/evening.json")!!.readText())
        assertEquals(9, cases.length())
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i)
            val open = c.getJSONArray("open").let { a -> (0 until a.length()).map { a.getJSONObject(it).getString("title") } }
            val want = c.optJSONObject("says")?.let { Evening.Words(it.getString("title"), it.getString("first"), it.getString("body")) }
            assertEquals(want, Evening.say(open, c.getJSONArray("habits").texts(), c.getJSONArray("before").length(), c.getString("line")))
        }
    }

    private val json = """{"v":2,"day":"2026-12-22","days":[],"steps":9000,"stepsTarget":10000,
        "habits":[{"id":"walk","label":"Walk","done":false},{"id":"pushups","label":"Push-ups","done":false},{"id":"read","label":"Read","done":true}],
        "evening":[{"day":"2026-12-22","at":1000,"open":[{"id":"a","title":"Reel"},{"id":"b","title":"Bank"}],"before":["c"],"line":"One is plenty."},
                   {"day":"2026-12-23","at":90000000,"open":[{"id":"d","title":"Gym"}],"before":["a","b","c"],"line":""}]}"""

    @Test fun `what was ticked with the app closed is not in it`() {
        assertEquals("Reel and Bank. Also Walk and Push-ups. An older one can move to tomorrow.\nOne is plenty.", Evening.words(json, "2026-12-22")!!.body)
        val task = WidgetModel.markDone(json, "task", "a", 5)
        val habit = WidgetModel.markDone(task, "habit", "pushups", 5)
        val steps = WidgetModel.withSteps(habit, 12000, "2026-12-22")
        assertEquals(Evening.Words("One task still open", "Bank", "Bank. An older one can move to tomorrow.\nOne is plenty."), Evening.words(steps, "2026-12-22"))
        // The day after, with the app still closed: the habits begin again, and it knows what was ticked.
        assertEquals("Gym. Also Walk, Push-ups and Read. 2 older ones can move to tomorrow.", Evening.words(steps, "2026-12-23")!!.body)
        assertNull(Evening.words(json, "2026-12-24"))
        assertNull(Evening.words(JSONObject(json).apply { remove("evening") }.toString(), "2026-12-22"))
    }

    @Test fun `once, when the alarm was set for it, and not much later`() {
        val days = Evening.days(json)
        assertNull(Evening.due(days, 999, 1000, null))
        assertEquals("2026-12-22", Evening.due(days, 1000, 1000, null)!!.day)
        assertNull(Evening.due(days, 1000, 1000, "2026-12-22"))
        assertNull(Evening.due(days, 1000 + 45 * 60_000L, 1000, null))
        // He moved it to a time that has passed: no surprise.
        assertNull(Evening.due(days, 2000, 5000, null))
    }
}
