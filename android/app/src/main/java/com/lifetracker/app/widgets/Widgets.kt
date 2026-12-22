package com.lifetracker.app.widgets

import android.content.Context
import android.os.SystemClock
import android.util.TypedValue
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxHeight
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.TextAlign
import com.lifetracker.app.R

/**
 * The home-screen widgets (Phase 5): the original four (Large 4×2, Steps 2×2, Brain dump 2×2,
 * Timer 4×1) and the set in design/widgets/ (Day at a glance 4×4, Your day 4×3, Up next 4×2,
 * Week strip 4×2, Level 2×2, Book and game 2×2, Streak 1×1, Quick add 1×1).
 * Each one draws the snapshot the app wrote (WidgetStore); Done taps go to DoneCallback.
 */
abstract class LtWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = WidgetStore.snapshot(context)
        val later = WidgetStore.laterIndex(context)
        provideContent {
            if (snap == null) SetupPrompt(context) else Draw(context, snap, later)
        }
    }

    @Composable
    abstract fun Draw(context: Context, s: Snapshot, later: Int)
}

object Widgets {
    val all: List<GlanceAppWidget> = listOf(
        LargeWidget(), StepsWidget(), DumpWidget(), TimerWidget(), DayWidget(), ListWidget(),
        UpNextWidget(), WeekWidget(), LevelWidget(), MediaWidget(), StreakWidget(), QuickAddWidget(),
        DateDayWidget(), MovieNightWidget(), TogetherWidget(),
    )

    suspend fun updateAll(context: Context) {
        for (w in all) {
            try {
                w.updateAll(context)
            } catch (e: Exception) {
                // One widget failing to draw must not stop the others.
            }
        }
    }
}

/** Done for an item, or an Open link for things the widget can't tick (pages). */
@Composable
private fun ItemButton(context: Context, s: Snapshot, item: Item) {
    if (item.kind == "open") PrimaryButton(s, s.word("logPages", "Open"), openApp(context, item.id))
    else PrimaryButton(s, s.word("done", "Done"), doneAction(item.kind, item.id))
}

// ── Large 4×2 ─────────────────────────────────────────────────────────────────────────────────
class LargeWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "today"), pad = 0.dp) {
            Row(modifier = GlanceModifier.fillMaxSize()) {
                Box(
                    modifier = GlanceModifier.width(110.dp).fillMaxHeight().background(col(p.card)),
                    contentAlignment = Alignment.BottomCenter,
                ) {
                    CharacterImage(context, s, 130.dp)
                }
                Column(modifier = GlanceModifier.defaultWeight().fillMaxHeight().padding(12.dp)) {
                    SpeechLine(s, WidgetModel.lineAt(s.lines, System.currentTimeMillis()), lines = 3)
                    Spacer(GlanceModifier.defaultWeight())
                    val now = s.now
                    Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = GlanceModifier.defaultWeight()) {
                            Txt(now?.eyebrow ?: s.word("allClear"), p.accent, size = 11, bold = true)
                            Txt(now?.title ?: s.word("habitsTitle"), p.text, size = 16, bold = true)
                        }
                        if (now != null) ItemButton(context, s, now)
                    }
                    Spacer(GlanceModifier.height(4.dp))
                    Txt("${s.streak} ${s.streakLabel} · ${s.money} · ${s.habitsDone}/4", p.muted, size = 11)
                }
            }
        }
    }
}

/** The character's line: a cream bubble in Vice, a line with an accent rule in the sharp themes. */
@Composable
fun SpeechLine(s: Snapshot, text: String, lines: Int = 2) {
    val p = s.palette
    if (s.sharp) {
        Row(modifier = GlanceModifier.fillMaxWidth()) {
            Box(modifier = GlanceModifier.width(2.dp).height(36.dp).background(col(p.accent))) {}
            Spacer(GlanceModifier.width(8.dp))
            Txt(text, p.text, size = 13, lines = lines)
        }
    } else {
        Box(modifier = GlanceModifier.fillMaxWidth().background(col(p.text)).cornerRadius(12.dp).padding(horizontal = 10.dp, vertical = 8.dp)) {
            Txt(text, p.bg, size = 13, bold = true, lines = lines)
        }
    }
}

