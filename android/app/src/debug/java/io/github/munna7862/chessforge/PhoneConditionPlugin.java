package io.github.munna7862.chessforge;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Battery, heat and free memory for the test app's long test (P14-S05). It
 * reads what Android tells every app and needs no permission.
 */
@CapacitorPlugin(name = "PhoneCondition")
public class PhoneConditionPlugin extends Plugin {

    @PluginMethod
    public void read(PluginCall call) {
        JSObject result = new JSObject();
        // The last battery broadcast, which Android keeps; nothing is registered.
        Intent battery = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (battery != null) {
            int level = battery.getIntExtra(BatteryManager.EXTRA_LEVEL, 0);
            int scale = Math.max(1, battery.getIntExtra(BatteryManager.EXTRA_SCALE, 100));
            result.put("batteryPercent", Math.round((100f * level) / scale));
            result.put("batteryCelsius", battery.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
            result.put("charging", battery.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0);
        }
        ActivityManager.MemoryInfo memory = new ActivityManager.MemoryInfo();
        ((ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(memory);
        result.put("freeMemoryMb", memory.availMem / (1024 * 1024));
        result.put("lowMemory", memory.lowMemory);
        call.resolve(result);
    }
}
