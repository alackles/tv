package com.alackles.windowsill;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

/** The home screen: one full-screen WebView showing web/ (see Page). */
public class MainActivity extends Activity {
    static final String TAG = Page.TAG;

    private WebView web;
    private String loadedStamp = "";

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = Page.make(this);
        web.addJavascriptInterface(new Bridge(), "TV");
        setContentView(web);
        web.requestFocus();
        load();
    }

    private void load() {
        loadedStamp = Page.stamp(this);
        web.loadUrl(Page.ORIGIN + "index.html");
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }

    // The page's Back goes to its own home view; this app is never "exited".
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        js("window.tvBack && tvBack()");
    }

    // Pressing Home while already home: reset to the home view.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        js("window.tvHome && tvHome()");
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        Page.homeShown(web, true);
        if (!Page.stamp(this).equals(loadedStamp)) load();   // new files were pushed while we were away
        else js("window.tvResume && tvResume()");
    }

    // While another app is in front, stop the page's timers and animation entirely
    // (unless the screensaver is showing; see Page.shown).
    @Override
    protected void onPause() {
        web.onPause();
        Page.homeShown(web, false);
        super.onPause();
    }

    /** What the page can ask of Android, as window.TV. Each returns whether it worked. */
    class Bridge {
        @JavascriptInterface
        public boolean launch(String pkg) {
            PackageManager pm = getPackageManager();
            Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
            if (i == null) i = pm.getLaunchIntentForPackage(pkg);
            if (i == null) {
                Log.w(TAG, "no launch intent for " + pkg);
                return false;
            }
            return start(i);
        }

        @JavascriptInterface
        public boolean openUri(String uri, String pkg) {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(uri));
            if (pkg != null && !pkg.isEmpty()) i.setPackage(pkg);
            return start(i);
        }

        @JavascriptInterface
        public boolean settings() {
            return start(new Intent(Settings.ACTION_SETTINGS));
        }

        private boolean start(Intent i) {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                startActivity(i);
                return true;
            } catch (ActivityNotFoundException | SecurityException e) {
                Log.w(TAG, "couldn't start " + i + ": " + e);
                return false;
            }
        }
    }
}
