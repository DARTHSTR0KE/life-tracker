package com.lifetracker.app.widgets

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The widgets' pure logic: reading the app's snapshot, ticking Done, rotating lines. */
class WidgetModelTest {
    private val snapshot = """
        {"v":1,"day":"2026-12-18","theme":"skyline","look":"sharp",
         "palette":{"bg":"#FF0A1A22","accent":"#FF32D2EE","header":"#FFD3283F","primary":"#FF32D2EE"},
         "character":{"id":"kai","pose":"wave"},"lines":["a","b","c"],
         "date":"Fri 18 Dec","streak":23,"streakLabel":"nights on patrol","money":"1,840 tokens",
         "level":12,"levelLabel":"Rank 12","xpProgress":0.4,"xpLine":"380 XP to rank 13",
         "habits":[{"id":"walk","label":"Steps","done":false,"progress":0.6},{"id":"pushups","label":"Push-ups","done":false,"progress":0},
                   {"id":"plank","label":"Plank","done":true,"progress":1},{"id":"read","label":"Read","done":false,"progress":0.4}],
         "habitsDone":1,"steps":6412,"stepsTarget":10000,"stepsLine":"3,588 steps to go",
         "upNext":[{"kind":"task","id":"t1","title":"Send the deck","sub":"","eyebrow":"Now"},
                   {"kind":"habit","id":"pushups","title":"Push-ups","sub":"","eyebrow":""},
                   {"kind":"open","id":"books","title":"Read","sub":"","eyebrow":""}],
         "doFirst":{"label":"Emergency","line":"All clear"},"book":null,"game":{"label":"Games","title":"G","line":"71%","progress":0.71},
         "week":[{"label":"M","mark":"full","today":false}],"timer":{"endsAt":123,"title":"Deck","label":"On the case","sessionId":"f1"},
         "words":{"done":"Done","later":"Later"}}
    """.trimIndent()

    @Test fun readsTheSnapshot() {
        val s = WidgetModel.parse(snapshot)!!
        assertEquals("skyline", s.theme)
        assertTrue(s.sharp)
        assertEquals(0xFF0A1A22, s.palette.bg)
        assertEquals(0xFFD3283F, s.palette.header)
        // Missing colours fall back to the defaults instead of failing.
        assertEquals(WidgetModel.DEFAULT_PALETTE.text, s.palette.text)
        assertEquals("kai", s.character)
        assertEquals("wave", s.pose)
        assertEquals("t1", s.now?.id)
        assertNull(s.book)
        assertEquals(0.71f, s.game!!.progress, 0.001f)
        assertEquals("f1", s.timer?.sessionId)
        assertEquals("Later", s.word("later"))
        assertEquals("x", s.word("missing", "x"))
    }

    @Test fun noSnapshotOrBadJsonGivesNull() {
        assertNull(WidgetModel.parse(null))
        assertNull(WidgetModel.parse(""))
        assertNull(WidgetModel.parse("{not json"))
    }

    @Test fun doneOnAHabitTicksItAndDropsItFromTheQueue() {
        val s = WidgetModel.parse(WidgetModel.markDone(snapshot, "habit", "pushups"))!!
        assertTrue(s.habits.first { it.id == "pushups" }.done)
        assertEquals(1f, s.habits.first { it.id == "pushups" }.progress, 0f)
        assertEquals(2, s.habitsDone)
        assertEquals(listOf("t1", "books"), s.upNext.map { it.id })
    }

    @Test fun doneTwiceCountsOnce() {
        val once = WidgetModel.markDone(snapshot, "habit", "pushups")
        val twice = WidgetModel.parse(WidgetModel.markDone(once, "habit", "pushups"))!!
        assertEquals(2, twice.habitsDone)
    }

    @Test fun doneOnATaskMovesTheQueueOn() {
        val s = WidgetModel.parse(WidgetModel.markDone(snapshot, "task", "t1"))!!
        assertEquals("pushups", s.now?.id)
        assertEquals(1, s.habitsDone)
    }

    @Test fun stoppingTheTimerClearsIt() {
        assertNull(WidgetModel.parse(WidgetModel.markDone(snapshot, "timer", "f1"))!!.timer)
    }

    @Test fun linesRotateEveryFifteenMinutes() {
        val l = listOf("a", "b", "c")
        val q = 15 * 60_000L
        assertEquals("a", WidgetModel.lineAt(l, 0))
        assertEquals("a", WidgetModel.lineAt(l, q - 1))
        assertEquals("b", WidgetModel.lineAt(l, q))
        assertEquals("a", WidgetModel.lineAt(l, 3 * q))
        assertEquals("", WidgetModel.lineAt(emptyList(), q))
    }

    @Test fun actionsAreQueuedAndCleared() {
        val q = JSONArray()
            .put(WidgetModel.action("a", "habit_done", "pushups", "2026-12-18", 1))
            .put(WidgetModel.action("b", "task_done", "t1", "2026-12-18", 2))
        val left = WidgetModel.withoutIds(q, setOf("a"))
        assertEquals(1, left.length())
        assertEquals("b", (left.get(0) as JSONObject).getString("id"))
        assertEquals("task_done", (left.get(0) as JSONObject).getString("type"))
    }

    @Test fun laterWrapsAround() {
        assertEquals(0, WidgetModel.laterIndex(3, 3))
        assertEquals(2, WidgetModel.laterIndex(5, 3))
        assertEquals(0, WidgetModel.laterIndex(4, 0))
        assertFalse(WidgetModel.laterIndex(7, 4) >= 4)
    }

