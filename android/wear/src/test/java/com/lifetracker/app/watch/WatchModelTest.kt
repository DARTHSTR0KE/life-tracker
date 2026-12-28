package com.lifetracker.app.watch

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneId

class WatchModelTest {
    private val fixture = JSONObject(javaClass.getResource("/watch-part.json")!!.readText())
    private val part = WatchModel.parse(fixture.getJSONObject("part").toString())!!
    private val zone = ZoneId.of("Asia/Kolkata")

    private fun at(s: String) = OffsetDateTime.parse("$s:00+05:30").toInstant().toEpochMilli()
    private fun minute(ms: Long) = Instant.ofEpochMilli(ms).atZone(zone).let { it.hour * 60 + it.minute }
    private fun line(s: String, p: WatchPart = part) = at(s).let { WatchModel.next(p, it, minute(it)) }
    private fun looks(s: String) = WatchModel.dots(part, at(s), ::minute).map { it.look }

    @Test fun `the car and dots use the same angles as the app and the face`() {
        val angles = fixture.getJSONArray("angles")
        for (i in 0 until angles.length()) {
            val (minute, want) = angles.getJSONArray(i).let { it.getInt(0) to it.getDouble(1) }
            assertEquals("$minute", want, WatchModel.angle(WatchModel.roadHour(minute)), 1e-9)
        }
    }

    @Test fun `what is next moves on by itself`() {
        assertEquals("Lunch", line("2026-12-22T10:24")!!.title)
        assertEquals(at("2026-12-22T13:00"), line("2026-12-22T10:24")!!.at)
        assertEquals("tasks?task=lunch", line("2026-12-22T10:24")!!.route)
        // From the calendar, like a plan.
        assertEquals("Client review", line("2026-12-22T13:00")!!.title)
        assertEquals("Dinner at Oasis", line("2026-12-22T15:00")!!.title)
        assertEquals("Upload", line("2026-12-22T20:30")!!.title)
        // It belongs to this evening, after midnight too.
        assertEquals("Upload", line("2026-12-23T00:10")!!.title)
        assertEquals("All done", line("2026-12-23T00:31")!!.title)
    }

    @Test fun `goodnight from two, and nothing old after that`() {
        assertEquals("Good night", line("2026-12-23T02:00")!!.title)
        assertEquals("Good night", line("2026-12-23T04:00")!!.title)
        // Tomorrow is a date day: the gym waits, as it does on Today.
        assertEquals("Date day", line("2026-12-23T09:00")!!.title)
        assertEquals(6, looks("2026-12-23T01:59").size)
        assertEquals(listOf(DotLook.NEXT), looks("2026-12-23T02:00"))
    }

    @Test fun `a date stays on the face while it is on`() {
        assertEquals("Date day", line("2026-12-23T10:30")!!.title)
        // Once it is on, that they are together, without its time.
        assertEquals("Together", line("2026-12-23T17:10")!!.title)
        assertNull(line("2026-12-23T17:10")!!.at)
        assertEquals("Together", line("2026-12-24T00:30")!!.title)
    }

    @Test fun `nothing planned, all done, and a day nobody told us about`() {
        val empty = part.copy(days = listOf(part.days[0].copy(plans = emptyList())))
        assertEquals("2 to do", line("2026-12-22T12:00", empty)!!.title)
        val none = empty.copy(counts = emptyList())
        assertEquals("Free day", line("2026-12-22T12:00", none)!!.title)
        assertEquals("All done", line("2026-12-22T12:00", none.copy(counts = listOf(DayCount(0, 0, true))))!!.title)
        val dinner = part.copy(days = listOf(part.days[0].copy(plans = part.days[0].plans.filter { it.id == "dinner" })))
        assertEquals("Dinner at Oasis", line("2026-12-22T21:00", dinner)!!.title)
        assertEquals("2 to do", line("2026-12-22T22:00", dinner)!!.title)
        assertEquals("All done", line("2026-12-22T22:00", dinner.copy(counts = emptyList()))!!.title)
        assertNull(line("2026-12-25T12:00"))
        assertTrue(looks("2026-12-25T12:00").isEmpty())
    }

    @Test fun `how many are left goes with the plan, by the date it is, and not while he sleeps`() {
        assertEquals("2 left", line("2026-12-22T10:24")!!.left)
        assertEquals("2 left", line("2026-12-22T23:59")!!.left)
        // The next date has none open: it is a date day.
        assertNull(line("2026-12-23T00:10")!!.left)
        assertNull(line("2026-12-23T04:00")!!.left)
        assertNull(line("2026-12-22T22:30", part.copy(days = listOf(part.days[0].copy(plans = emptyList()))))!!.left)
        assertTrue(at("2026-12-23T00:00") in WatchModel.changes(part, at("2026-12-22T10:24"), ::minute))
    }

