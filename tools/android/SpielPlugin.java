package de.meiss.arenaclash;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Was das Spiel (main.js) vom Handy braucht: das Teilen-Menü, Einladungslinks der Form arenaclash://raum/CODE und Bescheid, wenn man die App verlässt. */
@CapacitorPlugin(name = "Spiel")
public class SpielPlugin extends Plugin {

    private volatile String code = "";

    @Override
    public void load() {
        merken(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (merken(intent)) getBridge().eval("window.acLink&&acLink()", null);
    }

    /** App verlassen: Das Spiel macht sofort Pause und wird still. Der Browser darin merkt es selbst erst, wenn der andere Bildschirm fertig ist. */
    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        getBridge().eval("window.acWeg&&acWeg(1)", null);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        getBridge().eval("window.acWeg&&acWeg(0)", null);
    }

    /** Raum-Code aus dem Link merken. Aus der Liste der letzten Apps geöffnet: Der alte Link gilt dann nicht noch einmal. */
    private boolean merken(Intent intent) {
        if (intent == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        Uri u = intent.getData();
        if (u == null || !"arenaclash".equals(u.getScheme())) return false;
        String c = u.getLastPathSegment();
        if (c == null || !c.matches("[A-Za-z0-9]{5}")) return false;
        code = c.toUpperCase(Locale.ROOT);
        return true;
    }

    /** Raum-Code abholen (danach ist er weg). */
    @PluginMethod
    public void link(PluginCall call) {
        JSObject r = new JSObject();
        r.put("code", code);
        code = "";
        call.resolve(r);
    }

    /** Text über das Teilen-Menü des Handys verschicken. */
    @PluginMethod
    public void teilen(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getActivity().startActivity(Intent.createChooser(i, null));
        call.resolve();
    }
}
