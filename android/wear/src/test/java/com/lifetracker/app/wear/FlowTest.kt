package com.lifetracker.app.wear

import com.lifetracker.app.watch.*
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.time.*

/**
 * The taps on the watch, without a watch. What they send stands in remote-answers.json, and
 * src/data/remoteActions.test.ts gives exactly that to the app and compares it with taps in the app.
 * After a change: UPDATE_REMOTE_ANSWERS=1 writes the file anew.
 */
class FlowTest {
    private val zone = ZoneId.of("Asia/Kolkata")
    // Tuesday 22 December 2026. He works 11 to 20 and sleeps from 02:00 to 09:00.
    private fun ms(hm: String, day: Int = 22) = LocalDateTime.of(LocalDate.of(2026, 12, day), LocalTime.parse(hm)).atZone(zone).toInstant().toEpochMilli()
    private val min = 60_000L
    private val guesses = listOf(Guess(0, "day"), Guess(ms("17:30"), "keep"), Guess(ms("18:40"), "film"), Guess(ms("19:15"), "keep"), Guess(ms("21:30"), "game"), Guess(ms("23:00"), "move"), Guess(ms("01:00", 23), "night"), Guess(ms("09:00", 23), "day"))
    private val remote = RemotePart(
        guess = guesses, to = ms("23:59", 23),
        tasks = listOf(RemoteTask("PRINTER", "Reply to the printer", null, 10, null), RemoteTask("REPORT", "Annual report", null, 25, "Numbers for November")),
        events = listOf(RemoteEvent("CALL", "Client call", "Get ready for the client call", ms("14:30"), ms("15:15")), RemoteEvent("CUT", "Send the cut list", "Send the cut list", ms("17:00"), ms("17:15"))),
        free = listOf(RemoteFree(ms("13:00"), ms("14:30"), "the call", false), RemoteFree(ms("15:15"), ms("16:00"), "the review", false), RemoteFree(ms("16:30"), ms("17:00"), null, false), RemoteFree(ms("11:00", 23), ms("14:00", 23), null, false)),
        first = "REPORT", games = listOf(Named("GAME", "Harbour Lights")), book = RemoteBook("BOOK", "The Blue Door", 84, 320), films = listOf(RemoteFilm("FILM", "Cinema", ms("19:00"), 134)), ar = emptyList(),
        ups = 20, plank = 60, pages = 10, haveDay = "2026-12-22", haveUps = 0, havePages = 0, usual = mapOf("game" to 55, "read" to 30, "walk" to 30),
        came = listOf(Came("lunch", ms("14:00")), Came("stop", ms("19:30")), Came("morning", ms("10:00", 23))), clock = null,
        sleep = listOf(Span(ms("02:00"), ms("09:00")), Span(ms("02:00", 23), ms("09:00", 23))), closed = null, plain = false, pics = mapOf("game" to 7, "film" to 9, "night" to 3), got = emptySet(),
    )
    private fun part(r: RemotePart = remote, asks: List<WatchAsk> = emptyList()) = WatchPart("vice", emptyList(), emptyList(), WatchModel.ROAD, emptyList(), com.lifetracker.app.watch.Say("", "", "", ""), "", asks, round = 20, remote = r)

    private var n = 0
    private fun flow(at: Long, p: WatchPart = part(), m: Mine = Mine()) = Flow(p, m, at, zone, { "n${n++}" }, { t -> Instant.ofEpochMilli(t).atZone(zone).let { "%02d:%02d".format(it.hour, it.minute) } }, { "00000000-0000-4000-8000-%012d".format(n++) })
    private fun Flow.to(k: String, t: Long) { while (RemoteModel.RING[ui.v] != k) turn(1, t) }
    private fun Flow.go(k: String, t: Long) { to(k, t); tap("go", t) }
    private fun Flow.item(id: String, t: Long) { while (items(t)[ui.v].let { it.task?.id ?: it.event?.id } != id) if (!turn(1, t)) { while (turn(-1, t)) Unit } }
    private fun Flow.said() = mine.out.filter { it.target.startsWith("r:") }.map { JSONObject(it.target.drop(2)).put("ts", it.ts) }
    private fun Flow.big() = sheet(ui.at).lines.filterIsInstance<Big>().first().text
    private fun Flow.small() = sheet(ui.at).lines.filterIsInstance<Sub>().joinToString(" | ") { it.text }
    private fun acts(f: Flow) = f.said().map { it.getString("a") }