    @Test fun `a watch app from before this one says how many too`() {
        val json = fixture.getJSONObject("part").toString()
        val w = JSONObject(WatchModel.withWords(json, at("2026-12-22T10:24"))).getJSONObject("words")
        assertEquals("2 to do", w.getString("free"))
        assertEquals("2 to do", w.getString("done"))
        assertEquals(json, WatchModel.withWords(json, at("2026-12-23T10:24")))
        // And this app reads what a phone from before sent.
        val old = JSONObject(json).apply { remove("say"); remove("counts") }.toString()
        assertEquals("All done", line("2026-12-23T00:31", WatchModel.parse(old)!!)!!.title)
        assertNull(line("2026-12-22T10:24", WatchModel.parse(old)!!)!!.left)
    }

    @Test fun `an early plan is said while he sleeps`() {
        val flight = part.copy(days = listOf(part.days[0], part.days[1].copy(plans = listOf(WatchPlan("f", "Flight", at("2026-12-23T06:15"), null, null, "")))))
        assertEquals("All done", line("2026-12-23T01:59", flight)!!.title)
        assertEquals("Flight", line("2026-12-23T02:00", flight)!!.title)
    }

    @Test fun `dots, done, next, later and passed`() {
        assertEquals(listOf(DotLook.DONE, DotLook.PASSED, DotLook.NEXT, DotLook.LATER, DotLook.LATER, DotLook.LATER), looks("2026-12-22T10:24"))
        // The meeting is green when it is over.
        assertEquals(DotLook.PASSED, looks("2026-12-22T15:30")[3])
        assertEquals(DotLook.DONE, looks("2026-12-22T16:00")[3])
        // Before he ticked it, it was only passed; dinner is done when it is over.
        assertEquals(DotLook.PASSED, looks("2026-12-22T09:45")[0])
        assertEquals(listOf(DotLook.PASSED, DotLook.NEXT), looks("2026-12-22T21:00").takeLast(2))
        assertEquals(listOf(DotLook.DONE, DotLook.NEXT), looks("2026-12-22T22:00").takeLast(2))
        val late = WatchModel.dots(part, at("2026-12-22T10:24"), ::minute).last()
        assertEquals(210 + 15.5 / 17 * 300, late.angle, 1e-9)
    }

    @Test fun `every change is known ahead`() {
        val now = at("2026-12-22T10:24")
        val times = WatchModel.changes(part, now, ::minute)
        assertEquals(times.sorted().distinct(), times)
        assertEquals(at("2026-12-22T13:00"), times.first())
        assertEquals(at("2026-12-24T02:00"), times.last())
        // Between two of them nothing changes.
        val all = (listOf(now) + times).zipWithNext()
        for ((from, to) in all) for (t in from until to step 5 * 60_000L) {
            assertEquals(WatchModel.next(part, from, minute(from)), WatchModel.next(part, t, minute(t)))
            assertEquals(WatchModel.dots(part, from, ::minute), WatchModel.dots(part, t, ::minute))
        }
        assertTrue(all.size < 30)
    }

    @Test fun `the title gives way, never the time`() {
        val fits = { s: String -> s.length <= 16 }
        assertEquals("Lunch, 1:00 pm", WatchModel.fit("Lunch", "1:00 pm", fits))
        assertEquals("Call t…, 4:00 pm", WatchModel.fit("Call the bank", "4:00 pm", fits))
        assertEquals("All done", WatchModel.fit("All done", null, fits))
        assertFalse(WatchModel.fit("Party 🎉🎉🎉🎉🎉", "8:00 pm", fits).contains("\uD83C…"))
        assertEquals("1:00 pm", WatchModel.fit("Lunch", "1:00 pm") { it == "1:00 pm" })
    }

