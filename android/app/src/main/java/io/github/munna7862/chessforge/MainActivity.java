package io.github.munna7862.chessforge;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ChessForgePhonePlugin.class);
        TestPlugins.register(this);
        super.onCreate(savedInstanceState);
        // Dark bars whatever the phone's theme: the page is dark, and in light
        // mode Android 8 and 9 would put white icons on a white bar.
        SystemBarStyle dark = SystemBarStyle.dark(Color.TRANSPARENT);
        EdgeToEdge.enable(this, dark, dark);
    }
}