    /** The ten moments, as he taps them. Each ends with the screen left, so everything is on its way. */
    private val moments: Map<String, () -> Flow> = linkedMapOf(
        "game" to { ms("21:35").let { t -> flow(t).apply {
            assertEquals("game", RemoteModel.RING[ui.v])
            tap("go", t)
            assertEquals("Harbour Lights", small())
            turn(1, t + 2 * min) // the first quarter that is ten minutes away: 22:00
            assertEquals("Stops you at 22:00", small())
            tick(t + 2 * min + 3_000)
            tick(ms("22:00"))
            assertEquals("22:00" to "You wanted to stop here", sheet(ms("22:00")).lines.filterIsInstance<Big>().first().text to small())
            tap("more", ms("22:00"))
            tap("stop", ms("22:13"))
            assertEquals("38 min" to "Harbour Lights", big() to small())
            tap("ok", ms("22:13")); leave()
        } } },
        "read" to { ms("22:40").let { t -> flow(t).apply {
            go("read", t)
            tap("stop", ms("23:15"))
            assertEquals("84", big())
            repeat(12) { turn(1, ms("23:15")) }
            assertEquals("I’m on page | 12 today", small())
            tap("pagesok", ms("23:15"))
            assertEquals("12 pages" to "Reading, done", big() to small())
            tick(ms("23:15") + 11_000)
            assertTrue(over)
        } } },
        "film" to { ms("19:02").let { t -> flow(t, part(asks = listOf(WatchAsk("film:FILM:1", "film", ms("19:00"), ms("19:15"), "Cinema, 19:00", "FILM", "", ms("19:00"))))).apply {
            assertEquals(Scr.ASK, ui.scr)
            assertEquals("Film starting?" to "Cinema, 19:00", big() to small())
            tap("yes", t)
            assertEquals("Quiet till you stop", small())
            tap("stop", ms("21:16"))
            repeat(4) { turn(1, ms("21:16")) }
            tap("rateok", ms("21:16"))
            assertEquals("Saved" to "Film, 2 h 16 min", big() to small())
            tap("ok", ms("21:16")); leave()
        } } },
        "keep" to { ms("17:45").let { t -> flow(t).apply {
            assertEquals("keep", RemoteModel.RING[ui.v])
            tap("go", t)
            assertEquals("Kept" to "17:45, with Ar", big() to small())
            tap("words", t + 2_000)
            hear("The dog stole Ar’s ice cream", t + 9_000)
            tap("ok", t + 11_000); leave()
        } } },
        "say" to { ms("18:20").let { t -> flow(t).apply {
            go("say", t)
            hear("Call the plumber on Monday", t)
            assertEquals("Call the plumber", big())
            assertEquals(6, ui.v) // Monday, from Tuesday
            tap("sayok", t)
            assertEquals("Got it" to "Call the plumber, Monday", big() to small())
            leave()
            open(t); go("say", t); hear("Buy a new lamp", t); tap("sayok", t); leave()
        } } },
        "day" to { ms("14:05").let { t -> flow(t).apply {
            tap("go", t)
            assertEquals("Annual report", big()) // the one chosen for now
            item("CUT", t)
            assertEquals("Send the cut list" to "Calendar, 17:00", big() to small())
            tap("plus", t)
            assertEquals(listOf("Now", "Today, 15:15", "Today, 16:30", "Tomorrow, 11:00"), ui.slots.map { it.big })
            assertEquals("Send the cut list | 20 min, before the call", small())
            turn(1, t); tap("whenok", t); tap("ok", t + 1_000); leave()
            open(t + 60_000); go("day", t + 60_000); item("PRINTER", t + 60_000)
            assertFalse(items(t).any { it.event?.id == "CUT" }) // it is a task now
            tap("begin", t + 60_000)
            assertEquals("Reply to the printer", small())
            tap("workdone", ms("14:12")); leave()
        } } },
        "five" to { ms("16:20").let { t -> flow(t).apply {
            go("five", t)
            assertEquals("5:00" to "Annual report", big() to small())
            assertTrue(tick(ms("16:25")))
            assertEquals(Buzz.END, buzz.removeLast())
            assertEquals("That’s five", big())
            tap("carry", ms("16:25"))
            assertEquals("20 min" to "Annual report", big() to small())
            tap("workdone", ms("16:40"))
            assertEquals("Done", big())
            tap("undo", ms("16:40") + 3_000)
            assertEquals("Annual report", small())
            leave()
        } } },
        "walk" to { ms("18:20").let { t -> flow(t).apply {
            go("walk", t)
            tap("stop", ms("18:55"))
            assertEquals("35 min" to "Walk", big() to small())
            leave()
        } } },
        "move" to { ms("23:05").let { t -> flow(t).apply {
            assertEquals("move", RemoteModel.RING[ui.v])
            tap("go", t)
            repeat(20) { turn(1, t) }
            assertEquals("Push-ups | That’s all of them", small())
            tap("countok", t)
            repeat(3) { turn(1, t) } // 90 seconds
            assertFalse(tick(t + 80_000))
            tick(t + 91_000)
            assertEquals(Buzz.SOFT, buzz.removeLast())
            assertEquals("Done" to "20 push-ups, 2 min plank", big() to small())
            leave()
        } } },
        "night" to { ms("01:30", 23).let { t -> flow(t).apply {
            assertEquals("night", RemoteModel.RING[ui.v])
            tap("go", t); tap("heart", t)
            assertEquals("This day is kept", small())
            tap("moon", t)
            assertEquals("Sleep well", small())
            tick(t + 6_000)
            assertTrue(over)
            assertTrue(ahead(t).isEmpty())
        } } },
        "came" to { ms("16:00").let { t -> flow(t).apply {
            go("day", t); item("REPORT", t); tap("begin", t)
            tap("hand", ms("16:11"))
            assertEquals("Back\nin 30 min", big())
            turn(-1, ms("16:11"))
            tap("cameok", ms("16:11"))
            assertEquals("I’ve got it" to "Back in 15 min", big() to small())
            open(ms("16:26"))
            assertEquals("Back into it?" to "Numbers for November", big() to small())
            tap("backlater", ms("16:26"))
            open(ms("16:41"))
            tap("backok", ms("16:41"))
            leave()
        } } },
    )

