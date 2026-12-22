package io.github.munna7862.chessforge;

import com.getcapacitor.BridgeActivity;

/** Plugins that only the test app has. */
final class TestPlugins {

    private TestPlugins() {}

    static void register(BridgeActivity activity) {
        activity.registerPlugin(PhoneConditionPlugin.class);
    }
}
