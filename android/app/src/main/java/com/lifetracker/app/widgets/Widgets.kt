package com.lifetracker.app.widgets

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.appWidgetBackground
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
import com.lifetracker.app.R
import kotlinx.coroutines.flow.MutableStateFlow

/**
 * The home-screen widgets (docs/DESIGN.md "Widgets"): Now (4×2, and with the habits under it when
 * made taller), the next plan (2×2), the four habits (2×2) and Quick note (4×1). Each draws the
 * snapshot the app wrote (WidgetStore) as it stands at this moment (WidgetModel); ticks go to
 * DoneCallback.
 */
abstract class LtWidget : GlanceAppWidget() {
    /** Drawn for the size it has, so it fills it. */
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            // Glance keeps a widget "open" for a while after drawing it; a second change in that time has to be read again here.
            val turn by Widgets.turn.collectAsState()
            val now = remember(turn) { WidgetClock.now(context) }
            val snap = remember(turn) { WidgetStore.snapshot(context, now.day) }
            Draw(context, snap, now)
        }
    }

    /** s is null until the app has been opened once. */
    @Composable
    abstract fun Draw(context: Context, s: Snapshot?, now: WidgetClock)
}

object Widgets {
    /** Goes up with every change, so an open widget draws again. */
    val turn = MutableStateFlow(0)

    private val all: List<Pair<GlanceAppWidget, Class<out GlanceAppWidgetReceiver>>> = listOf(
        NowWidget() to DayWidgetReceiver::class.java,
        NextPlanWidget() to DateDayWidgetReceiver::class.java,
        SmallPlanWidget() to TogetherWidgetReceiver::class.java,
        HabitsWidget() to HabitsWidgetReceiver::class.java,
        NoteWidget() to NoteWidgetReceiver::class.java,
    )

    suspend fun updateAll(context: Context) {
        turn.value++
        for ((w, _) in all) {
            try {
                w.updateAll(context)
            } catch (e: Exception) {
                // One widget failing to draw must not stop the others.
            }
        }
        WidgetTicker.next(context)
    }

    /** Whether one of them is on the home screen. */
    fun any(context: Context): Boolean {
        val m = AppWidgetManager.getInstance(context) ?: return false
        return all.any { (_, r) -> m.getAppWidgetIds(ComponentName(context, r)).isNotEmpty() }
    }
}

private const val WIDE = 220f
/** The row of habits under the picture. */
private const val HABITS_H = 92f

// ── Now ───────────────────────────────────────────────────────────────────────────────────────
class NowWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot?, now: WidgetClock) {
        val size = LocalSize.current
        val p = s?.palette ?: WidgetModel.DEFAULT_PALETTE
        val theme = s?.theme ?: "vice"
        val view = if (s == null) NowView("Life Tracker", "Open the app once", null, "today") else WidgetModel.nowView(s, now.day, now.ms)
        val wide = size.width.value >= WIDE
        val habits = s != null && wide && size.height.value >= 230f
        val h = size.height.value - if (habits) HABITS_H else 0f
        Column(modifier = frame(p, openApp(context, view.route))) {
            Box(modifier = GlanceModifier.fillMaxWidth().height(h.dp), contentAlignment = Alignment.BottomStart) {
                Picture(theme, s?.let { WidgetModel.sceneArt(it, now.ms) } ?: "home-day", size.width.value, h)
                WordsCard(theme, p, view.line, view.title, big = wide, lines = if (!wide && view.taskId != null && h >= 150f) 2 else 1, tickFor = view.taskId)
            }
            if (habits) Row(modifier = GlanceModifier.fillMaxWidth().height(HABITS_H.dp).padding(start = 6.dp, end = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                for (x in s!!.habits) Dial(context, s, x, GlanceModifier.defaultWeight().fillMaxHeight())
            }
        }
    }
}