    /** The order of the fields in JSON says nothing. */
    private fun plain(a: JSONArray?) = (0 until (a?.length() ?: 0)).map { i -> a!!.getJSONObject(i).let { o -> o.keys().asSequence().associateWith { "${o.get(it)}" } } }

    @Test fun `what the watch sends in the ten moments is what the app's test reads`() {
        val now = JSONObject()
        for ((name, play) in moments) { n = 0; now.put(name, JSONArray(play().said())) }
        val file = File("src/test/resources/remote-answers.json")
        if (System.getenv("UPDATE_REMOTE_ANSWERS") == "1") file.writeText(now.toString(1) + "\n")
        val kept = JSONObject(file.readText())
        for (name in moments.keys) assertTrue("$name: ${now.getJSONArray(name)}", plain(now.getJSONArray(name)) == plain(kept.optJSONArray(name)))
    }

    @Test fun `every answer has its own name and its time, and a restart loses none`() {
        val f = moments.getValue("game")()
        assertEquals(f.said().size, f.said().map { it.getString("i") }.toSet().size)
        assertEquals(f.mine, Mine.parse(f.mine.json()))
        val run = flow(ms("21:35")).apply { go("game", ms("21:35")); turn(1, ms("21:37")) }
        // Closed in the middle: the clock is worked out from its start.
        run.leave()
        val again = flow(ms("22:10"), m = Mine.parse(run.mine.json()))
        assertEquals(Scr.LIMIT, again.ui.scr)
        assertEquals(35 * min, again.running!!.ran(ms("22:10")))
        assertEquals(Mine(), Mine.parse("not json"))
    }