// ── Steps 2×2 ─────────────────────────────────────────────────────────────────────────────────
class StepsWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "today")) {
            Column(modifier = GlanceModifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalAlignment = Alignment.CenterVertically) {
                Ring(s, 88.dp, if (s.stepsTarget > 0) s.steps.toFloat() / s.stepsTarget else 0f) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Txt("%,d".format(s.steps), p.text, size = 17, bold = true)
                        Txt(s.word("ofTarget"), p.faint, size = 10)
                    }
                }
                Spacer(GlanceModifier.height(6.dp))
                Txt(s.stepsLine, p.text, size = 12, bold = true, align = TextAlign.Center)
            }
        }
    }
}

// ── Brain dump 2×2 ────────────────────────────────────────────────────────────────────────────
class DumpWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "capture")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Txt(s.word("brainDump").uppercase(), p.points, size = 11, bold = true, modifier = GlanceModifier.defaultWeight())
                    Avatar(context, s, 36.dp)
                }
                Spacer(GlanceModifier.height(6.dp))
                Txt(s.word("dumpLine"), p.text, size = 14, bold = true, lines = 3)
                Spacer(GlanceModifier.defaultWeight())
                PlusButton(context, s, 48)
            }
        }
    }
}

@Composable
fun PlusButton(context: Context, s: Snapshot, size: Int) {
    val p = s.palette
    Box(
        modifier = GlanceModifier.size(size.dp).background(col(p.primary)).cornerRadius(radius(s, (size / 2).dp)).clickable(openApp(context, "capture")),
        contentAlignment = Alignment.Center,
    ) {
        Txt("+", p.primaryInk, size = (size / 2), bold = true)
    }
}

// ── Timer 4×1 ─────────────────────────────────────────────────────────────────────────────────
class TimerWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        val t = s.timer?.takeIf { it.endsAt > System.currentTimeMillis() }
        Frame(s, openApp(context, "today"), pad = 10.dp) {
            Row(modifier = GlanceModifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                Ring(s, 36.dp, if (t != null) 0.7f else 0f)
                Spacer(GlanceModifier.width(10.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    if (t != null) {
                        AndroidRemoteViews(remoteViews = countdown(context, t.endsAt, p.text))
                        Txt("${t.label} · ${t.title}", p.muted, size = 11)
                    } else {
                        Txt(s.word("idle"), p.text, size = 15, bold = true)
                        Txt(s.now?.title ?: "", p.muted, size = 11)
                    }
                }
                if (t != null) GhostButton(s, s.word("stop", "Stop"), actionRunCallback<DoneCallback>(timerParams(t.sessionId)))
                else PrimaryButton(s, s.word("startFocus", "Start focus"), openApp(context, "today"))
            }
        }
    }
}

private fun timerParams(id: String) = androidx.glance.action.actionParametersOf(WidgetKeys.KIND to "timer", WidgetKeys.ID to id)

/** A live countdown (Glance can't tick by itself; a Chronometer can). */
internal fun countdown(context: Context, endsAt: Long, colour: Long): RemoteViews {
    val rv = RemoteViews(context.packageName, R.layout.widget_countdown)
    val left = endsAt - System.currentTimeMillis()
    rv.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + left, null, true)
    rv.setChronometerCountDown(R.id.countdown, true)
    rv.setTextColor(R.id.countdown, colour.toInt())
    rv.setTextViewTextSize(R.id.countdown, TypedValue.COMPLEX_UNIT_SP, 22f)
    return rv
}

// ── Day at a glance 4×4 ───────────────────────────────────────────────────────────────────────
class DayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "today")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                    Column(modifier = GlanceModifier.defaultWeight()) {
                        Txt(s.date, p.muted, size = 12)
                        Row(verticalAlignment = Alignment.Bottom) {
                            Txt("${s.streak}", p.text, size = 40, bold = true)
                            Spacer(GlanceModifier.width(6.dp))
                            Txt(s.streakLabel, p.text, size = 12, modifier = GlanceModifier.padding(bottom = 8.dp))
                        }
                    }
                    CharacterImage(context, s, 56.dp)
                    Spacer(GlanceModifier.width(8.dp))
                    Column(horizontalAlignment = Alignment.End) {
                        Txt(s.money, p.points, size = 17, bold = true)
                        Txt(s.levelLabel, p.muted, size = 11)
                    }
                }
                Spacer(GlanceModifier.height(8.dp))
                HabitRings(s, 46)
                Spacer(GlanceModifier.height(8.dp))
                Rule(s)
                Spacer(GlanceModifier.height(8.dp))
                val now = s.now
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = GlanceModifier.defaultWeight()) {
                        Txt(now?.eyebrow ?: s.word("upNextLabel"), p.muted, size = 11)
                        Txt(now?.title ?: s.word("allClear"), p.text, size = 15, bold = true)
                        if (now != null) Txt(now.sub, p.muted, size = 11, lines = 2)
                    }
                    if (now != null) ItemButton(context, s, now)
                }
                Spacer(GlanceModifier.defaultWeight())
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    MediaMini(s, s.book, GlanceModifier.defaultWeight())
                    Spacer(GlanceModifier.width(14.dp))
                    MediaMini(s, s.game, GlanceModifier.defaultWeight())
                }
            }
        }
    }
}

