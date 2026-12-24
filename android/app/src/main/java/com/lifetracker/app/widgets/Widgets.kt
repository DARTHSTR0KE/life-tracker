package com.lifetracker.app.widgets

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.Dp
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
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ColumnScope
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import com.lifetracker.app.R

/**
 * The three home-screen widgets (docs/DESIGN.md "Widgets"): Today (4×4, and 4×2 when made
 * smaller), Date day (4×2 and 2×2) and Days together (2×1 and 1×1). Each draws the snapshot the
 * app wrote (WidgetStore) as it stands at this moment (WidgetModel); ticks go to DoneCallback.
 */
abstract class LtWidget : GlanceAppWidget() {
    /** Drawn for the size it has, so it fills it. */
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val now = WidgetClock.now(context)
        val snap = WidgetStore.snapshot(context, now.day)
        provideContent {
            if (snap == null) Welcome(context, now) else Draw(context, snap, now)
        }
    }

    @Composable
    abstract fun Draw(context: Context, s: Snapshot, now: WidgetClock)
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

private val narrow @Composable get() = LocalSize.current.width < 220.dp

/** Before the app has written a snapshot: open it once. */
@Composable
private fun Welcome(context: Context, now: WidgetClock) {
    val p = WidgetModel.DEFAULT_PALETTE
    val form = if (narrow) Form.SMALL else Form.WIDE
    Picture(p, WidgetModel.artName("vice", "street", form, now.ms, now.hour), walks = true, top = narrow, route = "today", context = context) {
        if (LocalSize.current.height >= 90.dp) Heading("Life Tracker", "vice", LocalSize.current.width - 32.dp)
        Txt("Open the app once", WHITE, lines = 2)
    }
}

/** One full picture with words on top. */
@Composable
private fun Picture(p: Palette, art: String, walks: Boolean, top: Boolean, route: String, context: Context, over: @Composable () -> Unit = {}, words: @Composable ColumnScope.() -> Unit) {
    Box(modifier = frame(p, openApp(context, route))) {
        Scene(art, walks)
        Fade(top)
        // The heading's picture has 4 dp of its own around it for the shadow.
        Column(modifier = GlanceModifier.fillMaxSize().padding(start = 12.dp, top = 12.dp, end = 12.dp, bottom = 9.dp)) { words() }
        over()
    }
}

// ── Today ─────────────────────────────────────────────────────────────────────────────────────
class DayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, now: WidgetClock) {
        val size = LocalSize.current
        val view = WidgetModel.nowView(s, now.day, now.ms)
        val art = WidgetModel.sceneArt(s, now.ms)
        if (size.height >= 230.dp && size.width >= 220.dp) Tall(context, s, now, view, art, media = size.height >= 300.dp) else Wide(context, s, now, view, art)
    }

    /** 4×2: the whole widget is the scene, with the task on top. */
    @Composable
    private fun Wide(context: Context, s: Snapshot, now: WidgetClock, view: NowView, art: String) {
        val size = LocalSize.current
        val small = narrow
        val name = WidgetModel.artName(s.theme, art, if (small) Form.SMALL else Form.WIDE, now.ms, now.hour)
        Picture(s.palette, name, WidgetModel.walks(art), top = small || art == "movie" || art == "apart", route = view.route, context = context) {
            Heading(view.title, s.theme, if (small) size.width - 32.dp else size.width * 0.56f, sizeSp = if (small) 20f else 24f, lines = if (size.height >= 130.dp) 2 else 1)
            Txt(view.line, WHITE, bold = true, lines = 2, modifier = GlanceModifier.padding(start = 4.dp).width(if (small) size.width - 32.dp else size.width * 0.56f))
            if (view.taskId != null) {
                Spacer(GlanceModifier.defaultWeight())
                Row(modifier = GlanceModifier.padding(start = 4.dp)) { TickBox(s, view.taskId, view.title, WHITE, Alignment.BottomStart) }
            }
        }
    }

    /** 4×4: the scene, the four rings, the task, and the game and the book. */
    @Composable
    private fun Tall(context: Context, s: Snapshot, now: WidgetClock, view: NowView, art: String, media: Boolean) {
        val p = s.palette
        Column(modifier = frame(p, openApp(context, "today"))) {
            // The scene takes what the rest leaves, so there is no empty area at any height.
            Box(modifier = GlanceModifier.fillMaxWidth().defaultWeight()) {
                Scene(WidgetModel.artName(s.theme, art, Form.BIG, now.ms, now.hour), WidgetModel.walks(art))
            }
            Row(modifier = GlanceModifier.fillMaxWidth().padding(start = 8.dp, end = 8.dp, top = 8.dp)) {
                for (h in s.habits) Ring(context, s, h, GlanceModifier.defaultWeight())
            }
            Box(modifier = GlanceModifier.fillMaxWidth().padding(start = 12.dp, end = 12.dp, top = 4.dp, bottom = if (media) 0.dp else 12.dp)) {
                Row(
                    modifier = GlanceModifier.fillMaxWidth().background(col(p.card)).cornerRadius(if (s.theme == "vice") 12.dp else 2.dp).padding(start = 12.dp, end = 5.dp, top = 3.dp, bottom = 3.dp).clickable(openApp(context, view.route)),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = GlanceModifier.defaultWeight()) {
                        Txt(view.title, p.text, size = 15, bold = true)
                        Txt(view.line, p.muted, size = 12)
                    }
                    if (view.taskId != null) TickBox(s, view.taskId, view.title, p.muted) else Spacer(GlanceModifier.height(48.dp))
                }
            }
            if (media) {
                val wide = LocalSize.current.width >= 260.dp
                Row(modifier = GlanceModifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, top = 11.dp, bottom = 12.dp)) {
                    if (wide || s.book == null) {
                        MediaCard(context, s, s.game, s.word("noGame", "No game yet"), "games", GlanceModifier.defaultWeight())
                        if (wide) Spacer(GlanceModifier.width(12.dp))
                    }
                    if (wide || s.book != null) MediaCard(context, s, s.book, s.word("noBook", "No book yet"), "books", GlanceModifier.defaultWeight())
                }
            }
        }
    }
}