    @Test fun `Undo takes everything back, and after ten seconds it is on its way`() {
        val t = ms("14:05")
        val f = flow(t).apply { go("day", t); item("PRINTER", t) }
        val was = f.mine
        f.tap("tick", t)
        assertTrue(f.said().isEmpty())
        f.tap("undo", t + 4_000)
        assertEquals(was, f.mine)
        assertEquals("Reply to the printer", f.big())
        f.tap("tick", t + 5_000)
        f.tick(t + 14_000)
        assertTrue(f.said().isEmpty())
        f.tick(t + 15_100)
        assertEquals(listOf("done"), acts(f))
        assertFalse(f.items(t).any { it.task?.id == "PRINTER" })
        // A clock that was stopped runs on as if nothing had been.
        val g = flow(ms("21:35")).apply { go("game", ms("21:35")); tap("stop", ms("22:00")); tap("undo", ms("22:00") + 2_000) }
        assertEquals("start" to 26 * min, acts(g).single() to g.running!!.ran(ms("22:01")))
        // Only looking away sends it too.
        g.tap("stop", ms("22:05")); g.leave()
        assertEquals(listOf("start", "stop"), acts(g))
        // Push-ups and the plank belong together.
        val m = flow(ms("23:05")).apply { go("move", ms("23:05")); repeat(12) { turn(1, ms("23:05")) }; tap("countok", ms("23:05")); tick(ms("23:07")); tap("undo", ms("23:07") + 1_000); leave() }
        assertEquals(emptyList<String>() to 12, acts(m) to m.ui.v)
    }

    @Test fun `pause and go on`() {
        val t = ms("21:35")
        val f = flow(t).apply { go("game", t); tap("pause", ms("21:45")) }
        assertEquals("0:10" to "Paused", f.sheet(ms("22:30")).let { s -> (s.lines[0] as Big).text to (s.lines[1] as Sub).text })
        assertNull(f.ahead(ms("22:30")).firstOrNull { it.second == Buzz.ASK })
        f.tap("pause", ms("22:30"))
        assertEquals(15 * min, f.running!!.ran(ms("22:35")))
        // A game is a new sitting, a book the same one, later.
        assertEquals(listOf("start", "pause", "start"), acts(f))
        assertNotEquals(f.said()[0].getString("run"), f.said()[2].getString("run"))
        assertEquals(ms("22:30"), f.said()[2].getLong("from"))
        val b = flow(t).apply { go("read", t); tap("pause", ms("21:45")); tap("pause", ms("22:30")) }
        assertEquals(b.said()[0].getString("run"), b.said()[2].getString("run"))
        assertEquals(ms("22:20"), b.said()[2].getLong("from"))
    }

    @Test fun `forgot to stop, each in its own time`() {
        fun after(k: String, from: String, to: Long): Flow { val t = ms(from); return flow(t).apply { if (k == "film") { to("film", t); tap("go", t) } else go(k, t); tick(to - 1_000); assertEquals("$k too early", Scr.RUN, ui.scr); tick(to) } }
        val g = after("game", "21:35", ms("00:35", 23))
        assertEquals("Still playing?" to "Since 21:35", g.big() to g.small())
        assertEquals("Still reading?", after("read", "21:35", ms("23:35")).big())
        assertEquals("Still walking?", after("walk", "17:00", ms("19:00")).big())
        assertEquals("Still watching?", after("film", "19:05", ms("19:00") + (134 + 30) * min).big())
        // Yes: once more after an hour.
        g.tap("still", ms("00:36", 23))
        assertFalse(g.tick(ms("01:35", 23)))
        assertTrue(g.tick(ms("01:36", 23)))
        // No: from when he last moved his wrist, in steps of five minutes.
        g.mark { it.copy(moved = ms("23:17")) }
        g.tap("notstill", ms("01:36", 23))
        assertEquals("23:15" to "I stopped at | 1 h 40 min", g.big() to g.small())
        g.turn(-1, ms("01:36", 23)); g.turn(1, ms("01:36", 23)); g.turn(1, ms("01:36", 23))
        g.tap("endedok", ms("01:36", 23)); g.leave()
        assertEquals(ms("23:20"), g.said().last().getLong("to"))
        assertFalse(g.said().last().has("forgot"))
        // Without a wrist it is his usual length.
        val u = after("game", "21:35", ms("00:35", 23)).apply { tap("notstill", ms("00:35", 23)) }
        assertEquals("22:30", u.big())
    }

