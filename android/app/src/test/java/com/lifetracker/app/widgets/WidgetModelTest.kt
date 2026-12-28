package com.lifetracker.app.widgets

import com.lifetracker.app.Timed
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.ZonedDateTime

/**
 * The widgets' logic without a phone, on the snapshots the app really sends
 * (src/rules/widgets.fixtures.test.ts writes them: Friday 18 December 2026, 11:00, a timer on
 * task t1 until 11:15, a movie night that evening and a date day on Sunday).
 */
class WidgetModelTest {
    private fun json(theme: String = "vice") = javaClass.classLoader!!.getResource("widget-snapshots/$theme.json")!!.readText()
    private fun ms(at: String) = ZonedDateTime.parse("$at:00+05:30").toInstant().toEpochMilli()
    private val day = "2026-12-18"
    private val now = ms("2026-12-18T11:00")

    @Test fun readsTheAppsSnapshotInEveryTheme() {
        for (theme in WidgetModel.THEMES) {
            val s = WidgetModel.parse(json(theme))!!
            assertEquals(theme, s.theme)
            assertEquals(listOf("walk", "pushups", "plank", "read"), s.habits.map { it.id })
            assertEquals("6.4k", s.habits[0].text)
            assertEquals("2026-05-17", s.since)
            assertEquals(2, s.days.size)
            assertTrue(s.palette != WidgetModel.DEFAULT_PALETTE || theme == "vice")
        }
    }

    @Test fun theDefaultColoursAreViceNights() {
        assertEquals(WidgetModel.DEFAULT_PALETTE, WidgetModel.parse(json())!!.palette)
    }

    @Test fun noSnapshotBadJsonOrAnOldAppsGivesNull() {
        assertNull(WidgetModel.parse(null))
        assertNull(WidgetModel.parse(""))
        assertNull(WidgetModel.parse("{not json"))
        assertNull(WidgetModel.parse("""{"v":1,"day":"2026-12-18","theme":"frontier"}"""))
        assertNull(WidgetModel.parse("""{"v":2,"day":"2026-12-18","theme":"vice"}"""))
    }

    @Test fun nowIsTheTaskWithItsClockUntilTheClockEnds() {
        val s = WidgetModel.parse(json())!!
        assertEquals(NowView("Send proposal draft", "Now, 15 min left", "t1", "tasks/t1"), WidgetModel.nowView(s, day, now))
        assertEquals("Now, 1 min left", WidgetModel.nowView(s, day, ms("2026-12-18T11:14") + 20_000).line)
        assertEquals("Now", WidgetModel.nowView(s, day, ms("2026-12-18T11:15")).line)
        // Lunch takes its place for a while, without a tick.
        assertEquals(NowView("Lunch", "Now, until 1:45 pm", null, "today"), WidgetModel.nowView(s, day, ms("2026-12-18T13:10")))
    }

    @Test fun aTaskWithATimeTurnsIntoNowByItself() {
        val t = Task("t9", "Annual report", "Next, at 2:00 pm", ms("2026-12-18T14:00"), ms("2026-12-18T15:30"))
        val s = WidgetModel.parse(json())!!.let { it.copy(scene = emptyList(), next = emptyList(), days = listOf(it.days[0].copy(tasks = listOf(t)))) }
        assertEquals("Next, at 2:00 pm", WidgetModel.nowView(s, day, ms("2026-12-18T13:59")).line)
        assertEquals("Now, 1 hr 30 left", WidgetModel.nowView(s, day, ms("2026-12-18T14:00")).line)
        // Drawn again when it begins, and then every minute until it is over.
        assertEquals(ms("2026-12-18T14:00"), WidgetModel.nextChange(s, day, now))
        assertEquals(ms("2026-12-18T14:01"), WidgetModel.nextChange(s, day, ms("2026-12-18T14:00")))
        assertEquals(ms("2026-12-18T14:01"), WidgetModel.nextChange(s, day, ms("2026-12-18T14:00") + 20_000))
        assertEquals(ms("2026-12-18T15:30"), WidgetModel.nextChange(s, day, ms("2026-12-18T15:29")))
        assertNull(WidgetModel.nextChange(s, day, ms("2026-12-18T15:30")))
    }