/** A ring with its name. Push-ups and plank tick here; steps and pages open the app. */
@Composable
private fun Ring(context: Context, s: Snapshot, h: Habit, modifier: GlanceModifier) {
    val ticks = h.id == "pushups" || h.id == "plank"
    val tap = if (ticks && !h.done) doneAction("habit", h.id) else openApp(context, if (h.id == "read") "books" else "today")
    val say = if (h.done) "${h.label} done" else if (ticks) "Tick ${h.label}" else "${h.label} ${h.text}"
    Column(modifier = modifier.clickable(tap).padding(top = 4.dp, bottom = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Image(provider = ImageProvider(ringBitmap(context, s, h, 38f)), contentDescription = say, modifier = GlanceModifier.size(38.dp))
        Txt(h.label, s.palette.muted, size = 12, modifier = GlanceModifier.padding(top = 2.dp))
    }
}

/** A cover with the title, where you are, and how far. */
@Composable
private fun MediaCard(context: Context, s: Snapshot, m: Media?, none: String, route: String, modifier: GlanceModifier) {
    val p = s.palette
    Row(modifier = modifier.height(57.dp).clickable(openApp(context, route)), verticalAlignment = Alignment.CenterVertically) {
        val cover = GlanceModifier.size(40.dp, 57.dp).cornerRadius(5.dp)
        if (m == null) Box(modifier = cover.background(col(p.card2))) {}
        else Image(provider = coverImage(context, m), contentDescription = null, contentScale = ContentScale.Crop, modifier = cover)
        Column(modifier = GlanceModifier.defaultWeight().padding(start = 10.dp)) {
            if (m == null) {
                Txt(none, p.muted, size = 12, lines = 2)
            } else {
                Txt(m.title, p.text, size = 13, bold = true)
                Txt(m.line, p.muted, size = 12)
                Image(
                    provider = ImageProvider(barBitmap(context, s, m.progress, 92f)),
                    contentDescription = null,
                    contentScale = ContentScale.FillBounds,
                    modifier = GlanceModifier.fillMaxWidth().height(if (s.theme == "vice") 11.dp else 10.dp).padding(top = 6.dp),
                )
            }
        }
    }
}

// ── Date day ──────────────────────────────────────────────────────────────────────────────────
class DateDayWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, now: WidgetClock) {
        val size = LocalSize.current
        val small = narrow
        val view = WidgetModel.dateView(s, now.day, now.ms, now.hour)
        val name = WidgetModel.artName(s.theme, view.art, if (small) Form.SMALL else Form.WIDE, now.ms, now.hour)
        val top = small || view.art == "movie" || view.art == "apart"
        val width: Dp = if (small) size.width - 32.dp else size.width * 0.52f
        Picture(
            s.palette, name, WidgetModel.walks(view.art), top, view.route, context,
            over = { if (view.bubble != null) Bubble(view.bubble, small) },
        ) {
            // Small: Ar's question takes the place of the words.
            if (view.bubble == null || !small) {
                // Small: only the name and the count, so the words stay above their heads.
                val (title, line) = if (small && '\n' in view.title) view.title.split('\n', limit = 2) else listOf(view.title, view.line)
                Heading(title, s.theme, width, sizeSp = if (small) 20f else 24f, lines = if (!small && size.height >= 100.dp) 2 else 1)
                Txt(line, WHITE, bold = true, modifier = GlanceModifier.padding(start = 4.dp).width(width))
            }
        }
    }
}