    @Test fun `no answer by the time he sleeps ends it at its usual length`() {
        val t = ms("22:00")
        val f = flow(t).apply { go("game", t) }
        assertFalse(f.forgotten(ms("01:59", 23)))
        assertTrue(f.ahead(ms("01:30", 23)).any { it.first == ms("02:00", 23) })
        assertTrue(f.forgotten(ms("02:00", 23)))
        assertNull(f.running)
        assertEquals(ms("22:55") to true, f.said().last().let { it.getLong("to") to it.getBoolean("forgot") })
        assertFalse(f.forgotten(ms("02:01", 23)))
        // Paused before: that was its end.
        val p = flow(t).apply { go("read", t); tap("pause", ms("22:12")); forgotten(ms("02:00", 23)) }
        assertEquals(ms("22:12"), p.said().last().getLong("to"))
        // A task has its own question, it isn't stopped.
        assertFalse(flow(t).apply { begin("work", "REPORT", "Annual report", t, 20, t) }.forgotten(ms("02:00", 23)))
    }

    @Test fun `the guess, also with what he did here since`() {
        fun top(at: Long, m: Mine = Mine(), p: WatchPart = part()) = flow(at, p, m).let { RemoteModel.RING[it.ui.v] }
        assertEquals(listOf("day", "keep", "film", "keep", "game", "move", "night", "day"), guesses.map { top(maxOf(it.from, ms("10:00"))) })
        // The day is closed: no Good night once more.
        assertEquals("day", top(ms("01:45", 23), Mine(asleep = ms("09:00", 23))))
        // His push-ups are done here, only the phone doesn't know yet.
        val done = flow(ms("23:05")).apply { go("move", ms("23:05")); repeat(20) { turn(1, ms("23:05")) }; tap("countok", ms("23:05")); leave() }
        assertEquals("game", top(ms("23:10"), done.mine))
        // Nothing to play, nothing planned, or past what is known.
        assertEquals("read", top(ms("23:10"), done.mine, part(remote.copy(games = emptyList()))))
        assertEquals("say", top(ms("10:00"), p = part(remote.copy(tasks = emptyList(), events = emptyList()))))
        assertEquals("day", top(ms("23:59", 23) + min))
        assertEquals("day", RemoteModel.guessAt(remote.copy(guess = emptyList()), ms("10:00")))
    }

    @Test fun `what isn't there can't be started`() {
        val f = flow(ms("21:35"), part(remote.copy(games = emptyList(), book = null, tasks = emptyList(), events = emptyList(), first = null)))
        for (k in listOf("game", "read", "five", "day")) {
            f.to(k, ms("21:35"))
            assertTrue(k, f.sheet(ms("21:35")).buttons.isEmpty())
            f.tap("go", ms("21:35"))
            assertEquals(Scr.MENU, f.ui.scr)
        }
        // Two games within a fortnight: the bezel picks.
        val two = flow(ms("21:35"), part(remote.copy(games = listOf(Named("GAME", "Harbour Lights"), Named("OTHER", "Paper Planes"))))).apply { go("game", ms("21:35")) }
        assertEquals(Scr.PICK, two.ui.scr)
        two.turn(1, ms("21:35")); two.tap("play", ms("21:35"))
        assertEquals("OTHER", two.said().single().getString("id"))
        // A film without a plan.
        val film = flow(ms("21:35")).apply { go("film", ms("21:35")) }
        assertEquals("" to "A film", film.said().single().let { it.getString("id") to it.getString("t") })
    }