    @Test fun tickingATaskMovesOnToTheNextAndThenSaysSo() {
        val once = WidgetModel.markDone(json(), "task", "t1")
        assertEquals("t2", WidgetModel.nowView(WidgetModel.parse(once)!!, day, now).taskId)
        val s = WidgetModel.parse(WidgetModel.markDone(once, "task", "t2"))!!
        val v = WidgetModel.nowView(s, day, now)
        assertNull(v.taskId)
        assertEquals("One small thing is enough", v.title)
        // Gone from tomorrow too.
        assertEquals(listOf("t3"), s.days[1].tasks.map { it.id })
    }

    @Test fun afterMidnightTomorrowsTasksThenAskToOpenTheApp() {
        val s = WidgetModel.parse(json())!!
        val tomorrow = WidgetModel.nowView(s, "2026-12-19", ms("2026-12-19T09:00"))
        assertEquals("t1", tomorrow.taskId)
        assertEquals("Step 1 of 1, open last month’s proposal", tomorrow.line)
        val later = WidgetModel.nowView(s, "2026-12-21", ms("2026-12-21T09:00"))
        assertEquals("A new day", later.title)
        assertNull(later.taskId)
    }

    @Test fun tickingAHabitFillsItsRing() {
        val s = WidgetModel.parse(WidgetModel.markDone(json(), "habit", "pushups"))!!
        val h = s.habits.first { it.id == "pushups" }
        assertTrue(h.done)
        assertEquals(1f, h.progress, 0f)
    }

    @Test fun aNewDayStartsEmptyAndTodayStaysAsItIs() {
        assertEquals(json(), WidgetModel.rollTo(json(), day))
        val s = WidgetModel.parse(WidgetModel.rollTo(json(), "2026-12-19"))!!
        assertEquals("2026-12-19", s.day)
        assertEquals(0, s.steps)
        assertTrue(s.habits.none { it.done || it.progress > 0f })
        assertEquals("0", s.habits[0].text)
        // A tick then belongs to the new day.
        val ticked = WidgetModel.parse(WidgetModel.rollTo(WidgetModel.markDone(WidgetModel.rollTo(json(), "2026-12-19"), "habit", "plank"), "2026-12-19"))!!
        assertTrue(ticked.habits.first { it.id == "plank" }.done)
        // A snapshot never goes back a day.
        assertEquals(json(), WidgetModel.rollTo(json(), "2026-12-17"))
    }

    @Test fun thePictureFollowsTheDay() {
        val s = WidgetModel.parse(json())!!
        fun at(t: String) = WidgetModel.sceneArt(s, ms(t))
        assertEquals(listOf("work-day", "eat-day", "work-night", "sleep-night"), listOf("2026-12-18T11:00", "2026-12-18T13:10", "2026-12-18T18:30", "2026-12-19T04:00").map(::at))
        assertEquals("home-day", WidgetModel.sceneArt(s.copy(scene = emptyList()), now))
    }

    @Test fun theNextPlanMovesOnByItself() {
        val s = WidgetModel.parse(json())!!
        fun at(t: String) = WidgetModel.planView(s, t.take(10), ms(t))
        assertEquals(PlanView("movie-night", "Movie night", "Today, 9:00 pm", "us/plan/mn"), at("2026-12-18T11:00"))
        assertEquals("Tomorrow", at("2026-12-19T08:00").line)
        assertEquals(PlanView("date-day", "Day out", "Today, 5:00 pm", "us/plan/dd"), at("2026-12-20T08:00"))
    }

    @Test fun withNothingPlannedItCountsTheDaysTogether() {
        val s = WidgetModel.parse(json())!!.copy(next = listOf(NextMoment(0, "date-day", "{days}", "Together", "us")))
        assertEquals(PlanView("date-day", "215 days", "Together", "us"), WidgetModel.planView(s, day, now))
        assertEquals("216 days", WidgetModel.planView(s, "2026-12-19", ms("2026-12-19T08:00")).title)
        // Before "made it official" is added there is no number to show.
        assertEquals("Add a plan", WidgetModel.planView(s.copy(since = null), day, now).title)
    }