// ── The next plan ─────────────────────────────────────────────────────────────────────────────
open class NextPlanWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot?, now: WidgetClock) {
        val size = LocalSize.current
        val p = s?.palette ?: WidgetModel.DEFAULT_PALETTE
        val theme = s?.theme ?: "vice"
        val view = if (s == null) PlanView("date-day", "Life Tracker", "Open the app once", "us") else WidgetModel.planView(s, now.day, now.ms)
        // One row of the home screen has no room for a picture with a card on it.
        if (size.height.value < 100f) {
            Box(modifier = frame(p, openApp(context, view.route)), contentAlignment = Alignment.CenterStart) {
                Column(modifier = GlanceModifier.padding(start = 12.dp, end = 8.dp)) {
                    val w = size.width.value - 20f
                    // On a single square "Saturday" is "Sat", and there is no room for "Together".
                    val tiny = size.width.value < 110f
                    val line = if (!tiny) view.line else if (view.line.endsWith("day") && view.line != "Today") view.line.take(3) else view.line.takeIf { it.length < 8 } ?: ""
                    val two = size.height.value >= 70f && view.title.split(' ').all { !tiny || it.length <= 6 }
                    if (size.height.value >= 58f && line.isNotEmpty()) Words(line, theme, w, 14.5f, soft(p.ink), strong = false)
                    Words(view.title, theme, w, if (tiny) 14.5f else 16.5f, p.ink, lines = if (two) 2 else 1)
                }
            }
            return
        }
        Box(modifier = frame(p, openApp(context, view.route)), contentAlignment = Alignment.BottomStart) {
            Picture(theme, view.art, size.width.value, size.height.value)
            WordsCard(theme, p, view.line, view.title, big = size.width.value >= WIDE)
        }
    }
}
/** The old "Days together" keeps its place on the home screen and shows the next plan in small. */
class SmallPlanWidget : NextPlanWidget()

// ── The four habits ───────────────────────────────────────────────────────────────────────────
class HabitsWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot?, now: WidgetClock) {
        val size = LocalSize.current
        val p = s?.palette ?: WidgetModel.DEFAULT_PALETTE
        if (s == null) {
            Box(modifier = frame(p, openApp(context, "today")).padding(14.dp), contentAlignment = Alignment.CenterStart) { Words("Open the app once", "vice", size.width.value - 28f, 16.5f, p.ink, lines = 3) }
            return
        }
        val inOneRow = size.width.value >= size.height.value * 1.6f
        Column(modifier = frame(p, openApp(context, "today")).padding(start = 6.dp, end = 6.dp, top = 6.dp, bottom = 6.dp)) {
            for (row in if (inOneRow) listOf(s.habits) else s.habits.chunked(2)) {
                Row(modifier = GlanceModifier.fillMaxWidth().defaultWeight(), verticalAlignment = Alignment.CenterVertically) {
                    for (h in row) Dial(context, s, h, GlanceModifier.defaultWeight().fillMaxHeight())
                }
            }
        }
    }
}

/** A dial with its name. Push-ups and plank tick here; steps and pages open the app. */
@Composable
private fun Dial(context: Context, s: Snapshot, h: Habit, modifier: GlanceModifier) {
    val ticks = h.id == "pushups" || h.id == "plank"
    val tap = if (ticks && !h.done) doneAction("habit", h.id) else openApp(context, "today")
    val say = if (h.done) "${h.label} done" else if (ticks) "Tick ${h.label}" else "${h.label} ${h.text}"
    Column(modifier = modifier.clickable(tap), horizontalAlignment = Alignment.CenterHorizontally, verticalAlignment = Alignment.CenterVertically) {
        Image(provider = ImageProvider(dialBitmap(context, s, h, 42f)), contentDescription = say, modifier = GlanceModifier.size(DIAL_BOX.dp))
        Words(h.text, s.theme, 84f, 14f, s.palette.ink, strong = false)
    }
}

// ── Quick note ────────────────────────────────────────────────────────────────────────────────
class NoteWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot?, now: WidgetClock) {
        val size = LocalSize.current
        val p = s?.palette ?: WidgetModel.DEFAULT_PALETTE
        val h = size.height.value.coerceAtMost(72f)
        val open = openApp(context, "quick-note")
        // The home screen gives it a whole row; the pill itself stays as tall as on the page.
        Box(modifier = GlanceModifier.fillMaxSize().clickable(open), contentAlignment = Alignment.Center) {
            Row(modifier = GlanceModifier.fillMaxWidth().height(h.dp).appWidgetBackground().background(col(p.card)).cornerRadius((h / 2).dp).clickable(open).padding(start = 20.dp, end = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                if (size.width.value >= 130f) {
                    Words("Jot something down", s?.theme ?: "vice", size.width.value - 86f, 17f, soft(p.ink), strong = false)
                    Spacer(GlanceModifier.defaultWeight())
                } else Spacer(GlanceModifier.width(0.dp))
                Image(provider = ImageProvider(knobBitmap(context, p, R.drawable.wi_plus, 44f, 22f)), contentDescription = "Quick note", modifier = GlanceModifier.size(44.dp))
            }
        }
    }
}

// ── Receivers (one per widget, listed in AndroidManifest.xml) ─────────────────────────────────
// Their names never change: a widget already on the home screen is tied to its receiver.
class DayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = NowWidget() }
class DateDayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = NextPlanWidget() }
class TogetherWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = SmallPlanWidget() }
class HabitsWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = HabitsWidget() }
class NoteWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = NoteWidget() }