    @Test fun `the phone's clock and his own`() {
        val t = ms("20:00")
        val phone = PhoneClock("work", "p1", "REPORT", "Annual report", ms("19:50"), 25, null, false)
        // Started on the laptop: a tap opens it, and Stop here ends that one.
        val f = flow(t, part(remote.copy(clock = phone)))
        assertEquals(Scr.RUN to "15 min", f.ui.scr to f.sheet(t).lines.filterIsInstance<Big>().first().text)
        f.tap("workdone", t); f.leave()
        assertNull(f.running)
        // The phone hasn't heard yet and says it still runs: it doesn't.
        f.heard(part(remote.copy(clock = phone)), t + min)
        assertNull(f.running)
        // Another one here ends it.
        val g = flow(t, part(remote.copy(clock = phone))).apply { menu("game", t); tap("go", t) }
        assertEquals("game", g.running!!.k)
        assertEquals(listOf("start"), acts(g))
        // Started while apart: the later start wins.
        val later = PhoneClock("read", "p2", "BOOK", "The Blue Door", ms("20:10"), null, null, false)
        g.heard(part(remote.copy(clock = later)), ms("20:20"))
        assertEquals("p2", g.running!!.run)
        g.heard(part(remote.copy(clock = later.copy(from = ms("19:55")))), ms("20:20"))
        assertNotNull(g.running)
    }

    @Test fun `once the phone knows it, the phone knows better`() {
        val t = ms("21:35")
        val f = flow(t).apply { go("game", t) }
        val id = f.said().single().getString("i")
        val run = f.running!!.run
        // Not there yet: his own clock counts, and the face shows its picture.
        f.heard(part(), ms("21:40"))
        assertEquals(run, f.running!!.run)
        assertNotNull(f.mine.alone(f.p))
        // It is there: one clock, and the answer leaves the queue.
        val there = remote.copy(got = setOf(id), clock = PhoneClock("game", run, "GAME", "Harbour Lights", t, null, null, false))
        f.heard(part(there), ms("21:41"))
        assertEquals(run to 0, f.running!!.run to f.mine.out.size)
        assertNull(f.mine.alone(f.p))
        // Stopped on the phone: it is over here too.
        f.heard(part(remote.copy(got = setOf(id))), ms("21:50"))
        assertNull(f.running)
        assertEquals(Scr.MENU, f.ui.scr)
        // What he did here counts at once, and only once when the phone has it.
        val m = flow(ms("23:05")).apply { go("move", ms("23:05")); repeat(12) { turn(1, ms("23:05")) }; tap("countok", ms("23:05")); leave() }
        assertEquals(12, m.mine.ups(m.p!!, 0))
        assertEquals(12, m.mine.ups(remote.copy(got = setOf(m.said()[0].getString("i")), haveUps = 12), 0))
    }

    @Test fun `what else it asks fits what he did here`() {
        val t = ms("16:00")
        val round = WatchAsk("round:REPORT:1", "ask", ms("16:20"), ms("16:50"), "“Annual report”", "REPORT", "", 0)
        val rings = WatchAsk("task:PRINTER", "task", ms("16:10"), ms("16:30"), "Reply to the printer", "PRINTER", "", ms("16:20"))
        val leave = WatchAsk("leave:1", "leave", ms("16:15"), ms("16:40"), "Ferry at 16:40", "", "the ferry", ms("16:40"))
        val p = part(asks = listOf(rings, leave, round))
        assertEquals(listOf("task", "leave", "ask"), Remote.asks(p, Mine(), t).map { it.kind })
        // His own round, before the phone has heard of it.
        val f = flow(t, p).apply { begin("work", "PRINTER", "Reply to the printer", t, 10, t) }
        assertEquals(listOf("leave", "ask"), Remote.asks(p, f.mine, t).map { it.kind })
        assertEquals("PRINTER" to ms("16:10"), Remote.asks(p, f.mine, t).last().let { it.target to it.at })
        // While a film runs and in the night nothing buzzes.
        val film = flow(t, p).apply { go("film", t) }
        assertTrue(Remote.asks(p, film.mine, t).isEmpty())
        assertTrue(Remote.asks(p, Mine(asleep = t + min), t).isEmpty())
        // "Buzz my watch now" always comes, and takes nothing away from the others.
        val test = WatchAsk("test:1", "test", t, t + min, "", "", "", t)
        assertEquals(listOf("test"), Remote.asks(p.copy(asks = p.asks + test), film.mine, t).map { it.kind })
        assertEquals(listOf("test", "task", "leave", "ask"), Remote.asks(p.copy(asks = p.asks + test), Mine(), t).map { it.kind })
        // "Back into it?" for something the laptop holds has the same screen.
        val held = part(asks = listOf(WatchAsk("held:REPORT:1", "held", t, t + 120 * min, "“Annual report”", "REPORT", "", 0)))
        val h = flow(t + min, held)
        assertEquals("Back into it?" to "Numbers for November", h.big() to h.small())
        assertEquals("held:REPORT:${t / min}" to Buzz.ASK, h.knock())
        h.tap("backok", t + min)
        assertEquals(Scr.RUN, h.apply { open(t + 2 * min) }.ui.scr)
        // A film that asked is asked once.
        val asks = part(asks = listOf(WatchAsk("film:FILM:1", "film", ms("19:00"), ms("19:15"), "Cinema, 19:00", "FILM", "", ms("19:00"))))
        val no = flow(ms("19:01"), asks).apply { tap("no", ms("19:01")) }
        assertTrue(no.over)
        assertEquals(Scr.MENU, no.apply { open(ms("19:02")) }.ui.scr)
    }