    @Test fun theDaysTogether() {
        assertEquals(215L, WidgetModel.togetherDays("2026-05-17", day))
        assertEquals(1L, WidgetModel.togetherDays("2026-12-17", day))
        assertNull(WidgetModel.togetherDays("2027-01-01", day))
        assertNull(WidgetModel.togetherDays(null, day))
        assertNull(WidgetModel.togetherDays("soon", day))
        assertEquals("1 day", WidgetModel.daysText(1))
        assertEquals("1,215 days", WidgetModel.daysText(1215))
    }

    /** Every picture the app can send is one it carries (art/phone), and the moving ones have their eight. */
    @Test fun everyPictureExists() {
        val art = File("../../art")
        assertTrue(art.isDirectory)
        for (theme in WidgetModel.THEMES) {
            val s = WidgetModel.parse(json(theme))!!
            val used = (s.scene.map { it.art } + s.next.map { it.art } + listOf("home-day", "date-day", "date-night")).toSet()
            assertTrue(used.size > 6)
            for (a in used) assertTrue("$theme $a", File(art, WidgetModel.still(theme, a).removePrefix("public/art/")).exists())
            for (a in listOf("work-day", "work-night", "read-night", "game-night", "sleep-night"))
                for (n in 1..WidgetModel.FRAMES) assertTrue("$theme $a $n", File(art, "widgets/${WidgetModel.world(theme)}/$a-$n.webp").exists())
        }
        assertEquals("public/art/phone/first-light/night/cinema_1.webp", WidgetModel.still("firstlight", "cinema_1-night"))
        assertEquals("wf_firstlight_work_day_1", WidgetModel.frame("firstlight", "work-day", 1))
    }

    @Test fun actionsAreQueuedAndCleared() {
        val q = JSONArray()
            .put(WidgetModel.action("a", "habit_done", "pushups", day, 1))
            .put(WidgetModel.action("b", "task_done", "t1", day, 2))
        val left = WidgetModel.withoutIds(q, setOf("a"))
        assertEquals(1, left.length())
        assertEquals("b", (left.get(0) as JSONObject).getString("id"))
        assertEquals("task_done", (left.get(0) as JSONObject).getString("type"))
    }

    @Test fun coloursAcceptBothForms() {
        assertEquals(0xFFE9639B, WidgetModel.colour("#E9639B", 0))
        assertEquals(0xDB1E1A17, WidgetModel.colour("#DB1E1A17", 0))
        assertEquals(5L, WidgetModel.colour("nope", 5))
    }

    @Test fun aBackgroundStepsReadReachesTheRingForTheSameDayOnly() {
        val up = WidgetModel.parse(WidgetModel.withSteps(json(), 8_000, day))!!
        assertEquals(8000, up.steps)
        assertEquals("8k", up.habits[0].text)
        assertEquals(0.8f, up.habits[0].progress, 0.001f)
        val full = WidgetModel.parse(WidgetModel.withSteps(json(), 12_345, day))!!
        assertTrue(full.habits[0].done)
        // Fewer steps, or another day: nothing changes.
        assertEquals(json(), WidgetModel.withSteps(json(), 100, day))
        assertEquals(json(), WidgetModel.withSteps(json(), 9_000, "2026-12-19"))
        assertEquals("{bad", WidgetModel.withSteps("{bad", 1, day))
    }

    @Test fun stepSourcesAreSummedPerApp() {
        val list = WidgetModel.summariseSources(
            listOf("com.sec.android.app.shealth" to 1_000L, "com.sec.android.app.shealth" to 3_000L, "com.google.android.apps.fitness" to 2_000L),
        )
        assertEquals(2, list.size)
        assertEquals("com.sec.android.app.shealth", list[0].app)
        assertEquals(2, list[0].records)
        assertEquals(3_000L, list[0].lastEnd)
    }