    @Test fun `the picture and the light are the phone's, and after its list the sun's`() {
        fun value(s: String) = WatchModel.pictureAt(part, at(s))?.value
        assertEquals(30, value("2026-12-22T10:24"))
        assertEquals(30, value("2026-12-22T12:59"))
        assertEquals(16, value("2026-12-22T13:00"))
        assertEquals(51, value("2026-12-22T21:00"))
        assertEquals(27, value("2026-12-23T04:00"))
        assertEquals(2, value("2026-12-23T23:29"))
        assertNull(value("2026-12-23T23:30"))
        // At night on the phone: at night here, whatever the sun does. Without the phone: with the sun.
        fun night(s: String, p: WatchPart = part) = WatchModel.nightAt(p, at(s), minute(at(s)), Instant.ofEpochMilli(at(s)).atZone(zone).dayOfYear)
        assertFalse(night("2026-12-23T22:00"))
        val alone = part.copy(now = emptyList(), nowTo = 0)
        assertEquals(listOf(true, false, false, true, true), listOf("05:59", "06:00", "18:00", "18:30", "22:00").map { night("2026-12-22T$it", alone) })
        // An older phone app says nothing about it.
        val old = JSONObject(fixture.getJSONObject("part").toString()).apply { remove("now"); remove("nowTo") }.toString()
        assertNull(WatchModel.pictureAt(WatchModel.parse(old)!!, at("2026-12-22T10:24")))
        // Every change of it is known ahead.
        val times = WatchModel.changes(part, at("2026-12-22T10:24"), ::minute)
        assertTrue(listOf("2026-12-22T18:05", "2026-12-23T09:00", "2026-12-23T23:30").all { at(it) in times })
        assertTrue(at("2026-12-22T18:30") in WatchModel.changes(alone, at("2026-12-22T10:24"), ::minute))
    }

    @Test fun `the face that moves a day for two, on time and back`() {
        assertEquals("vice", WatchModel.faceAt(part, at("2026-12-23T16:59")))
        assertEquals("vicespecial", WatchModel.faceAt(part, at("2026-12-23T17:00")))
        assertEquals("vicespecial", WatchModel.faceAt(part, at("2026-12-23T23:29")))
        assertEquals("vice", WatchModel.faceAt(part, at("2026-12-23T23:30")))
        assertEquals(at("2026-12-23T17:00"), WatchModel.nextChange(part, at("2026-12-22T10:24")))
        assertNull(WatchModel.nextChange(part, at("2026-12-24T02:00")))
    }

    @Test fun `at most two faces wait on the watch`() {
        assertEquals(listOf("vice", "vicespecial"), WatchModel.ready(part, at("2026-12-22T10:24")))
        assertEquals(listOf("vicespecial", "vice"), WatchModel.ready(part, at("2026-12-23T18:00")))
        assertEquals(listOf("vice"), WatchModel.ready(part, at("2026-12-25T10:00")))
    }

    @Test fun `a face is only sent when the watch does not have this drawing of it`() {
        val now = at("2026-12-22T10:24")
        val files = listOf("vice", "vicespecial", "skyline").map { FaceFile(it, "$it.apk", 5, "h-$it", "t") }
        fun names(s: WatchModel.State?) = WatchModel.missing(part, now, files, s).map { it.name }
        assertEquals(listOf("vice", "vicespecial"), names(null))
        val s = WatchModel.State("vice", "h-vice", true, mapOf("vicespecial" to "h-vicespecial"), 5, null)
        assertEquals(emptyList<String>(), names(s))
        assertEquals(listOf("vicespecial"), names(s.copy(have = mapOf("vicespecial" to "older"))))
        assertEquals(listOf("vice"), names(s.copy(onHash = "older")))
        assertEquals(s, WatchModel.parseState(WatchModel.stateJson(s)))
        // The app from before didn't say what it knows.
        assertEquals(1, WatchModel.parseState("""{"active":true,"app":5}""")!!.knows)
    }

    @Test fun `only our own names, and nothing breaks on nonsense`() {
        assertTrue(WatchModel.safeName("skylinespecial"))
        for (n in listOf(null, "", "../vice", "vice/", "vicespecials", "special")) assertFalse("$n", WatchModel.safeName(n))
        for (j in listOf(null, "", "{", "[]", "{}", "{\"theme\":\"pink\"}")) assertNull(WatchModel.parse(j))
        assertNull(WatchModel.parseState("{"))
        assertTrue(WatchModel.parseFaces("nope").isEmpty())
        assertTrue(WatchModel.parseFaces("""{"faces":[{"name":"vice","file":"../x.apk","token":"t"}]}""").isEmpty())
    }