    @Test fun `the picture on the face follows what he does here`() {
        val now = listOf(NowFrom(0, 1, false), NowFrom(ms("18:00"), 1, true), NowFrom(ms("23:00"), 2, true))
        val p = part().copy(now = now)
        val f = flow(ms("21:35"), p).apply { go("game", ms("21:35")) }
        val list = Remote.pictures(p, f.mine, ms("21:40"))
        fun at(t: Long) = list.last { it.from <= t }
        assertEquals(listOf(1, 7, 7, 2), listOf(ms("21:00"), ms("21:35"), ms("23:30"), ms("00:40", 23)).map { at(it).n })
        assertTrue(at(ms("21:40")).night)
        assertEquals(now, Remote.pictures(p, Mine(), ms("21:40")))
        assertEquals(3, Remote.pictures(p, Mine(asleep = ms("09:00", 23)), ms("02:30", 23)).last { it.from <= ms("02:30", 23) }.n)
    }

    @Test fun `days by their names`() {
        val f = flow(ms("18:20"))
        val t = ms("18:20")
        assertEquals("Order the present" to 0, f.dayIn("Order the present today", t))
        assertEquals("Water the plants" to 1, f.dayIn("water the plants tomorrow", t))
        assertEquals("Call the plumber" to 6, f.dayIn("Call the plumber on Monday.", t))
        assertEquals("Buy a new lamp" to null, f.dayIn("Buy a new lamp", t))
        assertEquals(listOf("Today", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday", "Someday"), (0..7).map { f.dayName(it, t) })
        // A day he turns to himself is said so, and "Someday" is no day.
        f.go("say", t); f.hear("Call the plumber on Monday", t); f.turn(1, t); f.tap("sayok", t); f.leave()
        assertTrue(f.said().single().let { it.isNull("day") && it.getBoolean("set") && it.getString("t") == "Call the plumber on Monday" })
        // Nothing heard: back to the ring.
        f.open(t); f.go("say", t); f.hear(null, t)
        assertEquals(Scr.MENU, f.ui.scr)
    }

    @Test fun `when for a task from the calendar`() {
        val f = flow(ms("14:20"))
        val call = remote.events[0]
        val cut = remote.events[1]
        // For a call it has to be before it.
        assertEquals(listOf("Now"), f.slots(call, ms("14:20")).map { it.big })
        assertEquals("10 min, before the call", f.slots(call, ms("14:20"))[0].sub)
        // In the middle of something "Now" isn't offered.
        assertEquals("Today, 15:15", f.slots(cut, ms("14:40"))[0].big)
        assertEquals("You’re free till 16:00", f.slots(cut, ms("14:40"))[0].sub)
        assertEquals("The morning is open", f.slots(cut, ms("14:40")).last().sub)
        assertTrue(f.slots(cut, ms("14:40")).size <= 4)
        // Real moments only.
        assertEquals(listOf("in 5 min", "in 15 min", "in 30 min", "in 1 hour", "before I stop", "tomorrow, 10:00"), f.whens(ms("14:20")).map { it.say })
        assertEquals("after lunch", f.whens(ms("12:20"))[4].say)
    }
}
