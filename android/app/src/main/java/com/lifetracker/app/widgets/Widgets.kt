package com.lifetracker.app.widgets

import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.action.clickable
import androidx.glance.ImageProvider
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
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
import com.lifetracker.app.StepsStore
import java.io.File
import java.time.ZonedDateTime

/**
 * The home-screen widgets: Day at a glance (4×4), Date day (4×2) and Days together (2×1).
 * The other twelve were removed in Phase 7; a full redesign comes next.
 * Each one draws the snapshot the app wrote (WidgetStore); Done taps go to DoneCallback.
 */
abstract class LtWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val today = StepsStore.dayKey(ZonedDateTime.now(StepsStore.INDIA), StepsStore.rolloverMin(context))
        // A snapshot from an earlier day (the app hasn't opened yet today) starts today empty.
        val snap = WidgetStore.snapshot(context)?.let { WidgetModel.forToday(it, today) }
        provideContent {
            if (snap == null) SetupPrompt(context) else Draw(context, snap)
        }
    }

    @Composable
    abstract fun Draw(context: Context, s: Snapshot)
}

object Widgets {
    val all: List<GlanceAppWidget> = listOf(DayWidget(), DateDayWidget(), TogetherWidget())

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

// ── Day at a glance 4×4 ───────────────────────────────────────────────────────────────────────
class DayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot) {
        val p = s.palette
        Frame(s, openApp(context, "today")) {
            Column(modifier = GlanceModifier.fillMaxSize()) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                    Column(modifier = GlanceModifier.defaultWeight()) {
                        Txt(s.date, p.muted, size = 12)
                        Row(verticalAlignment = Alignment.Bottom) {
                            Txt("${s.streak}", p.text, size = 34, bold = true)
                            Spacer(GlanceModifier.width(6.dp))
                            Txt(s.streakLabel, p.text, size = 12, modifier = GlanceModifier.padding(bottom = 6.dp))
                        }
                    }
                    CharacterImage(context, s, 52.dp)
                    Spacer(GlanceModifier.width(8.dp))
                    Column(horizontalAlignment = Alignment.End) {
                        Txt(s.money, p.points, size = 16, bold = true)
                        Txt(s.levelLabel, p.muted, size = 11)
                    }
                }
                Spacer(GlanceModifier.height(6.dp))
                HabitRings(s, 42)
                Spacer(GlanceModifier.height(6.dp))
                Rule(s)
                Spacer(GlanceModifier.height(6.dp))
                val now = s.now
                // The name takes the width the button leaves (the button has its own width).
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = GlanceModifier.defaultWeight()) {
                        Txt(now?.eyebrow?.ifEmpty { null } ?: s.word("upNextLabel", "Up next"), p.muted, size = 11)
                        Txt(now?.title ?: s.word("allClear", "All clear"), p.text, size = 15, bold = true, lines = 2)
                    }
                    if (now != null) {
                        Spacer(GlanceModifier.width(8.dp))
                        ItemButton(context, s, now)
                    }
                }
                Spacer(GlanceModifier.height(8.dp))
                // Book and game fill the rest of the height, so there is no empty area at any size.
                Row(modifier = GlanceModifier.fillMaxWidth().defaultWeight()) {
                    MediaCard(context, s, s.book, "books", GlanceModifier.defaultWeight().fillMaxHeight())
                    Spacer(GlanceModifier.width(10.dp))
                    MediaCard(context, s, s.game, "games", GlanceModifier.defaultWeight().fillMaxHeight())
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
                Spacer(GlanceModifier.height(3.dp))
                Txt(h.label, s.palette.text, size = 11)
            }
        }
    }
}

/** A cover (or a plain one), title, Reading / Playing, and the page or hours. */
@Composable
private fun MediaCard(context: Context, s: Snapshot, m: Media?, route: String, modifier: GlanceModifier) {
    val p = s.palette
    Row(modifier = modifier.clickable(openApp(context, route)), verticalAlignment = Alignment.CenterVertically) {
        Cover(context, s, m, 46.dp)
        Spacer(GlanceModifier.width(8.dp))
        Column(modifier = GlanceModifier.defaultWeight()) {
            if (m == null) {
                Txt(if (route == "books") s.word("reading", "Reading") else s.word("playing", "Playing"), p.muted, size = 11)
                Txt("Nothing yet", p.text, size = 13, bold = true)
            } else {
                Txt(m.label, p.muted, size = 11)
                Txt(m.title, p.text, size = 13, bold = true, lines = 2)
                Txt(m.line, p.muted, size = 11)
                Spacer(GlanceModifier.height(4.dp))
                Bar(s, m.progress)
            }
        }
    }
}

/** The cover the app saved on this phone, or a plain cover with the first letter. */
@Composable
private fun Cover(context: Context, s: Snapshot, m: Media?, width: Dp) {
    val p = s.palette
    val bitmap = m?.cover?.let { name ->
        val f = File(File(context.filesDir, CoverStore.DIR), name)
        if (f.exists()) BitmapFactory.decodeFile(f.path) else null
    }
    if (bitmap != null) {
        Image(
            provider = ImageProvider(bitmap),
            contentDescription = null,
            contentScale = ContentScale.Fit,
            modifier = GlanceModifier.width(width).fillMaxHeight().cornerRadius(radius(s, 4.dp)),
        )
    } else {
        Box(
            modifier = GlanceModifier.width(width).fillMaxHeight().background(col(p.card2)).cornerRadius(radius(s, 4.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Txt(m?.title?.firstOrNull()?.uppercase() ?: "·", p.muted, size = 18, bold = true, align = TextAlign.Center)
        }
    }
}

// ── Couple widgets (Phase 7) ──────────────────────────────────────────────────────────────────
@Composable
private fun CoupleImage(context: Context, c: Couple?, scene: String, height: Dp) {
    val name = WidgetModel.coupleArt(c?.theme ?: "vice", scene)
    val res = context.resources.getIdentifier(name, "drawable", context.packageName).takeIf { it != 0 } ?: R.drawable.couple_vice_together
    Image(
        provider = ImageProvider(res),
        contentDescription = null,
        contentScale = ContentScale.Fit,
        modifier = GlanceModifier.size(height * 1.1f, height),
    )
}

class DateDayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot) {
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

class TogetherWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot) {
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
class DayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DayWidget() }
class DateDayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DateDayWidget() }
class TogetherWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = TogetherWidget() }
