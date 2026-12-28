package com.lifetracker.app

import com.lifetracker.app.watch.WatchSaid
import com.lifetracker.app.widgets.WidgetModel
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class NotesTest {
    private val MIN = 60_000L
    private fun note(key: String, at: Long, o: String = "") = """{"key":"$key","kind":"task","day":"2026-12-17","at":$at,"until":${at + 60 * MIN},"title":"T","body":"B","route":"/","buttons":[{"act":"hour","label":"Move 1 hour"},{"act":"open","label":"Start now","route":"/focus/a?go=1"}],${if ("\"target\"" in o) "" else "\"target\":null,"}"counts":true$o}"""
    private fun snapshot(vararg notes: String) = """{"v":2,"day":"2026-12-17","steps":8600,"stepsTarget":10000,"days":[],"habits":[{"id":"walk","done":false},{"id":"pushups","done":false},{"id":"plank","done":false},{"id":"read","done":true}],"notes":{"max":6,"asked":0,"list":[${notes.joinToString(",")}]}}"""
    private fun state(known: Set<String>, count: Int = 0, asked: Int = 0, said: Set<String> = emptySet()) = Notes.State("2026-12-17", count, asked, said, known)

    @Test fun `says the same as the app`() {
        val cases = JSONArray(javaClass.getResource("/notes.json")!!.readText())
        assertEquals(17, cases.length())
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i)
            if (c.has("of")) { assertEquals(c.getString("pic"), Notes.habitPicture(c.getString("of"))); continue }
            val want = c.optJSONObject("says")?.let { Notes.Words(it.getString("title"), it.getString("body"), it.optJSONArray("start")?.let { a -> (0 until a.length()).map { i -> a.getString(i) } } ?: emptyList()) }
            if (c.has("left")) {
                val left = c.getInt("left")
                val n = Notes.list(snapshot(note("steps", 1, ""","goal":${8600 + left}""").replace("\"T\"", "\"{n} steps to go\"").replace("\"B\"", "\"A {m} minute walk does it, with time to spare before dinner.\""))).single()
                assertEquals(want, Notes.words(n, snapshot(), "2026-12-17", 1))
            } else {
                val open = c.getJSONArray("habits").let { a -> (0 until a.length()).map { a.getJSONObject(it) } }.map { Notes.HabitLeft(it.getString("id"), it.getString("label"), it.getInt("min")) }
                assertEquals(want, Notes.habitWords(open, c.getInt("room")))
            }
        }
    }

    @Test fun `reads a note and its buttons`() {
        val n = Notes.list(snapshot(note("a", 1000, ""","target":"t1""""))).single()
        assertEquals(listOf(Notes.Button("hour", "Move 1 hour", null), Notes.Button("open", "Start now", "/focus/a?go=1")), n.buttons)
        assertEquals("t1", n.target)
        assertEquals(emptyList<Notes.Note>(), Notes.list("""{"v":2}"""))
        assertEquals("lifetracker://focus/a?go=1", "lifetracker://" + n.buttons[1].route!!.trimStart('/'))
    }

    @Test fun `each once, at its time, and only what it knew ahead`() {
        val list = Notes.list(snapshot(note("a", 100 * MIN), note("b", 130 * MIN)))
        fun due(now: Long, s: Notes.State, gone: Set<String> = emptySet()) = Notes.due(list, now, s, 6, 0, gone).map { it.key }
        assertEquals(emptyList<String>(), due(99 * MIN, state(setOf("a", "b"))))
        assertEquals(listOf("a"), due(100 * MIN, state(setOf("a", "b"))))
        assertEquals(emptyList<String>(), due(100 * MIN, state(setOf("a"), said = setOf("a"))))
        // Made for a time that had passed already, or the phone was off too long.
        assertEquals(emptyList<String>(), due(101 * MIN, state(setOf("b"))))
        assertEquals(emptyList<String>(), due(145 * MIN, state(setOf("a"))))
        assertEquals(130 * MIN, Notes.next(list, 100 * MIN, state(emptySet())))
    }

    /** A task at minute 120, as the app writes it. */
    private fun task(at: Long = 120 * MIN, key: String = "task:t1:2026-12-17:15:00") =
        listOf(note(key, at - 10 * MIN, ""","target":"t1","tag":"task:t1","clock":$at""").replace("${at + 50 * MIN}", "$at").replace("\"T\"", "\"Call the bank in {left}\""), note("$key:now", at, ""","target":"t1","tag":"task:t1","clock":$at""").replace("\"T\"", "\"Call the bank, now\""))
    /** What rings when he makes it `before` minutes before its time and the phone looks at every minute after that. */
    private fun rings(before: Int): List<Pair<Long, String>> {
        val json = snapshot(*task().toTypedArray())
        val list = Notes.list(json)
        var s = state(emptySet())
        val out = mutableListOf<Pair<Long, String>>()
        for (now in (120L - before) * MIN..140 * MIN step MIN) {
            for (n in Notes.due(list, now, s, 6, 0, emptySet())) {
                s = s.copy(said = s.said + n.key)
                Notes.words(n, json, "2026-12-17", now)?.let { out += now / MIN - 120 to it.title }
            }
            s = s.copy(known = s.known + list.filter { it.at > now }.map { it.key })
        }
        return out
    }
    @Test fun `a task with a time rings ten minutes before and at the time`() {
        assertEquals(listOf(-10L to "Call the bank in 10 minutes", 0L to "Call the bank, now"), rings(12))
        // Made nine minutes before, or one: only at the time.
        assertEquals(listOf(0L to "Call the bank, now"), rings(9))
        assertEquals(listOf(0L to "Call the bank, now"), rings(1))
        // Made for a time that has just passed: at once. Later than five minutes: not at all.
        assertEquals(listOf(3L to "Call the bank, now"), rings(-3))
        assertEquals(emptyList<Pair<Long, String>>(), rings(-6))
    }

    @Test fun `the second takes the place of the first, and what he did goes`() {
        val list = Notes.list(snapshot(*task().toTypedArray()))
        val (first, then) = list.map { it.key }
        val tags = list.associate { it.key to it.tag }
        fun over(now: Long, said: Set<String>, gone: Set<String> = emptySet(), of: List<Notes.Note> = list) = Notes.over(of, now, said, gone, tags)
        assertEquals(emptySet<String>(), over(112 * MIN, setOf(first)))
        assertEquals(setOf("task:t1"), over(120 * MIN, setOf(first)))
        assertEquals(emptySet<String>(), over(125 * MIN, setOf(first, then)))
        assertEquals(setOf("task:t1"), over(125 * MIN, setOf(first, then), gone = setOf("t1")))
        // Its clock runs, or it has another time: the app doesn't send it any more.
        assertEquals(setOf("task:t1"), over(112 * MIN, setOf(first), of = emptyList()))
    }

    @Test fun `an hour later moves both rings, and the watch`() {
        val watch = """"watch":{"asks":[{"key":"task:t1:2026-12-17:15:00","kind":"task","at":1000,"until":2000,"start":2000,"target":"t1"},{"key":"round:t1:9","kind":"ask","at":5,"until":6,"target":"t1"}],"days":[{"plans":[{"id":"t1","at":2000},{"id":"x","at":7}]}]}"""
        val before = snapshot(*task().toTypedArray()).replace("\"days\":[]", "\"days\":[{\"day\":\"2026-12-17\",\"tasks\":[{\"id\":\"t1\",\"line\":\"Next, at 3:00 pm\",\"from\":1797499800000,\"until\":null}]}],$watch")
        val after = JSONObject(WidgetModel.moveHour(before, "t1"))
        val list = Notes.list(after.toString())
        assertEquals(listOf(170 * MIN, 180 * MIN), list.map { it.at })
        assertEquals(listOf("task:t1:2026-12-17:16:00", "task:t1:2026-12-17:16:00:now"), list.map { it.key })
        assertEquals("Call the bank in 10 minutes", Notes.words(list[0], after.toString(), "2026-12-17", 170 * MIN)!!.title)
        val asks = after.getJSONObject("watch").getJSONArray("asks")
        assertEquals(listOf(3_601_000L, 3_602_000L), listOf(asks.getJSONObject(0).getLong("at"), asks.getJSONObject(0).getLong("start")))
        assertEquals(5, asks.getJSONObject(1).getLong("at"))
        assertEquals("task:t1:2026-12-17:16:00", asks.getJSONObject(0).getString("key"))
        assertEquals(3_602_000L, after.getJSONObject("watch").getJSONArray("days").getJSONObject(0).getJSONArray("plans").getJSONObject(0).getLong("at"))
        val row = after.getJSONArray("days").getJSONObject(0).getJSONArray("tasks").getJSONObject(0)
        assertEquals("Next, at 4:00 pm", row.getString("line"))
        assertEquals("task:t1:2026-12-18:00:30:now", Notes.list(WidgetModel.moveHour(snapshot(note("task:t1:2026-12-17:23:30:now", MIN, ""","target":"t1"""")), "t1")).single().key)
        // Another task stays where it is.
        assertEquals(before.length, WidgetModel.moveHour(before, "other").length)
    }

    @Test fun `no more of its own than he wants, but leaving is always said`() {
        val list = Notes.list(snapshot(note("a", 100), note("leave", 100).replace("\"counts\":true", "\"counts\":false")))
        val known = setOf("a", "leave")
        assertEquals(listOf("leave"), Notes.due(list, 100, state(known, count = 6), 6, 0, emptySet()).map { it.key })
        assertEquals(listOf("leave"), Notes.due(list, 100, state(known, count = 2), 6, 4, emptySet()).map { it.key })
        assertEquals(listOf("a", "leave"), Notes.due(list, 100, state(known, count = 2), 6, 3, emptySet()).map { it.key })
    }

    @Test fun `what was ticked with the app closed says nothing`() {
        val queue = JSONArray().put(WidgetModel.action("1", "task_done", "t1", "2026-12-17", 1)).put(WidgetModel.action("2", "note", "done:t2", "2026-12-17", 1)).put(WidgetModel.action("3", "note", "hour:t3", "2026-12-17", 1))
        assertEquals(setOf("t1", "t2"), Notes.ticked(queue))
        val list = Notes.list(snapshot(note("a", 100, ""","target":"t1"""")))
        assertEquals(emptyList<String>(), Notes.due(list, 100, state(setOf("a")), 6, 0, setOf("t1")).map { it.key })
    }

    @Test fun `what the watch said counts before the app has read it`() {
        fun r(o: String) = "r:{\"i\":\"x\",$o}"
        val done = r(""""a":"done","id":"t1"""")
        assertEquals(setOf("t1"), Notes.ticked(JSONArray().put(WidgetModel.action("1", "note", done, "2026-12-17", 1))))
        assertEquals(listOf("t1", "t1", "t2", "", "t3"), listOf(done, "good:t1", r(""""a":"start","k":"five","id":"t2""""), r(""""a":"start","k":"game","id":"g""""), r(""""a":"hold","id":"t3","at":5""")).map { WatchSaid.about(it) })
        // A film: its length and half an hour, until it is paused or over, or something else begins.
        val film = WatchSaid.still(null, r(""""a":"start","k":"film","run":"f","id":"","from":0,"min":100"""), 5, null)
        assertEquals(WatchSaid.Still("f", 130 * MIN), film)
        assertEquals(180 * MIN, WatchSaid.still(null, r(""""a":"start","k":"film","run":"f","id":"","from":0,"min":null"""), 5, null)!!.until)
        assertEquals(film, WatchSaid.still(film, r(""""a":"moment","id":"m","at":7"""), 7, null))
        assertEquals(film, WatchSaid.still(film, "asked:x", 7, null))
        for (o in listOf(""""a":"stop","k":"film","run":"f","to":9""", """"a":"pause","k":"film","run":"f"""", """"a":"start","k":"read","run":"b","id":"","from":9""")) assertNull(WatchSaid.still(film, r(o), 9, null))
        assertEquals(WatchSaid.Still("night", 500), WatchSaid.still(film, r(""""a":"night""""), 9, 500))
        // Still: only what he has to leave for.
        val list = Notes.list(snapshot(note("a", 100), note("leave:x", 100).replace("\"kind\":\"task\"", "\"kind\":\"leave\"")))
        assertEquals(listOf("leave:x"), Notes.due(list, 100, state(setOf("a", "leave:x")), 6, 0, emptySet(), still = true).map { it.key })
    }

    @Test fun `the words of now`() {
        val task = Notes.list(snapshot(note("a", 100 * MIN, ""","clock":${110 * MIN}""").replace("\"T\"", "\"Website copy in {left}\""))).single()
        assertEquals("Website copy in 10 minutes", Notes.words(task, snapshot(), "2026-12-17", 100 * MIN)!!.title)
        assertEquals("Website copy in 1 minute", Notes.words(task, snapshot(), "2026-12-17", 109 * MIN)!!.title)
        assertNull(Notes.words(task, snapshot(), "2026-12-17", 111 * MIN))
        // He walked: 200 steps missing need no note.
        val steps = Notes.list(snapshot(note("s", 1, ""","goal":10000"""))).single()
        assertNull(Notes.words(steps, WidgetModel.withSteps(snapshot(), 9800, "2026-12-17"), "2026-12-17", 1))
    }

    @Test fun `habits ticked on a widget are left out, and only what fits is offered`() {
        fun habit(id: String, label: String, min: Int) = """{"id":"$id","label":"$label","min":$min}"""
        fun note(vararg h: String) = Notes.list(snapshot(note("h", 1, ""","closes":${46 * MIN},"pic":"home-night","habits":[${h.joinToString(",")}]""").replace("\"task\"", "\"habits\""))).single()
        val start = Notes.Button("open", "Start both", "/?habits=x")
        val n = note(habit("pushups", "Push-ups", 3), habit("plank", "Plank", 1), habit("read", "Read", 12), habit("walk", "Walk", 60))
        // Reading is done; a walk of an hour doesn't fit any more.
        val both = Notes.words(n, snapshot(), "2026-12-17", MIN)!!
        assertEquals(Notes.Words("Two habits still fit", "Plank and push-ups. Four minutes for both. The rest can wait until tomorrow.", listOf("plank", "pushups")), both)
        assertEquals(Notes.Button("open", "Start both", "/?habits=plank,pushups"), Notes.buttonOf(start, both))
        assertEquals("home-night", Notes.picture(n, both))
        val one = Notes.words(n, WidgetModel.markDone(snapshot(), "habit", "plank", 1), "2026-12-17", MIN)!!
        assertEquals("Push-ups. Three minutes. The rest can wait until tomorrow.", one.body)
        assertEquals("Push-ups. Three minutes.", Notes.first(one.body))
        assertEquals(Notes.Button("open", "Start", "/?habits=pushups"), Notes.buttonOf(start, one))
        assertEquals("pushups-night", Notes.picture(n, one))
        // It rings late, or it is closed already: less, or nothing at all.
        assertEquals(listOf("plank"), Notes.words(n, snapshot(), "2026-12-17", 44 * MIN)!!.start)
        assertNull(Notes.words(n, snapshot(), "2026-12-17", 46 * MIN))
        assertNull(Notes.words(note(habit("walk", "Walk", 60)), snapshot(), "2026-12-17", MIN))
        val skip = Notes.Button("ok", "Skip today", null)
        assertEquals(skip, Notes.buttonOf(skip, one))
    }

    @Test fun `three at the same time are one notification with three names`() {
        fun one(id: String, name: String, at: Long = 120 * MIN) = note("task:$id:now", at, ""","target":"$id","tag":"task:$id","clock":${120 * MIN},"name":"$name"""")
        val list = Notes.list(snapshot(one("a", "Call the bank"), one("b", "Gym"), one("c", "Send the deck"), one("d", "Read", 121 * MIN)))
        val (three, alone) = Notes.together(list)
        assertEquals(listOf("a", "b", "c") to listOf("d"), three.map { it.target } to alone.map { it.target })
        val (n, w) = Notes.joined(three, 120 * MIN)
        assertEquals("Call the bank, Gym and Send the deck, now", w.title)
        assertEquals(listOf("Open the day", "Got it"), n.buttons.map { it.label })
        assertEquals("Call the bank, Gym and Send the deck in 10 minutes", Notes.joined(three, 110 * MIN).second.title)
        // They waited for the end of the same meeting: since when.
        assertEquals("Call the bank and Gym, from ${com.lifetracker.app.watch.Clock12.at(120 * MIN)}", Notes.joined(three.take(2).map { it.copy(at = 150 * MIN) }, 150 * MIN).second.title)
        // It stands while one of them is open.
        fun over(gone: Set<String>) = Notes.over(three, 125 * MIN, three.map { it.key }.toSet(), gone, three.associate { it.key to n.tag })
        assertEquals(emptySet<String>(), over(setOf("a")))
        assertEquals(setOf(n.tag), over(setOf("a", "b", "c")))
    }

    @Test fun `why the phone rings and not the watch`() {
        assertEquals("Your watch is in Bedtime mode.", Notes.because("bedtime"))
        assertEquals("Your watch didn’t answer.", Notes.because("none"))
        assertEquals(20_000L, com.lifetracker.app.watch.WatchModel.WAIT)
        // On his way, or in the meeting: nothing more about it.
        assertEquals(setOf("p", "cal:7"), Notes.ticked(JSONArray().put(WidgetModel.action("1", "note", "left:p", "2026-12-17", 1)).put(WidgetModel.action("2", "note", "there:cal:7", "2026-12-17", 1))))
    }

    @Test fun `closed it shows whole sentences, as many as fit`() {
        assertEquals("First step: find the letter.", Notes.first("First step: find the letter. 15 minutes."))
        assertEquals("Read. Twenty minutes.", Notes.first("Read. Twenty minutes. The rest can wait until tomorrow."))
        assertEquals("11:00 am Annual report.", Notes.first("11:00 am Annual report.\nCall the bank."))
        assertEquals("You were at: the second slide, the one with the table.", Notes.first("You were at: the second slide, the one with the table."))
        assertEquals("A 15 minute walk does it.", Notes.first("A 15 minute walk does it, with time to spare before dinner."))
    }

    @Test fun `the running clock has the picture of what he does`() {
        fun of(task: String, title: String, art: String = "work-day") = ClockCard.picture(com.lifetracker.app.live.LiveModel.Clock(task, title, 0, 20), art)
        assertEquals(listOf("call-day", "pack-day", "work-day", "work-night", "read-night"), listOf(of("a", "“Call the bank”"), of("a", "Packing for Goa"), of("a", "Recall the parcel"), of("a", "Slides", "work-night"), of("", "Your book", "read-night")))
    }

    @Test fun `each picture it names is one the app carries`() {
        for (w in WidgetModel.THEMES) for (p in listOf("read", "pushups", "steps", "home", "call", "pack", "work", "plan")) for (l in listOf("day", "night"))
            org.junit.Assert.assertTrue("$w-$p-$l", listOf("../../art", "../../../art").any { java.io.File("$it/round/$w-$p-$l.webp").exists() } || !java.io.File("../../art").exists())
    }

}
