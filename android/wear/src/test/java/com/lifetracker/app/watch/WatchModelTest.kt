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
        assertEquals("Dinner at Oasis", line("2026-12-22T13:00")!!.title)
        assertEquals("Upload", line("2026-12-22T20:30")!!.title)
        // It belongs to this evening, after midnight too.
        assertEquals("Upload", line("2026-12-23T00:10")!!.title)
        assertEquals("All done", line("2026-12-23T00:31")!!.title)
    }

    @Test fun `goodnight from two, and nothing old after three`() {
        assertEquals("Goodnight", line("2026-12-23T02:00")!!.title)
        assertEquals("Goodnight", line("2026-12-23T04:00")!!.title)
        // Tomorrow is a date day: the gym waits, as it does on Today.
        assertEquals("Coony", line("2026-12-23T09:00")!!.title)
        assertEquals(5, looks("2026-12-23T02:59").size)
        assertEquals(listOf(DotLook.NEXT), looks("2026-12-23T03:00"))
    }

    @Test fun `a date stays on the face while it is on`() {
        assertEquals("Coony", line("2026-12-23T10:30")!!.title)
        assertEquals("Coony", line("2026-12-23T17:10")!!.title)
        assertEquals("Coony", line("2026-12-24T00:30")!!.title)
    }

    @Test fun `nothing planned, all done, and a day nobody told us about`() {
        val empty = part.copy(days = listOf(part.days[0].copy(plans = emptyList())))
        assertEquals("Free day", line("2026-12-22T12:00", empty)!!.title)
        val dinner = part.copy(days = listOf(part.days[0].copy(plans = part.days[0].plans.filter { it.id == "dinner" })))
        assertEquals("Dinner at Oasis", line("2026-12-22T21:00", dinner)!!.title)
        assertEquals("All done", line("2026-12-22T22:00", dinner)!!.title)
        assertNull(line("2026-12-25T12:00"))
        assertTrue(looks("2026-12-25T12:00").isEmpty())
    }

    @Test fun `an early plan is said while he sleeps`() {
        val flight = part.copy(days = listOf(part.days[0], part.days[1].copy(plans = listOf(WatchPlan("f", "Flight", at("2026-12-23T06:15"), null, null, "")))))
        assertEquals("Flight", line("2026-12-23T04:00", flight)!!.title)
        assertEquals("Goodnight", line("2026-12-23T02:30", flight)!!.title)
    }

    @Test fun `dots, done, next, later and passed`() {
        assertEquals(listOf(DotLook.DONE, DotLook.PASSED, DotLook.NEXT, DotLook.LATER, DotLook.LATER), looks("2026-12-22T10:24"))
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
        assertEquals(at("2026-12-24T03:00"), times.last())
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
        assertEquals("Lunch, 13:00", WatchModel.fit("Lunch", "13:00", fits))
        assertEquals("Call the…, 16:00", WatchModel.fit("Call the bank", "16:00", fits))
        assertEquals("All done", WatchModel.fit("All done", null, fits))
        assertFalse(WatchModel.fit("Party 🎉🎉🎉🎉🎉", "20:00", fits).contains("\uD83C…"))
        assertEquals("13:00", WatchModel.fit("Lunch", "13:00") { it == "13:00" })
    }

    @Test fun `the face for a date day, on time and back`() {
        assertEquals("vice", WatchModel.faceAt(part, at("2026-12-23T16:59")))
        assertEquals("vicedate", WatchModel.faceAt(part, at("2026-12-23T17:00")))
        assertEquals("vicedate", WatchModel.faceAt(part, at("2026-12-24T02:59")))
        assertEquals("vice", WatchModel.faceAt(part, at("2026-12-24T03:00")))
        assertEquals(at("2026-12-23T17:00"), WatchModel.nextChange(part, at("2026-12-22T10:24")))
        assertNull(WatchModel.nextChange(part, at("2026-12-24T03:00")))
    }

    @Test fun `at most two faces wait on the watch`() {
        assertEquals(listOf("vice", "vicedate"), WatchModel.ready(part, at("2026-12-22T10:24")))
        assertEquals(listOf("vicedate", "vice"), WatchModel.ready(part, at("2026-12-23T18:00")))
        assertEquals(listOf("vice"), WatchModel.ready(part, at("2026-12-25T10:00")))
        val busy = part.copy(faces = listOf("", "date", "", "movie", "", "apart").mapIndexed { i, k -> FaceFrom(i * 1000L, k) })
        assertEquals(listOf("vice", "vicedate"), WatchModel.ready(busy, 10))
        assertEquals(listOf("vice", "vicemovie"), WatchModel.ready(busy, 2500))
    }

    @Test fun `a face is only sent when the watch does not have this drawing of it`() {
        val now = at("2026-12-22T10:24")
        val files = listOf("vice", "vicedate", "skyline").map { FaceFile(it, "$it.apk", 5, "h-$it", "t") }
        fun names(s: WatchModel.State?) = WatchModel.missing(part, now, files, s).map { it.name }
        assertEquals(listOf("vice", "vicedate"), names(null))
        val s = WatchModel.State("vice", "h-vice", true, mapOf("vicedate" to "h-vicedate"), 5, null)
        assertEquals(emptyList<String>(), names(s))
        assertEquals(listOf("vicedate"), names(s.copy(have = mapOf("vicedate" to "older"))))
        assertEquals(listOf("vice"), names(s.copy(onHash = "older")))
        assertEquals(s, WatchModel.parseState(WatchModel.stateJson(s)))
    }

    @Test fun `only our own names, and nothing breaks on nonsense`() {
        assertTrue(WatchModel.safeName("skylineapart"))
        for (n in listOf(null, "", "../vice", "vice/", "vicedates", "date")) assertFalse("$n", WatchModel.safeName(n))
        for (j in listOf(null, "", "{", "[]", "{}", "{\"theme\":\"pink\"}")) assertNull(WatchModel.parse(j))
        assertNull(WatchModel.parseState("{"))
        assertTrue(WatchModel.parseFaces("nope").isEmpty())
        assertTrue(WatchModel.parseFaces("""{"faces":[{"name":"vice","file":"../x.apk","token":"t"}]}""").isEmpty())
    }
}
