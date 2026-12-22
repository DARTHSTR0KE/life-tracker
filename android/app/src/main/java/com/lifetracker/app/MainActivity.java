package com.lifetracker.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Our own plugins (background steps, home-screen widgets); npm plugins are registered by Capacitor.
        registerPlugin(StepsBackgroundPlugin.class);
        registerPlugin(com.lifetracker.app.widgets.WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
