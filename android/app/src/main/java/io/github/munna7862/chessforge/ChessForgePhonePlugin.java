package io.github.munna7862.chessforge;

import android.util.AtomicFile;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/**
 * What the page needs from the phone and no official plugin does in one step
 * (P14-S04): saving text so that it survives Android ending the app, a file for
 * the share sheet, and a screen that stays on while a clock runs. Capacitor
 * runs these calls one after another, off the main thread.
 */
@CapacitorPlugin(name = "ChessForgePhone")
public class ChessForgePhonePlugin extends Plugin {

    /** A plain file name: no folder, and no name that starts with a dot. */
    private static final Pattern FILE_NAME = Pattern.compile("[A-Za-z0-9_][A-Za-z0-9._-]{0,119}");

    private static final long SHARED_FILES_KEPT_MS = 60 * 60 * 1000;

    @PluginMethod
    public void save(PluginCall call) {
        File target = file(call, getContext().getFilesDir(), "saves");
        String text = call.getString("text");
        if (target == null || text == null) {
            call.reject("A file name and a text are needed.");
            return;
        }
        // The new text replaces the old one only once it is wholly on disk.
        AtomicFile saved = new AtomicFile(target);
        FileOutputStream out = null;
        try {
            out = saved.startWrite();
            out.write(text.getBytes(StandardCharsets.UTF_8));
            saved.finishWrite(out);
            call.resolve();
        } catch (IOException error) {
            if (out != null) saved.failWrite(out);
            call.reject("Not saved.", error);
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        File target = file(call, getContext().getFilesDir(), "saves");
        if (target == null) {
            call.reject("A file name is needed.");
            return;
        }
        JSObject result = new JSObject();
        try {
            result.put("text", new String(new AtomicFile(target).readFully(), StandardCharsets.UTF_8));
            call.resolve(result);
        } catch (FileNotFoundException missing) {
            result.put("text", JSObject.NULL);
            call.resolve(result);
        } catch (IOException error) {
            call.reject("Not read.", error);
        }
    }

    /** Writes the file that is shared next, and returns its address. */
    @PluginMethod
    public void prepareShare(PluginCall call) {
        File target = file(call, getContext().getCacheDir(), "share");
        String text = call.getString("text");
        if (target == null || text == null) {
            call.reject("A file name and a text are needed.");
            return;
        }
        File[] older = target.getParentFile().listFiles();
        if (older != null) {
            // An app that was just given one may still be reading it.
            long limit = System.currentTimeMillis() - SHARED_FILES_KEPT_MS;
            for (File file : older) {
                if (file.lastModified() < limit) file.delete();
            }
        }
        try (FileOutputStream out = new FileOutputStream(target)) {
            out.write(text.getBytes(StandardCharsets.UTF_8));
            JSObject result = new JSObject();
            result.put("uri", "file://" + target.getAbsolutePath());
            call.resolve(result);
        } catch (IOException error) {
            call.reject("Not written.", error);
        }
    }

    @PluginMethod
    public void keepScreenOn(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    private static File file(PluginCall call, File parent, String folder) {
        String name = call.getString("name");
        if (name == null || !FILE_NAME.matcher(name).matches()) return null;
        File directory = new File(parent, folder);
        if (!directory.isDirectory() && !directory.mkdirs()) return null;
        return new File(directory, name);
    }
}