    @Test fun `a task with a time comes twice, and an hour later when he says so`() {
        val start = at("2026-12-22T15:00")
        val soon = WatchAsk("task:t:2026-12-22:15:00", "task", start - 600_000, start, "Call the bank", "t", "", start)
        val then = soon.copy(key = "${soon.key}:now", at = start, until = start + 1_200_000)
        val p = part.copy(asks = listOf(soon, then))
        fun on(s: String, done: Set<String> = emptySet(), again: Map<String, Long> = emptyMap()) = WatchModel.askAt(p, at(s), done, again)
        assertNull(on("2026-12-22T14:49"))
        assertEquals(soon, on("2026-12-22T14:50"))
        assertEquals(then, on("2026-12-22T15:00"))
        assertNull(on("2026-12-22T15:20"))
        assertEquals(start, WatchModel.nextAsk(p, at("2026-12-22T14:50"), emptySet(), emptyMap()))
        val later = listOf(soon, then).associate { it.key to it.at + 3_600_000 }
        assertNull(on("2026-12-22T15:05", again = later))
        assertEquals(at("2026-12-22T16:00"), on("2026-12-22T15:50", again = later)!!.start)
        assertEquals(then.key, on("2026-12-22T16:10", again = later)!!.key)
        assertEquals(at("2026-12-22T15:50"), WatchModel.nextAsk(p, at("2026-12-22T15:05"), emptySet(), later))
    }

    @Test fun `a watch app that doesn't know tasks doesn't get them`() {
        val json = JSONObject(fixture.getJSONObject("part").toString()).put("asks", org.json.JSONArray("""[{"key":"a","kind":"task"},{"key":"b","kind":"leave"}]""")).toString()
        assertEquals(listOf("b"), WatchModel.parse(WatchModel.asksFor(json, 3))!!.asks.map { it.key })
        assertEquals(2, WatchModel.parse(WatchModel.asksFor(json, 4))!!.asks.size)
        // Meetings came with the watch app that buzzes by itself.
        val meet = JSONObject(json).put("asks", org.json.JSONArray("""[{"key":"m","kind":"meeting"}]""")).toString()
        assertEquals(listOf(0, 0, 1), listOf(3, 4, 5).map { WatchModel.parse(WatchModel.asksFor(meet, it))!!.asks.size })
    }

    @Test fun `a test goes the way of a question, and the watch says how it went`() {
        val now = at("2026-12-22T10:24")
        val key = WatchModel.testKey(now)
        val json = WatchModel.withTest(fixture.getJSONObject("part").toString(), key, now)
        val p = WatchModel.parse(json)!!
        assertEquals(key, WatchModel.askAt(p, now, emptySet(), emptyMap())!!.key)
        assertNull(WatchModel.askAt(p, now, setOf(key), emptyMap()))
        assertNull(WatchModel.askAt(p, now + WatchModel.TEST_MS, emptySet(), emptyMap()))
        // An older watch app would ask "How's it going?" instead.
        assertTrue(WatchModel.parse(WatchModel.asksFor(json, 3))!!.asks.none { it.kind == WatchModel.TEST })
    }

    @Test fun `it says whether it buzzed, and why not`() {
        val key = "task:t:2026-12-22:15:00:now"
        assertEquals(WatchModel.Report(key, null), WatchModel.parseReport(WatchModel.rangText(key)))
        for (why in listOf(WatchModel.OFF, WatchModel.CHARGING, WatchModel.THEATRE, WatchModel.BEDTIME, WatchModel.DND)) assertEquals(WatchModel.Report(key, why), WatchModel.parseReport(WatchModel.silentText(key, why)))
        assertNull(WatchModel.parseReport("asked:ask:t"))
        fun why(off: Boolean = false, charging: Boolean = false, theatre: Boolean = false, bedtime: Boolean = false, quiet: Boolean = false) = WatchModel.whyNot(off, charging, theatre, bedtime, quiet)
        assertNull(why())
        assertEquals("off", why(off = true, charging = true, quiet = true))
        assertEquals("charging", why(charging = true))
        // Bedtime and theatre mode switch Do not disturb on too: their own name says more.
        assertEquals("bedtime", why(bedtime = true, quiet = true, charging = true))
        assertEquals("theatre", why(theatre = true, quiet = true))
        assertEquals("dnd", why(quiet = true))
    }

    @Test fun `three at the same time are one buzz with three names`() {
        val t = at("2026-12-22T15:00")
        fun task(id: String, title: String, at: Long = t) = WatchAsk("task:$id:now", "task", at, at + 1_200_000, title, id, "", at)
        val p = part.copy(asks = listOf(task("a", "Call the bank"), task("b", "Gym"), task("c", "Send the deck"), task("d", "Later", t + 60_000), WatchAsk("meet:x", "meeting", t, t + 600_000, "Review", "cal:x", "", t + 300_000)))
        val all = WatchModel.together(p, t, emptySet(), emptyMap())
        assertEquals("Call the bank, Gym and Send the deck", WatchModel.names(all.map { it.line }))
        assertEquals(listOf("b", "c"), WatchModel.together(p, t, setOf("task:a:now"), emptyMap()).map { it.target })
        assertEquals(listOf("Review", ""), listOf(WatchModel.names(listOf("Review")), WatchModel.names(emptyList())))
    }

