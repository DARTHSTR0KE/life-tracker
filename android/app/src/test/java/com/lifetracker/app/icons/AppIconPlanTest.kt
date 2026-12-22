package com.lifetracker.app.icons

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AppIconPlanTest {
    // 18 Dec 2026, 00:00 IST = 17 Dec 18:30 UTC.
    private val midnight = 1797532200000L
    private val plan = """{"entries":[{"fromMs":${midnight + 17 * 3_600_000},"id":"movie-vice"},{"fromMs":0,"id":"ring-vice"},{"fromMs":$midnight,"id":"companion-vice"},{"fromMs":1,"id":"nope"}]}"""

    @Test fun picksTheLatestEntryThatHasStarted() {
        val e = AppIconPlan.parse(plan)
        assertEquals(3, e.size) // the bad id is dropped
        assertEquals("ring-vice", AppIconPlan.target(e, midnight - 1))
        assertEquals("companion-vice", AppIconPlan.target(e, midnight + 3_600_000))
        assertEquals("movie-vice", AppIconPlan.target(e, midnight + 17 * 3_600_000))
        assertNull(AppIconPlan.target(emptyList(), midnight))
        assertTrue(AppIconPlan.parse("not json").isEmpty())
    }

    @Test fun daysAreIndiaDays() {
        assertEquals("2026-12-18", AppIconPlan.day(midnight))
        assertEquals("2026-12-17", AppIconPlan.day(midnight - 1))
    }

    @Test fun neverWhileOpenAndAtMostOnceADay() {
        assertFalse(AppIconPlan.shouldSwitch("ring-vice", "companion-vice", null, "2026-12-18", foreground = true))
        assertTrue(AppIconPlan.shouldSwitch("ring-vice", "companion-vice", "2026-12-17", "2026-12-18", foreground = false))
        assertFalse(AppIconPlan.shouldSwitch("ring-vice", "companion-vice", "2026-12-18", "2026-12-18", foreground = false))
        assertFalse(AppIconPlan.shouldSwitch("ring-vice", "ring-vice", null, "2026-12-18", foreground = false))
        assertFalse(AppIconPlan.shouldSwitch("ring-vice", null, null, "2026-12-18", foreground = false))
    }

    @Test fun anOccasionMayBeTheSecondSwitchOfTheDay() {
        assertTrue(AppIconPlan.shouldSwitch("companion-vice", "movie-vice", "2026-12-18", "2026-12-18", foreground = false))
        assertTrue(AppIconPlan.isOccasion("diwali-skyline"))
        assertFalse(AppIconPlan.isOccasion("monogram-skyline"))
    }

    @Test fun aliasNamesMatchTheManifest() {
        assertEquals("com.lifetracker.app.icon.RingVice", AppIconPlan.aliasClass("com.lifetracker.app", "ring-vice"))
        assertEquals("com.lifetracker.app.icon.NewyearFirstlight2028", AppIconPlan.aliasClass("com.lifetracker.app", "newyear-firstlight-2028"))
        assertEquals(1, AppIconPlan.parse("""{"entries":[{"fromMs":1,"id":"newyear-vice-2028"}]}""").size)
        assertTrue(AppIconPlan.isOccasion("newyear-vice-2028"))
    }

    private val pkg = "com.lifetracker.app"
    private val ring = "$pkg.icon.RingVice"

    @Test fun aPhoneOnAnotherIconMovesBackToTheDefault() {
        val c = AppIconPlan.backToDefault(pkg, mapOf(ring to false, "$pkg.icon.DateFirstlight" to true, "$pkg.icon.StreakVice" to false))
        // The default goes on first, so there is never a moment with no icon; then the rest go off.
        assertEquals(listOf(ring), c.enable)
        assertEquals(listOf("$pkg.icon.DateFirstlight"), c.disable)
    }

    @Test fun aPhoneWithTwoIconsKeepsOnlyTheDefault() {
        val c = AppIconPlan.backToDefault(pkg, mapOf(ring to true, "$pkg.icon.HoliVice" to true))
        assertEquals(emptyList<String>(), c.enable)
        assertEquals(listOf("$pkg.icon.HoliVice"), c.disable)
    }

    @Test fun aPhoneAlreadyOnTheDefaultChangesNothing() {
        val c = AppIconPlan.backToDefault(pkg, mapOf(ring to true, "$pkg.icon.HoliVice" to false))
        assertTrue(c.enable.isEmpty() && c.disable.isEmpty())
    }
}
