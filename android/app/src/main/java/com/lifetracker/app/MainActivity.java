package com.lifetracker.app;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.lifetracker.app.icons.AppIconSwitcher;
import com.lifetracker.app.live.Live;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Our own plugins (background steps, home-screen widgets, app icon); npm plugins are registered by Capacitor.
        registerPlugin(StepsBackgroundPlugin.class);
        registerPlugin(com.lifetracker.app.widgets.WidgetBridgePlugin.class);
        registerPlugin(com.lifetracker.app.icons.AppIconPlugin.class);
        registerPlugin(PhoneCalendarPlugin.class);
        registerPlugin(PhonePlugin.class);
        registerPlugin(com.lifetracker.app.watch.WatchPlugin.class);
        registerPlugin(com.lifetracker.app.live.LivePlugin.class);
        super.onCreate(savedInstanceState);
        answered(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        answered(intent);
    }

    /** Opened with a button of a notification: that one is answered. */
    private void answered(Intent intent) {
        String note = intent == null ? null : intent.getStringExtra(Notes.KEY);
        if (note != null) Notes.INSTANCE.gone(getApplicationContext(), note);
    }

    @Override
    public void onResume() {
        super.onResume();
        AppIconSwitcher.INSTANCE.setForeground(true);
        Live.INSTANCE.setOpen(true);
    }

    @Override
    public void onPause() {
        AppIconSwitcher.INSTANCE.setForeground(false);
        Live.INSTANCE.setOpen(false);
        super.onPause();
    }

    @Override
    public void onStop() {
        super.onStop();
        // The icon only changes once the app has been closed for a little while.
        AppIconSwitcher.INSTANCE.checkSoon(getApplicationContext());
    }
}
