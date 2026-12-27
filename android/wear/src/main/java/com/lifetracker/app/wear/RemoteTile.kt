package com.lifetracker.app.wear

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.concurrent.futures.CallbackToFutureAdapter
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.ListenableFuture
import com.lifetracker.app.watch.WatchModel
import java.io.ByteArrayOutputStream
import java.time.Instant
import java.time.ZoneId

/**
 * The tile "Life Tracker": the guess of now and "All", drawn as in the remote. It knows the rest of the day
 * too, so it changes without waking the app.
 */
class RemoteTile : TileService() {
    /** One moment: its picture's name, and what its two buttons do. */
    private data class Card(val name: String, val from: Long, val go: String?, val sheet: Sheet, val night: Boolean)

    private fun cards(): Pair<String, List<Card>> {
        val now = System.currentTimeMillis()
        fun night(t: Long) = Store.part(this)?.let { WatchModel.nightAt(it, t, PlansSource.minuteOf(t), Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()).dayOfYear) } ?: true
        val list = Remote.with(this) { f ->
            f.runs()?.let { listOf(Card("run", 0, null, it, night(now))) }
                ?: f.p?.let { p -> (listOf(now) + p.guess.map { it.from }.filter { it > now }).take(CARDS).map { t -> f.guess(t).let { k -> Card(k, t, k, f.card(k), night(t)) } } }
        } ?: listOf(Card("wait", 0, null, Sheet(null, lines = listOf(Big("Life Tracker", 46f), Sub(getString(R.string.no_plans)))), true))
        return (Store.part(this)?.theme ?: "vice") to list.map { it.copy(name = "${it.name}${if (it.night) "n" else "d"}") }
    }
    /** Another picture has another name: only then the watch asks for it again. */
    private fun version(theme: String, list: List<Card>) = "$theme-${list.map { it.name + it.sheet.said }.distinct().hashCode()}"

    override fun onTileRequest(request: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> = answer {
        val (theme, list) = cards()
        val line = TimelineBuilders.Timeline.Builder()
        list.forEachIndexed { i, card ->
            val entry = TimelineBuilders.TimelineEntry.Builder().setLayout(LayoutElementBuilders.Layout.Builder().setRoot(page(card)).build())
            if (list.size > 1) entry.setValidity(TimelineBuilders.TimeInterval.Builder().setStartMillis(if (i == 0) 0 else card.from).setEndMillis(list.getOrNull(i + 1)?.from ?: Long.MAX_VALUE).build())
            line.addTimelineEntry(entry.build())
        }
        TileBuilders.Tile.Builder().setResourcesVersion(version(theme, list)).setTileTimeline(line.build()).setFreshnessIntervalMillis(6 * 3_600_000L).build()
    }

    override fun onTileResourcesRequest(request: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> = answer {
        val (theme, list) = cards()
        val out = ResourceBuilders.Resources.Builder().setVersion(request.version)
        val draw = SheetDrawing(this, Skin(this, theme))
        for (card in list.distinctBy { it.name }) if (request.resourceIds.isEmpty() || card.name in request.resourceIds) {
            val b = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
            draw.draw(Canvas(b), card.sheet, card.night)
            val bytes = ByteArrayOutputStream().also { b.compress(Bitmap.CompressFormat.JPEG, 88, it) }.toByteArray()
            out.addIdToImageMapping(card.name, ResourceBuilders.ImageResource.Builder().setInlineResource(ResourceBuilders.InlineImageResource.Builder().setData(bytes).setWidthPx(SIZE).setHeightPx(SIZE).setFormat(ResourceBuilders.IMAGE_FORMAT_UNDEFINED).build()).build())
        }
        out.build()
    }

    /** The picture, and over its two round buttons two places to tap; the rest opens the remote too. */
    private fun page(card: Card): LayoutElementBuilders.LayoutElement {
        fun open(id: String, go: String?, label: String) = ModifiersBuilders.Modifiers.Builder()
            .setClickable(ModifiersBuilders.Clickable.Builder().setId(id).setOnClick(ActionBuilders.LaunchAction.Builder().setAndroidActivity(
                ActionBuilders.AndroidActivity.Builder().setPackageName(packageName).setClassName(RemoteActivity::class.java.name).apply { go?.let { addKeyToExtraMapping(RemoteActivity.GO, ActionBuilders.stringExtra(it)) } }.build(),
            ).build()).build())
            .setSemantics(ModifiersBuilders.Semantics.Builder().setContentDescription(label).build()).build()
        fun spot(id: String, go: String?, label: String) = LayoutElementBuilders.Box.Builder().setWidth(dp(54f)).setHeight(dp(60f)).setModifiers(open(id, go, label)).build()
        val buttons = card.sheet.buttons
        val all = LayoutElementBuilders.Box.Builder().setWidth(expand()).setHeight(expand())
            .setModifiers(open("page", null, card.sheet.said))
            .addContent(LayoutElementBuilders.Image.Builder().setResourceId(card.name).setWidth(expand()).setHeight(expand()).build())
        if (buttons.size == 2) all.setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_BOTTOM).addContent(
            LayoutElementBuilders.Column.Builder().addContent(
                LayoutElementBuilders.Row.Builder().addContent(spot("go", card.go, buttons[0].label)).addContent(spot("all", RemoteActivity.ALL, buttons[1].label)).build(),
            ).addContent(LayoutElementBuilders.Spacer.Builder().setHeight(dp(8f)).build()).build(),
        )
        return all.build()
    }

    private fun <T> answer(f: () -> T): ListenableFuture<T> = CallbackToFutureAdapter.getFuture { to ->
        Thread { try { to.set(f()) } catch (e: Exception) { to.setException(e) } }.start()
        "tile"
    }

    private companion object {
        const val SIZE = 450
        /** So many guesses ahead: enough until tomorrow. */
        const val CARDS = 8
    }
}
