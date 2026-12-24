package com.lifetracker.app.icons

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class AppIconPlanTest {
    // 18 Dec 2026, 00:00 IST = 17 Dec 18:30 UTC.
    private val midnight = 1797532200000L
    private val plan = """{"entries":[{"fromMs":${midnight + 17 * 3_600_000},"id":"vice-movie"},{"fromMs":0,"id":"vice"},{"fromMs":$midnight,"id":"skyline"},{"fromMs":1,"id":"ring-frontier"}]}"""
    private val pkg = "com.lifetracker.app"
    private fun a(name: String) = "$pkg.icon.$name"
    private fun changes(on: List<String>, target: String?, last: String? = null, closed: Boolean = true) =
        AppIconPlan.changes(pkg, on, target, last, "2026-12-18", closed)

    @Test fun picksTheLatestEntryThatHasStarted() {
        val e = AppIconPlan.parse(plan)
        assertEquals(3, e.size) // the id from the old version is dropped
        assertEquals("vice", AppIconPlan.target(e, midnight - 1))
        assertEquals("skyline", AppIconPlan.target(e, midnight + 3_600_000))
        assertEquals("vice-movie", AppIconPlan.target(e, midnight + 17 * 3_600_000))
        assertNull(AppIconPlan.target(emptyList(), midnight))
        assertTrue(AppIconPlan.parse("not json").isEmpty())
    }

    @Test fun daysAreIndiaDays() {
        assertEquals("2026-12-18", AppIconPlan.day(midnight))
        assertEquals("2026-12-17", AppIconPlan.day(midnight - 1))
    }

    @Test fun turnsTheNewOneOnAndTheOldOneOff() {
        val c = changes(listOf(a("RingVice")), "skyline-date")!!
        assertEquals(listOf(a("DateSkyline")), c.enable)
        assertEquals(listOf(a("RingVice")), c.disable)
    }

    @Test fun neverWhileOpenAndAtMostOnceADay() {
        assertNull(changes(listOf(a("RingVice")), "skyline", closed = false))
        assertNull(changes(listOf(a("RingVice")), "skyline", last = "2026-12-18"))
        assertEquals("skyline", changes(listOf(a("RingVice")), "skyline", last = "2026-12-17")!!.id)
        assertNull(changes(listOf(a("RingVice")), "vice"))
        assertNull(changes(listOf(a("RingVice")), null))
    }

    @Test fun aPhoneOnAnOldIconMovesToItsThemesEverydayOne() {
        for ((old, id) in mapOf("CompanionSkyline" to "skyline", "NewyearFirstlight2028" to "firstlight", "RingFrontier" to "vice", "MonogramFrontier" to "vice")) {
            // Even if something already changed today, and before the app has sent a plan.
            val c = changes(listOf(a(old)), null, last = "2026-12-18")!!
            assertEquals(id, c.id)
            assertEquals(listOf(AppIconPlan.aliasClass(pkg, id)), c.enable)
            assertEquals(listOf(a(old)), c.disable)
        }
        assertEquals("vice-christmas", changes(listOf(a("FriendVice")), "vice-christmas")!!.id)
    }

    @Test fun twoIconsOrNoneArePutRight() {
        val two = changes(listOf(a("RingVice"), a("HoliVice")), "vice", last = "2026-12-18")!!
        assertEquals(emptyList<String>(), two.enable)
        assertEquals(listOf(a("HoliVice")), two.disable)
        val none = changes(emptyList(), null)!!
        assertEquals(listOf(a("RingVice")), none.enable)
    }

    @Test fun everyIconHasItsAliasAndExactlyOneIsOnAfterInstall() {
        val manifest = File("src/main/AndroidManifest.xml").readText()
        val aliases = Regex("<activity-alias\\s+android:name=\"\\.icon\\.(\\w+)\"[^>]*android:enabled=\"(\\w+)\"").findAll(manifest).associate { a(it.groupValues[1]) to (it.groupValues[2] == "true") }
        assertEquals(27, AppIconPlan.IDS.size)
        for (id in AppIconPlan.IDS) assertTrue(id, AppIconPlan.aliasClass(pkg, id) in aliases)
        assertEquals(listOf(a("RingVice")), aliases.filterValues { it }.keys.toList())
    }
}
