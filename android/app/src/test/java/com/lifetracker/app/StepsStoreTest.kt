package com.lifetracker.app

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.ZonedDateTime

/** When the app's day starts, also while a change of it is waiting for the next day (src/rules/day.ts). */
class StepsStoreTest {
    private fun at(t: String) = ZonedDateTime.parse("$t:00+05:30")
    private fun ms(t: String) = at(t).toInstant().toEpochMilli()

    @Test fun aNewDayStartCountsFromItsMoment() {
        val from = ms("2026-12-23T03:00")
        assertEquals(0, StepsStore.startAt(ms("2026-12-23T02:59"), 0, 180, from))
        assertEquals(180, StepsStore.startAt(from, 0, 180, from))
        assertEquals("nothing waiting", 0, StepsStore.startAt(from, 0, 0, 0))
    }

    @Test fun afterMidnightTheStepsAreStillTheEndingDays() {
        assertEquals(ms("2026-12-22T00:00"), StepsStore.stepsStart(at("2026-12-23T01:30"), 180).toInstant().toEpochMilli())
        assertEquals(ms("2026-12-23T00:00"), StepsStore.stepsStart(at("2026-12-23T03:00"), 180).toInstant().toEpochMilli())
    }
}