    @Test fun coloursAcceptBothForms() {
        assertEquals(0xFFE9639B, WidgetModel.colour("#E9639B", 0))
        assertEquals(0xDB1E1A17, WidgetModel.colour("#DB1E1A17", 0))
        assertEquals(5L, WidgetModel.colour("nope", 5))
    }

    /** The snapshots written by src/rules/widgets.fixtures.test.ts: what the app really sends. */
    @Test fun readsTheAppsSnapshotInEveryTheme() {
        val chars = mapOf("vice" to "rio", "firstlight" to "ash", "skyline" to "kai", "frontier" to "cole")
        for ((theme, character) in chars) {
            val json = javaClass.classLoader!!.getResource("widget-snapshots/$theme.json")!!.readText()
            val s = WidgetModel.parse(json)!!
            assertEquals(theme, s.theme)
            assertEquals(theme != "vice", s.sharp)
            assertEquals(character, s.character)
            assertEquals(4, s.habits.size)
            assertEquals(7, s.week.size)
            assertTrue(s.upNext.isNotEmpty())
            assertTrue(s.palette.bg != WidgetModel.DEFAULT_PALETTE.bg || theme == "vice")
        }
    }

    /** The special-day widgets' part of the snapshot (src/rules/coupleWidgets.ts). */
    @Test fun readsTheCoupleWidgets() {
        val json = javaClass.classLoader!!.getResource("widget-snapshots/firstlight.json")!!.readText()
        val c = WidgetModel.parse(json)!!.couple!!
        assertEquals("firstlight", c.theme)
        assertEquals("Coony", c.partner)
        assertEquals(215, c.together)
        assertEquals("215 days together", c.togetherLine)
        assertEquals("movie", c.movie.scene)
        assertTrue((c.movie.startsAt ?: 0L) > 0L)
        assertEquals(null, c.date.startsAt)
        // The movie night widget is gone; its scene falls back to the couple together.
        assertEquals("couple_firstlight_together", WidgetModel.coupleArt(c.theme, c.movie.scene))
        assertEquals("couple_vice_together", WidgetModel.coupleArt("other", "nope"))
        // Older snapshots without the couple still read.
        assertEquals(null, WidgetModel.parse("{\"day\":\"2026-12-18\"}")!!.couple)
    }

    @Test fun aBackgroundStepsReadReachesTheWidgetForTheSameDayOnly() {
        val words = """{"stepsToGo":"{n} steps to go","stepsDone":"Patrol walked"}"""
        val json = JSONObject(snapshot).put("words", JSONObject(words)).toString()
        // Same day, more steps: the number, the line and the ring move.
        val up = WidgetModel.parse(WidgetModel.withSteps(json, 8_000, "2026-12-18"))!!
        assertEquals(8000, up.steps)
        assertEquals("2,000 steps to go", up.stepsLine)
        assertEquals(0.8f, up.habits.first { it.id == "walk" }.progress, 0.001f)
        // Never lower.
        assertEquals(6412, WidgetModel.parse(WidgetModel.withSteps(json, 5_000, "2026-12-18"))!!.steps)
        // Another day's reading leaves the snapshot alone.
        assertEquals(6412, WidgetModel.parse(WidgetModel.withSteps(json, 9_000, "2026-12-19"))!!.steps)
        // Reaching the target ticks the walk.
        val done = WidgetModel.parse(WidgetModel.withSteps(json, 10_200, "2026-12-18"))!!
        assertTrue(done.habits.first { it.id == "walk" }.done)
        assertEquals(2, done.habitsDone)
        assertEquals("Patrol walked", done.stepsLine)
    }

    @Test fun stepsFromAnEarlierDayShowAsZeroToday() {
        val s = WidgetModel.parse(snapshot)!!
        assertEquals(6412, WidgetModel.stepsToday(s, "2026-12-18"))
        assertEquals(0, WidgetModel.stepsToday(s, "2026-12-19"))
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

    @Test fun buttonsHaveTheirOwnWidthSoTheNameKeepsTheRest() {
        // A 4x4 widget row is about 300 dp; the button must leave the name most of it.
        assertTrue(WidgetModel.buttonWidthDp("Done") in 64..120)
        assertTrue(WidgetModel.buttonWidthDp("Confirm Push-ups and more words") <= 120)
    }

    @Test fun aSnapshotFromAnEarlierDayStartsTodayEmpty() {
        val s = WidgetModel.parse(snapshot)!!
        val same = WidgetModel.forToday(s, "2026-12-18")
        assertEquals(s, same)
        val next = WidgetModel.forToday(s, "2026-12-19")
        assertEquals(0, next.steps)
        assertEquals(0, next.habitsDone)
        assertTrue(next.habits.none { it.done || it.progress > 0f })
    }

    @Test fun mediaCarriesItsCoverFileAndStatus() {
        val json = JSONObject(snapshot)
            .put("book", JSONObject().put("label", "Reading").put("title", "The Midnight Library").put("line", "p. 136 of 320").put("progress", 0.4)
                .put("cover", "cover-1a2b3c.png").put("coverUrl", "https://covers.openlibrary.org/b/id/1-M.jpg"))
            .toString()
        val s = WidgetModel.parse(json)!!
        assertEquals("cover-1a2b3c.png", s.book!!.cover)
        assertEquals("https://covers.openlibrary.org/b/id/1-M.jpg", s.book!!.coverUrl)
        assertNull(s.game!!.cover)
    }

    @Test fun onlyPlainCoverFileNamesAreAccepted() {
        assertTrue(WidgetModel.safeCoverName("cover-1a2b3c.png"))
        assertFalse(WidgetModel.safeCoverName("../prefs.xml"))
        assertFalse(WidgetModel.safeCoverName("cover-x/y.png"))
        assertFalse(WidgetModel.safeCoverName(null))
    }
}