    @Test fun aCalendarEventThatIsGoneLeavesTheWidget() {
        val json = """{"v":3,"day":"2026-12-22","theme":"vice","scene":[{"from":0,"art":"work-day"},{"from":10,"art":"flight-day","event":"7@10","live":{"title":"Flight to Delhi","line":"Until 12:00","route":"today"}},{"from":20,"art":"sleep-night"}]}"""
        assertEquals(json, WidgetModel.withoutGone(json, setOf("7@10")))
        val s = WidgetModel.parse(WidgetModel.withoutGone(json, setOf("7@99")))!!
        assertEquals(listOf("work-day", "work-day", "sleep-night"), s.scene.map { it.art })
        assertNull(s.scene[1].live)
    }

    @Test fun eventLengths() {
        assertEquals(5_400_000L, com.lifetracker.app.PhoneCalendars.durationMs("P5400S"))
        assertEquals(5_400_000L, com.lifetracker.app.PhoneCalendars.durationMs("PT1H30M"))
        assertEquals(86_400_000L, com.lifetracker.app.PhoneCalendars.durationMs("P1D"))
    }

    @Test
    fun aTickOnAWidgetTurnsItsDotOnTheWatchGreen() {
        val json = """{"v":3,"day":"2026-12-22","days":[],"watch":{"theme":"vice","days":[{"from":0,"to":900,"plans":[{"id":"t1","title":"Lunch","at":500,"doneAt":null},{"id":"t2","title":"Call","at":600,"doneAt":null}]}]}}"""
        val watch = JSONObject(WidgetModel.markDone(json, "task", "t1", 400)).getJSONObject("watch")
        val plans = com.lifetracker.app.watch.WatchModel.parse(watch.toString())!!.days[0].plans
        assertEquals(listOf<Long?>(400, null), plans.map { it.doneAt })
    }

    @Test fun `a tick on the widget is one less on the watch`() {
        val json = """{"v":3,"day":"2026-12-22","days":[],"watch":{"theme":"vice","days":[],"counts":[{"from":0,"open":["t1","t2"],"done":false},{"from":900,"open":["t3"],"done":false}]}}"""
        val counts = com.lifetracker.app.watch.WatchModel.parse(JSONObject(WidgetModel.markDone(json, "task", "t1", 400)).getJSONObject("watch").toString())!!.counts
        assertEquals(listOf(1 to true, 1 to false), counts.map { it.open to it.done })
    }

    @Test fun `new events reach the watch by themselves`() {
        val json = """{"v":3,"day":"2026-12-22","days":[],"calendar":{"busy":null,"skip":["5@300","6@400"]},"watch":{"theme":"vice","days":[{"from":100,"to":500,"plans":[{"id":"t1","title":"Lunch","at":250,"doneAt":null,"until":null,"route":""},{"id":"cal:1@200","title":"Old","at":200,"doneAt":210,"until":null,"route":"today"}]},{"from":500,"to":900,"plans":[]}]}}"""
        val events = listOf(
            Timed("2", "Client review", 200, 260, false),
            Timed("2b", "Client review", 200, 260, false),
            // Made a plan in the app, also when it moved; of a series only that one.
            Timed("5", "Dinner", 320, 380, false),
            Timed("6", "Stand up", 400, 410, true),
            Timed("6", "Stand up", 600, 610, true),
            Timed("9", "Started before", 50, 150, false),
        )
        assertEquals(100L to 900L, WidgetModel.watchSpan(json))
        fun plans(j: String) = com.lifetracker.app.watch.WatchModel.parse(JSONObject(j).getJSONObject("watch").toString())!!.days.map { d -> d.plans.map { "${it.id} ${it.title} ${it.doneAt}" } }
        val next = WidgetModel.withEvents(json, events)
        assertEquals(listOf(listOf("cal:2@200 Client review 260", "t1 Lunch null"), listOf("cal:6@600 Stand up 610")), plans(next))
        assertEquals(next, WidgetModel.withEvents(next, events))
        // Titles hidden; not allowed any more: gone.
        assertTrue(plans(WidgetModel.withEvents(json.replace("\"busy\":null", "\"busy\":\"Busy\""), events)).flatten().none { it.contains("Client") })
        assertEquals(listOf(listOf("t1 Lunch null"), emptyList<String>()), plans(WidgetModel.withEvents(json, emptyList())))
    }
}
