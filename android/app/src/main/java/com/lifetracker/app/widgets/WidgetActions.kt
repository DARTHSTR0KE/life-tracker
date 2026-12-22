package com.lifetracker.app.widgets

import android.content.Context
import androidx.glance.GlanceId
import androidx.glance.action.ActionParameters
import androidx.glance.appwidget.action.ActionCallback

/** Parameters of a widget button. */
object WidgetKeys {
    val KIND = ActionParameters.Key<String>("kind")
    val ID = ActionParameters.Key<String>("id")
}

/**
 * Done on a widget: the tap is queued for the app (points come from the rules engine when the
 * app opens) and every widget ticks the item straight away.
 */
class DoneCallback : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val kind = parameters[WidgetKeys.KIND] ?: return
        val id = parameters[WidgetKeys.ID] ?: return
        val type = when (kind) {
            "habit" -> "habit_done"
            "task" -> "task_done"
            "timer" -> "timer_stop"
            else -> return
        }
        WidgetStore.recordDone(context, type, kind, id)
        Widgets.updateAll(context)
    }
}

/** Later on the "one at a time" widget: show the next item. Nothing is recorded. */
class LaterCallback : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        WidgetStore.later(context)
        Widgets.updateAll(context)
    }
}