@Composable
private fun HabitRings(s: Snapshot, size: Int) {
    Row(modifier = GlanceModifier.fillMaxWidth()) {
        for (h in s.habits) {
            Column(modifier = GlanceModifier.defaultWeight(), horizontalAlignment = Alignment.CenterHorizontally) {
                Ring(s, size.dp, h.progress, h.done)
                Spacer(GlanceModifier.height(4.dp))
                Txt(h.label, s.palette.text, size = 11)
            }
        }
    }
}

@Composable
private fun MediaMini(s: Snapshot, m: Media?, modifier: GlanceModifier) {
    Column(modifier = modifier) {
        if (m != null) {
            Txt("${m.label}, ${m.line}", s.palette.muted, size = 11)
            Spacer(GlanceModifier.height(4.dp))
            Bar(s, m.progress)
        }
    }
}

// ── Your day, listed 4×3 ──────────────────────────────────────────────────────────────────────
class ListWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "today")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Txt(s.word("yourDay"), p.text, size = 20, bold = true, modifier = GlanceModifier.defaultWeight())
                    for (i in 0 until 4) {
                        Box(modifier = GlanceModifier.size(10.dp).background(col(if (i < s.habitsDone) p.accent else p.card2)).cornerRadius(radius(s, 5.dp))) {}
                        Spacer(GlanceModifier.width(5.dp))
                    }
                }
                Spacer(GlanceModifier.height(6.dp))
                ListRow(s, s.word("habitsTitle"), s.word("todayOf"), null)
                ListRow(s, s.doFirstLabel, s.doFirstLine, null)
                s.book?.let { ListRow(s, "${it.label}: ${it.title}", it.line, it.progress) }
                s.game?.let { ListRow(s, "${it.label}: ${it.title}", it.line, it.progress) }
                ListRow(s, s.money, s.xpLine, s.xpProgress, last = true)
            }
        }
    }
}

@Composable
private fun ListRow(s: Snapshot, title: String, right: String, progress: Float?, last: Boolean = false) {
    val p = s.palette
    Column(modifier = GlanceModifier.fillMaxWidth().padding(vertical = 5.dp)) {
        Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Txt(title, p.text, size = 13, bold = true, modifier = GlanceModifier.defaultWeight())
            Txt(right, p.muted, size = 11)
        }
        if (progress != null) {
            Spacer(GlanceModifier.height(4.dp))
            Bar(s, progress)
        }
        // Inside the row's Column, so the list stays well under Glance's 10 children per Column.
        if (!last && progress == null) {
            Spacer(GlanceModifier.height(5.dp))
            Rule(s)
        }
    }
}

