package com.lifetracker.app.live

import com.lifetracker.app.ClockCard
import com.lifetracker.app.widgets.WidgetModel
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

/** The phone hears the laptop while its app is closed (docs/FEATURE-ROUND-3.md § 12). */
class LiveModelTest {
    private val now = 1_800_000_000_000L
    private val min = 60_000L
    private fun act(id: String, type: String, target: String, ts: Long = now, day: String = "2026-12-18") = WidgetModel.action(id, type, target, day, ts)
    private fun queue(vararg a: JSONObject) = JSONArray(a.toList())
    private fun said(o: String) = "r:$o"

    // ── The answers ──

    @Test fun whatTheAppIsDoingIsNotSentMeanwhile() {
        val q = LiveModel.handOut(queue(act("a", "note", "start:t1")), now)
        assertEquals(0, LiveModel.toSend(q, now + 30_000).size)
        // The app went away before it was done.
        assertEquals(listOf("a"), LiveModel.toSend(q, now + 61_000).map { it.optString("id") })
    }

    @Test fun anAnswerIsMarkedBeforeItGoesAndStaysUntilItIsDone() {
        val q = queue(act("a", "note", "start:t1"), act("b", "task_done", "t2"))
        val out = LiveModel.toSend(q, now)
        assertEquals(2, out.size)
        // The queue itself says so: the app asks for these first.
        assertTrue((0..1).all { q.getJSONObject(it).getBoolean("sent") })
        // The line broke: the same two again.
        assertEquals(2, LiveModel.toSend(q, now + min).size)
        LiveModel.posted(q, setOf("a"))
        assertEquals(listOf("b"), LiveModel.toSend(q, now + min).map { it.optString("id") })
        assertEquals(listOf("a"), LiveModel.postedIds(q))
        assertEquals(2, q.length())
    }

    @Test fun aSentOneIsNotHandedToTheAppAsItsOwn() {
        val q = queue(act("a", "note", "start:t1"))
        LiveModel.toSend(q, now)
        assertFalse(LiveModel.handOut(q, now + 1).getJSONObject(0).has("handed"))
    }

    @Test fun theLaptopReadsTheAnswerAsThePhoneWroteIt() {
        val a = LiveModel.answers(LiveModel.toSend(queue(act("a", "note", "start:t1")), now)).getJSONArray("answers").getJSONObject(0)
        assertEquals("a", a.getString("id"))
        assertEquals(now, a.getLong("ts"))
        assertEquals("start:t1", a.getJSONObject("act").getString("target"))
        assertEquals("2026-12-18", a.getJSONObject("act").getString("day"))
        assertEquals(setOf("type", "target", "day"), a.getJSONObject("act").keys().asSequence().toSet())
    }

    @Test fun theWatchHearsWhichOfItsAnswersAreDone() {
        val q = queue(act("a", "note", said("""{"i":"w1","a":"done","id":"t1"}""")), act("b", "note", "start:t1"), act("c", "note", said("""{"i":"w2","a":"count","n":10}""")))
        assertEquals(listOf("w1"), LiveModel.watchNames(q, setOf("a", "b")))
    }

    // ── What the laptop made ──

    private fun snap() = javaClass.classLoader!!.getResource("widget-snapshots/vice.json")?.readText() ?: error("no snapshot")

    @Test fun nothingBrokenReplacesWhatIsHere() {
        assertNull(LiveModel.over("", snap(), JSONArray(), now))
        assertNull(LiveModel.over("{}", snap(), JSONArray(), now))
        assertNull(LiveModel.over("not json", snap(), JSONArray(), now))
    }

    @Test fun whatHeTickedHereStaysTickedAndTheStepsNeverGoBack() {
        val s = WidgetModel.parse(snap())!!
        val task = s.days.first { it.tasks.isNotEmpty() }.tasks.first().id
        val habit = s.habits.first { !it.done && it.id != "walk" }.id
        val own = JSONObject(snap()).put("steps", 9_876).toString()
        val theirs = JSONObject(snap()).put("steps", 1_000).toString()
        val out = WidgetModel.parse(LiveModel.over(theirs, own, queue(act("a", "task_done", task), act("b", "habit_done", habit, day = s.day), act("c", "habit_done", "walk", day = "2020-01-01")), now)!!)!!
        assertTrue(out.days.none { d -> d.tasks.any { it.id == task } })
        assertTrue(out.habits.first { it.id == habit }.done)
        assertEquals(9_876, JSONObject(LiveModel.over(theirs, own, JSONArray(), now)!!).getInt("steps"))
    }

