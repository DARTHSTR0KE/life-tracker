package com.lifetracker.app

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
        assertEquals(16, cases.length())
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i)
            val want = c.optJSONObject("says")?.let { Notes.Words(it.getString("title"), it.getString("body")) }
            if (c.has("left")) {
                val left = c.getInt("left")
                val n = Notes.list(snapshot(note("steps", 1, ""","goal":${8600 + left}""").replace("\"T\"", "\"{n} steps to go\"").replace("\"B\"", "\"A {m} minute walk does it, with time to spare before dinner.\""))).single()
                assertEquals(want, Notes.words(n, snapshot(), "2026-12-17", 1))
            } else {
                val open = c.getJSONArray("habits").let { a -> (0 until a.length()).map { a.getJSONObject(it) } }.map { Notes.HabitLeft(it.getString("id"), it.getString("label"), it.getInt("min")) }
                assertEquals(want, Notes.habitWords(open, c.getInt("streak")))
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

    @Test fun `the words of now`() {
        val task = Notes.list(snapshot(note("a", 100 * MIN, ""","clock":${110 * MIN}""").replace("\"T\"", "\"Website copy in {left}\""))).single()
        assertEquals("Website copy in 10 minutes", Notes.words(task, snapshot(), "2026-12-17", 100 * MIN)!!.title)
        assertEquals("Website copy in 1 minute", Notes.words(task, snapshot(), "2026-12-17", 109 * MIN)!!.title)
        assertNull(Notes.words(task, snapshot(), "2026-12-17", 111 * MIN))
        // He walked: 200 steps missing need no note.
        val steps = Notes.list(snapshot(note("s", 1, ""","goal":10000"""))).single()
        assertNull(Notes.words(steps, WidgetModel.withSteps(snapshot(), 9800, "2026-12-17"), "2026-12-17", 1))
    }

    @Test fun `habits ticked on a widget are left out`() {
        val left = """,\"streak\":12,\"habits\":[{\"id\":\"pushups\",\"label\":\"Push-ups\",\"min\":3},{\"id\":\"plank\",\"label\":\"Plank\",\"min\":1},{\"id\":\"walk\",\"label\":\"Walk\",\"min\":15}]""".replace("\\", "")
        val n = Notes.list(snapshot(note("h", 1, left).replace("\"task\"", "\"habits\""))).single()
        assertNull(Notes.words(n, snapshot(), "2026-12-17", 1))
        val two = WidgetModel.markDone(snapshot(), "habit", "walk", 5)
        assertEquals("Push-ups and plank. Four minutes for both. Day 12 of your streak is safe.", Notes.words(n, two, "2026-12-17", 1)!!.body)
        val one = WidgetModel.markDone(two, "habit", "plank", 5)
        val words = Notes.words(n, one, "2026-12-17", 1)!!
        assertEquals("One habit left", words.title)
        assertEquals("Start", Notes.labelOf(Notes.Button("open", "Start both", null), words))
        assertEquals("Start both", Notes.labelOf(Notes.Button("open", "Start both", null), Notes.Words("Two habits left", "")))
    }
}