// ── Up next, one at a time 4×2 ────────────────────────────────────────────────────────────────
class UpNextWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        val list = s.upNext
        Frame(s, openApp(context, "tasks"), pad = 10.dp) {
            Box(modifier = GlanceModifier.fillMaxSize().background(col(p.card)).cornerRadius(radius(s, 16.dp)).padding(12.dp)) {
                if (list.isEmpty()) {
                    Row(modifier = GlanceModifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                        Txt(s.word("allClear"), p.text, size = 17, bold = true, modifier = GlanceModifier.defaultWeight())
                        CharacterImage(context, s, 70.dp, pose = "cheer")
                    }
                } else {
                    val i = WidgetModel.laterIndex(later, list.size)
                    val item = list[i]
                    Row(modifier = GlanceModifier.fillMaxSize()) {
                        Column(modifier = GlanceModifier.defaultWeight()) {
                            Txt(s.word("upNextOf").replace("{i}", "${i + 1}").replace("{n}", "${list.size}"), p.muted, size = 11)
                            Txt(item.title, p.text, size = 16, bold = true)
                            Txt(item.sub, p.muted, size = 11, lines = 1)
                            Spacer(GlanceModifier.defaultWeight())
                            Row {
                                ItemButton(context, s, item)
                                Spacer(GlanceModifier.width(8.dp))
                                if (list.size > 1) GhostButton(s, s.word("later", "Later"), actionRunCallback<LaterCallback>())
                            }
                        }
                        Column(modifier = GlanceModifier.fillMaxHeight(), verticalAlignment = Alignment.Bottom) {
                            CharacterImage(context, s, 60.dp)
                        }
                    }
                }
            }
        }
    }
}

// ── Week strip 4×2 ────────────────────────────────────────────────────────────────────────────
class WeekWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "today")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Txt(s.word("thisWeek"), p.text, size = 18, bold = true, modifier = GlanceModifier.defaultWeight())
                    Txt(s.word("todayOf"), p.muted, size = 12)
                }
                Spacer(GlanceModifier.height(10.dp))
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    for (d in s.week) {
                        Column(modifier = GlanceModifier.defaultWeight(), horizontalAlignment = Alignment.CenterHorizontally) {
                            WeekSquare(s, d)
                            Spacer(GlanceModifier.height(4.dp))
                            Txt(d.label, if (d.today) p.text else p.muted, size = 11, bold = d.today)
                        }
                    }
                }
                Spacer(GlanceModifier.defaultWeight())
                Txt(s.word("weekNote"), p.faint, size = 11, lines = 2)
            }
        }
    }
}

/** Filled: all four. Outline: three (streak kept). Empty otherwise; today has a light edge. */
@Composable
private fun WeekSquare(s: Snapshot, d: WeekDay) {
    val p = s.palette
    val r = radius(s, 8.dp)
    val edge = when {
        d.today -> p.text
        d.mark == "full" || d.mark == "kept" -> p.accent
        else -> p.card2
    }
    val fill = when (d.mark) {
        "full" -> p.accent
        "future" -> p.bg
        else -> p.card
    }
    Box(modifier = GlanceModifier.size(30.dp).background(col(edge)).cornerRadius(r).padding(if (d.today) 2.dp else 1.5.dp)) {
        Box(modifier = GlanceModifier.fillMaxSize().background(col(fill)).cornerRadius(r)) {}
    }
}

// ── Level and points 2×2 ──────────────────────────────────────────────────────────────────────
class LevelWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "achievements")) {
            Column(modifier = GlanceModifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalAlignment = Alignment.CenterVertically) {
                Ring(s, 70.dp, s.xpProgress) { Txt("${s.level}", p.text, size = 22, bold = true) }
                Spacer(GlanceModifier.height(6.dp))
                Txt(s.money, p.points, size = 16, bold = true)
                Txt(s.xpLine, p.muted, size = 11, align = TextAlign.Center)
            }
        }
    }
}

// ── Book and game 2×2 ─────────────────────────────────────────────────────────────────────────
class MediaWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Frame(s, openApp(context, "books")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                MediaRow(context, s, s.book, "books")
                Spacer(GlanceModifier.height(10.dp))
                MediaRow(context, s, s.game, "games")
                Spacer(GlanceModifier.defaultWeight())
                Txt(s.word("tapToLog"), p.faint, size = 10)
            }
        }
    }
}

@Composable
private fun MediaRow(context: Context, s: Snapshot, m: Media?, route: String) {
    val p = s.palette
    Row(modifier = GlanceModifier.fillMaxWidth().clickable(openApp(context, route)), verticalAlignment = Alignment.CenterVertically) {
        Box(modifier = GlanceModifier.size(26.dp, 38.dp).background(col(p.card2)).cornerRadius(radius(s, 4.dp))) {}
        Spacer(GlanceModifier.width(8.dp))
        Column(modifier = GlanceModifier.defaultWeight()) {
            Txt(m?.label ?: "", p.muted, size = 10)
            Txt(m?.title ?: "—", p.text, size = 12, bold = true)
            Spacer(GlanceModifier.height(3.dp))
            Bar(s, m?.progress ?: 0f)
        }
    }
}