    @Test fun `the two numbers of a day, with the examples of the app`() {
        val cases = org.json.JSONArray(java.io.File("../../src/rules/count.fixture.json").readText())
        assertTrue(cases.length() > 4)
        for (i in 0 until cases.length()) cases.getJSONObject(i).let { assertEquals(if (it.isNull("words")) null else it.getString("words"), WatchModel.countWords(it.getInt("todo"), it.getInt("meetings"), it.getBoolean("had"))) }
        val none = part.copy(days = listOf(part.days[0].copy(plans = emptyList())))
        assertEquals("2 to do, 3 meetings", line("2026-12-22T12:00", none.copy(counts = listOf(DayCount(0, 2, false, 3))))!!.title)
        assertEquals("1 meeting", line("2026-12-22T12:00", none.copy(counts = listOf(DayCount(0, 0, true, 1))))!!.title)
    }

    @Test fun `what the phone rang for already is known to the watch`() {
        val json = fixture.getJSONObject("part").toString()
        assertEquals(setOf("a:1", "b"), WatchModel.parse(WatchModel.withSaid(json, listOf("a:1", "b")))!!.said)
        assertEquals(json, WatchModel.withSaid(json, emptyList()))
    }

    @Test fun `the mentor's line goes with the question, and an older phone sends none`() {
        fun asks(more: String) = WatchModel.parse("{\"theme\":\"vice\",\"asks\":[{\"key\":\"round:r:1\",\"kind\":\"ask\",\"at\":1,\"until\":2,\"line\":\"x\",\"target\":\"r\"$more}]}")
        assertEquals("", asks("")?.asks?.single()?.say)
        assertEquals(-1, asks("")?.asks?.single()?.nr)
        assertEquals("Where are we?" to 1, asks(",\"say\":\"Where are we?\",\"nr\":1")?.asks?.single()?.let { it.say to it.nr })
    }

    @Test fun `it asks at its minute, once, and again when he says so`() {
        val t = at("2026-12-22T10:00")
        val min = 60_000L
        val leave = WatchAsk("leave:p", "leave", t, t + 40 * min, "Ferry at 10:40", "p", "the ferry", t + 40 * min)
        val held = WatchAsk("held:r:1", "held", t + 60 * min, t + 180 * min, "“Annual report”", "r", "", 0)
        val p = part.copy(asks = listOf(leave, held))
        val none = emptyMap<String, Long>()
        assertNull(WatchModel.askAt(p, t - 1, emptySet(), none))
        assertEquals(leave, WatchModel.askAt(p, t, emptySet(), none))
        // Leaving is said until it starts; a question only for a while.
        assertEquals(leave, WatchModel.askAt(p, t + 39 * min, emptySet(), none))
        assertNull(WatchModel.askAt(p, t + 40 * min, emptySet(), none))
        assertNull(WatchModel.askAt(p, t + 85 * min, emptySet(), none))
        // "In 5 minutes".
        val again = mapOf("leave:p" to t + 5 * min)
        assertNull(WatchModel.askAt(p, t + min, emptySet(), again))
        assertEquals(t + 5 * min, WatchModel.nextAsk(p, t + min, emptySet(), again))
        // Answered: the next one.
        assertNull(WatchModel.askAt(p, t, setOf("leave:p"), none))
        assertEquals(t + 60 * min, WatchModel.nextAsk(p, t, setOf("leave:p"), none))
        assertEquals(held, WatchModel.holding(p, t, emptySet()))
        assertNull(WatchModel.holding(p, t, setOf("held:r:1")))
    }

    @Test fun `an older phone sends no questions, and an answer is read back`() {
        assertTrue(part.asks.isEmpty())
        assertNull(part.clock)
        assertEquals("good:r" to 5L, WatchModel.parseAnswer("""{"target":"good:r","ts":5}"""))
        assertNull(WatchModel.parseAnswer("{}"))
        assertNull(WatchModel.parseAnswer("nonsense"))
    }

    /** The same as src/rules/clock12.test.ts. */
    @Test fun twelveHours() {
        assertEquals(listOf("12:00 am", "12:00 pm", "3:30 pm", "12:30 am", "9:05 am"), listOf(0, 720, 930, 1470, 545).map(Clock12::say))
        assertEquals(listOf("3:30 to 4:15 pm", "11:30 am to 12:15 pm"), listOf(Clock12.span(930, 975), Clock12.span(690, 735)))
        assertEquals("3:30 pm", Clock12.at(at("2026-12-22T15:30"), java.time.ZoneId.of("Asia/Kolkata")))
    }
}
