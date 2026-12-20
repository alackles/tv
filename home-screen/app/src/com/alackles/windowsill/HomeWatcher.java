package com.alackles.windowsill;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.os.SystemClock;
import android.util.Log;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

/**
 * Makes Windowsill the home screen without disabling Google's launcher.
 *
 * Google TV's launcher (launcherx) declares its HOME filter at system
 * priority 2, which beats the HOME role and any preference, and disabling it
 * hands Home to setupwraith, which also holds system updates. So instead:
 *  - the Home key is caught here first and opens Windowsill (no flash), and
 *  - whenever launcherx's home screen comes to the front anyway (leaving an
 *    app with Back, closing Settings), Windowsill is opened over it.
 * Turned on with: settings put secure enabled_accessibility_services
 * com.alackles.windowsill/com.alackles.windowsill.HomeWatcher (see ADB-LOG.md).
 */
public class HomeWatcher extends AccessibilityService {
    static final String LAUNCHERX = "com.google.android.apps.tv.launcherx";

    // If Windowsill keeps failing to stay up, stop bouncing for a minute.
    private final long[] recent = new long[3];
    private int next = 0;
    private long backoffUntil = 0;

    // At boot the TV comes up on launcherx's home, and nothing "changes" for the
    // watcher to see. So open Windowsill when the service starts, but only near
    // boot: it also restarts when the app is updated, maybe mid-show.
    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        new AdbKeeper(this).start();
        if (SystemClock.elapsedRealtime() < 5 * 60000) {
            Log.i(Page.TAG, "started near boot: opening Windowsill");
            openHome();
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        if (!LAUNCHERX.contentEquals(String.valueOf(e.getPackageName()))) return;
        CharSequence cls = e.getClassName();
        if (cls == null || !cls.toString().endsWith("HomeActivity")) return;   // only its home screen, not its panels
        Log.i(Page.TAG, "launcherx home came to the front: opening Windowsill");
        openHome();
    }

    @Override
    protected boolean onKeyEvent(KeyEvent k) {
        if (k.getKeyCode() != KeyEvent.KEYCODE_HOME) return false;
        if (k.getAction() == KeyEvent.ACTION_UP) {
            Log.i(Page.TAG, "Home key: opening Windowsill");
            openHome();
        }
        return true;   // swallow both down and up, so launcherx never sees it
    }

    private void openHome() {
        long now = SystemClock.elapsedRealtime();
        if (now < backoffUntil) return;
        if (recent[next] != 0 && now - recent[next] < 5000) {
            Log.w(Page.TAG, "opened Windowsill 3 times in 5 s; backing off for a minute");
            backoffUntil = now + 60000;
            return;
        }
        recent[next] = now;
        next = (next + 1) % recent.length;
        Intent i = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION)
            .putExtra("home", true);
        startActivity(i);
    }

    @Override
    public void onInterrupt() {}
}
