package com.alackles.windowsill;

import android.content.ContentResolver;
import android.content.Context;
import android.database.ContentObserver;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;

/**
 * Keeps Wireless debugging on, so church can keep reaching the TV.
 *
 * Android turns it off by itself whenever Wi-Fi drops, even for a moment
 * ("AdbDebuggingManager: Network disconnected. Disabling adbwifi."; it happened
 * 2026-12-20 at 03:08 and took nytl's, cal's and the whiteboard's pushes with
 * it). So this watches the setting and the Wi-Fi, and when Wi-Fi is up and the
 * setting is off, turns it back on. The port changes; church finds the new one
 * over mDNS.
 *
 * Needs WRITE_SECURE_SETTINGS, granted once over adb (see ADB-LOG.md):
 *   pm grant com.alackles.windowsill android.permission.WRITE_SECURE_SETTINGS
 * The off switch is revoking it (pm revoke ...): then this only logs.
 *
 * Runs inside HomeWatcher, the part of the app that is always running.
 */
final class AdbKeeper {
    private static final String KEY = "adb_wifi_enabled";
    private static final long FIRST_WAIT = 30_000, MAX_WAIT = 30 * 60_000;

    private final ContentResolver cr;
    private final ConnectivityManager cm;
    private final Handler h = new Handler(Looper.getMainLooper());
    private long lastTry = 0, wait = FIRST_WAIT;
    private boolean allowed = true;

    AdbKeeper(Context c) {
        cr = c.getContentResolver();
        cm = c.getSystemService(ConnectivityManager.class);
    }

    void start() {
        cr.registerContentObserver(Settings.Global.getUriFor(KEY), false, new ContentObserver(h) {
            @Override public void onChange(boolean self) { soon(2000); }
        });
        NetworkRequest wifi = new NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build();
        cm.registerNetworkCallback(wifi, new ConnectivityManager.NetworkCallback() {
            // Give the system a moment to finish settling the new network first.
            @Override public void onAvailable(Network n) { soon(5000); }
        }, h);
        soon(0);
    }

    private void soon(long ms) {
        h.removeCallbacks(check);
        h.postDelayed(check, ms);
    }

    private final Runnable check = new Runnable() {
        @Override public void run() { check(); }
    };

    private void check() {
        if (!allowed) return;
        if (Settings.Global.getInt(cr, KEY, 0) == 1) { wait = FIRST_WAIT; return; }
        if (!wifiUp()) return;   // the network callback brings us back

        // If it keeps getting switched off again (a "trust this network?"
        // prompt, say), back off: 30 s, 1 min, 2 min ... up to 30 min.
        long since = SystemClock.elapsedRealtime() - lastTry;
        if (lastTry != 0 && since < wait) { soon(wait - since); return; }
        if (lastTry != 0) wait = Math.min(wait * 2, MAX_WAIT);
        lastTry = SystemClock.elapsedRealtime();

        try {
            Settings.Global.putInt(cr, KEY, 1);
            Log.i(Page.TAG, "Wireless debugging was off: turned it back on");
        } catch (SecurityException e) {
            allowed = false;
            Log.w(Page.TAG, "Wireless debugging is off, and WRITE_SECURE_SETTINGS isn't granted: leaving it");
        }
    }

    private boolean wifiUp() {
        NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
        return nc != null && nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
    }
}
