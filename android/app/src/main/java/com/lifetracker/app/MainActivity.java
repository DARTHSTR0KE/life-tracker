package com.lifetracker.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.lifetracker.app.icons.AppIconSwitcher;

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
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        AppIconSwitcher.INSTANCE.setForeground(true);
    }

    @Override
    public void onPause() {
        AppIconSwitcher.INSTANCE.setForeground(false);
        super.onPause();
    }

    @Override
    public void onStop() {
        super.onStop();
        // The icon only changes once the app has been closed for a little while.
        AppIconSwitcher.INSTANCE.checkSoon(getApplicationContext());
    }
}