    @Test fun theLaptopDoesNotKnowWhichAnswersThePhoneDid() {
        // What goes to the watch is the snapshot's watch part.
        val part = """{"remote":{"got":["b","c"]}}"""
        fun whole(p: String) = """{"watch":$p}"""
        assertEquals(listOf("b", "c"), LiveModel.got(whole(part)))
        assertEquals(listOf("a", "b", "c"), LiveModel.got(whole(LiveModel.withGot(part, listOf("a", "b")))))
        assertSame(part, LiveModel.withGot(part, listOf("b")))
        assertEquals("{}", LiveModel.withGot("{}", listOf("a")))
    }

    // ── The card of the running clock ──

    private fun clock(card: Boolean = true, id: String = "t1", from: Long = now) = JSONObject().put("clockCard", card).put("watch", JSONObject().put("round", 25)
        .put("clock", JSONObject().put("id", id).put("line", "Slides").put("from", from).put("min", 20))
        .put("remote", JSONObject().put("tasks", JSONArray(listOf(JSONObject().put("id", "t1").put("t", "Slides"), JSONObject().put("id", "t2").put("t", "Call the plumber")))))).toString()
    private fun at(json: String?, t: Long, vararg a: JSONObject) = LiveModel.clock(json, queue(*a), t)

    @Test fun itShowsWhileTheClockRunsAndIsGoneAfter() {
        assertEquals(LiveModel.Clock("t1", "Slides", now, 20), at(clock(), now + min))
        // After the end it counts up, for an hour.
        val over = at(clock(), now + 23 * min)!!
        assertEquals(listOf("20 min", "1 min", "+0 min", "+3 min"), listOf(now, over.end - 1000, over.end, now + 23 * min).map { ClockCard.short(over, it) })
        assertNull(at(clock(), now + 80 * min))
        assertNull(at(clock(card = false), now + min))
        assertNull(at(null, now))
        assertNull(at("""{"watch":{}}""", now))
        // His book has no task.
        assertEquals("", at(clock(id = ""), now + min)!!.task)
    }

    @Test fun anAnswerHereEndsItAtOnce() {
        val t = now + 5 * min
        assertNull(at(clock(), t, act("a", "note", "done:t1", t)))
        assertNull(at(clock(), t, act("a", "task_done", "t1", t)))
        assertNull(at(clock(), t, act("a", "note", said("""{"i":"1","a":"pause","k":"work","run":"x"}"""), t)))
        assertNull(at(clock(), t, act("a", "note", said("""{"i":"1","a":"night"}"""), t)))
        // Another task is another task, and what was before this clock says nothing about it.
        assertNotNull(at(clock(), t, act("a", "note", "done:t2", t)))
        assertNotNull(at(clock(), t, act("a", "note", "done:t1", now - min)))
        assertNotNull(at(clock(), t, act("a", "note", "asked:ask:t1", t)))
    }

    @Test fun oneThatStartsOnTheWatchShowsToo() {
        val t = now + 5 * min
        assertEquals(LiveModel.Clock("t2", "Call the plumber", t, 5), at(clock(), t + 1, act("a", "note", said("""{"i":"1","a":"start","k":"five","run":"x","id":"t2","from":$t,"min":5}"""), t)))
        assertEquals(LiveModel.Clock("t2", "Call the plumber", t, 25), at(clock(), t + 1, act("a", "note", "start:t2", t)))
        assertEquals(LiveModel.Clock("t1", "Slides", t, 15), at(clock(), t + 1, act("a", "note", "more:t1", t)))
        // A film or a game is no work.
        assertNull(at(clock(), t + 1, act("a", "note", said("""{"i":"1","a":"start","k":"game","run":"x","id":"g","from":$t,"min":null}"""), t)))
    }
}