// ── Streak 1×1 and Quick add 1×1 ──────────────────────────────────────────────────────────────
class StreakWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        Frame(s, openApp(context, "today"), pad = 4.dp) {
            Column(modifier = GlanceModifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalAlignment = Alignment.CenterVertically) {
                Avatar(context, s, 26.dp)
                Txt("${s.streak}", s.palette.text, size = 18, bold = true)
            }
        }
    }
}

class QuickAddWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        Box(
            modifier = GlanceModifier.fillMaxSize().background(col(p.primary)).cornerRadius(radius(s, 22.dp)).clickable(openApp(context, "capture")),
            contentAlignment = Alignment.Center,
        ) {
            Txt("+", p.primaryInk, size = 30, bold = true)
        }
    }
}

// ── Special days (Phase 7): date day 4×2, movie night 2×2, days together 2×1 ───────────────────
@Composable
private fun CoupleImage(context: Context, c: Couple?, scene: String, height: androidx.compose.ui.unit.Dp) {
    val name = WidgetModel.coupleArt(c?.theme ?: "vice", scene)
    val res = context.resources.getIdentifier(name, "drawable", context.packageName).takeIf { it != 0 } ?: R.drawable.couple_vice_together
    androidx.glance.Image(
        provider = androidx.glance.ImageProvider(res),
        contentDescription = null,
        contentScale = androidx.glance.layout.ContentScale.Fit,
        modifier = GlanceModifier.size(height * 1.1f, height),
    )
}

class DateDayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        val c = s.couple
        val card = c?.date ?: CoupleCard("Special days", "Open the app once", "together", "special", null)
        Frame(s, openApp(context, card.route.ifEmpty { "today" }), pad = 12.dp) {
            Row(modifier = GlanceModifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                CoupleImage(context, c, card.scene, 96.dp)
                Spacer(GlanceModifier.width(10.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Txt(card.title, p.text, size = 16, bold = true, lines = 2)
                    Spacer(GlanceModifier.height(4.dp))
                    Txt(card.line, p.accent, size = 13, bold = true, lines = 2)
                    Spacer(GlanceModifier.height(4.dp))
                    Txt(c?.togetherLine ?: "", p.muted, size = 11)
                }
            }
        }
    }
}

class MovieNightWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        val c = s.couple
        val card = c?.movie ?: CoupleCard("Movie night", "Open the app once", "movie", "special", null)
        val starts = card.startsAt?.takeIf { it > System.currentTimeMillis() }
        Frame(s, openApp(context, card.route.ifEmpty { "today" }), pad = 10.dp) {
            Column(modifier = GlanceModifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
                CoupleImage(context, c, "movie", 64.dp)
                Txt(card.title, p.text, size = 13, bold = true, align = TextAlign.Center)
                if (starts != null) AndroidRemoteViews(remoteViews = countdown(context, starts, p.points))
                Txt(card.line, p.muted, size = 11, align = TextAlign.Center, lines = 2)
            }
        }
    }
}

class TogetherWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, later: Int) {
        val p = s.palette
        val c = s.couple
        Frame(s, openApp(context, "special"), pad = 8.dp) {
            Row(modifier = GlanceModifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
                CoupleImage(context, c, "together", 56.dp)
                Spacer(GlanceModifier.width(6.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Txt(c?.together?.let { "%,d".format(it) } ?: "♥", p.text, size = 22, bold = true)
                    Txt(if (c?.together != null) "days together" else (c?.togetherLine ?: ""), p.muted, size = 11, lines = 2)
                }
            }
        }
    }
}

// ── Receivers (one per widget, listed in AndroidManifest.xml) ─────────────────────────────────
class LargeWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = LargeWidget() }
class StepsWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = StepsWidget() }
class DumpWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DumpWidget() }
class TimerWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = TimerWidget() }
class DayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DayWidget() }
class ListWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = ListWidget() }
class UpNextWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = UpNextWidget() }
class WeekWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = WeekWidget() }
class LevelWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = LevelWidget() }
class MediaWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = MediaWidget() }
class StreakWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = StreakWidget() }
class QuickAddWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = QuickAddWidget() }
class DateDayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DateDayWidget() }
class MovieNightWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = MovieNightWidget() }
class TogetherWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = TogetherWidget() }