/** What Ar says, at the top right. */
@Composable
private fun Bubble(text: String, small: Boolean) {
    Box(modifier = GlanceModifier.fillMaxSize().padding(top = 14.dp, end = if (small) 10.dp else 18.dp), contentAlignment = Alignment.TopEnd) {
        Box(modifier = GlanceModifier.background(ImageProvider(R.drawable.widget_bubble)).padding(start = 11.dp, end = 11.dp, top = 7.dp, bottom = 7.dp)) {
            Txt(text, 0xFF1A1230, bold = true)
        }
    }
}

// ── Days together ─────────────────────────────────────────────────────────────────────────────
class TogetherWidget : LtWidget() {
    @Composable
    override fun Draw(context: Context, s: Snapshot, now: WidgetClock) {
        val p = s.palette
        val size = LocalSize.current
        val n = WidgetModel.togetherDays(s.since, now.day)
        val number = n?.let { WidgetModel.grouped(it) } ?: ""
        // The day before a plan and on the day, its scene lies behind the number.
        val art = WidgetModel.dateArt(s, now.ms)
        if (WidgetModel.isPlan(art)) {
            val name = WidgetModel.artName(s.theme, art, if (size.width < size.height * 1.4f) Form.SMALL else Form.WIDE, now.ms, now.hour)
            Box(modifier = frame(p, openApp(context, "us"))) {
                Scene(name, walks = false)
                Fade(top = size.width < 110.dp)
                Column(modifier = GlanceModifier.fillMaxSize().padding(8.dp)) {
                    if (n != null) {
                        Heading(number, s.theme, size.width - 16.dp, sizeSp = if (size.width < 110.dp) 18f else 24f, lines = 1)
                        if (size.width >= 110.dp || size.height >= 90.dp) Txt(if (n == 1L) "day" else "days", WHITE, size = 12, bold = true, modifier = GlanceModifier.padding(start = 4.dp))
                    }
                }
            }
            return
        }
        Box(modifier = frame(p, openApp(context, "us")).background(col(p.card)), contentAlignment = Alignment.Center) {
            if (size.width < 110.dp) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Heart(if (size.height >= 90.dp) 30.dp else 20.dp)
                    if (n != null) Heading(number, s.theme, size.width - 8.dp, sizeSp = if (number.length > 3) 18f else 22f, lines = 1, colour = p.text, shadow = false)
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Heart(30.dp)
                    Spacer(GlanceModifier.width(8.dp))
                    Column {
                        if (n != null) {
                            Heading(number, s.theme, size.width - 70.dp, sizeSp = 26f, lines = 1, colour = p.text, shadow = false)
                            // Only where there is height for it: one row on many phones is about 60 dp.
                            if (size.height >= 76.dp) Txt(if (n == 1L) "day together" else "days together", p.muted, size = 12, modifier = GlanceModifier.padding(start = 4.dp))
                        } else Txt("Add the day you made it official", p.text, lines = 3)
                    }
                }
            }
        }
    }
}

@Composable
private fun Heart(size: Dp) {
    Image(provider = ImageProvider(R.drawable.widget_heart), contentDescription = "Days together", modifier = GlanceModifier.size(size))
}

// ── Receivers (one per widget, listed in AndroidManifest.xml) ─────────────────────────────────
// Their names never change: a widget already on the home screen is tied to its receiver.
class DayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DayWidget() }
class DateDayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DateDayWidget() }
class TogetherWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = TogetherWidget() }
