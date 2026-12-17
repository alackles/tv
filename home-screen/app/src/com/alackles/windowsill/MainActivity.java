package com.alackles.windowsill;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.file.Files;

/**
 * The home screen: one full-screen WebView showing web/.
 *
 * The page lives in the app's external files dir, pushed there by deploy.sh,
 * so changing it needs no reinstall. It's served under a made-up https origin
 * (the host androidx's WebViewAssetLoader uses, which never resolves) rather
 * than file://, because WebView blocks ES modules and fetch() on file://.
 */
public class MainActivity extends Activity {
    static final String TAG = "windowsill";
    static final String ORIGIN = "https://appassets.androidplatform.net/";

    private WebView web;
    private File root;
    private String loadedStamp = "";

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        root = new File(getExternalFilesDir(null), "web");
        WebView.setWebContentsDebuggingEnabled(true);   // chrome://inspect over adb, for debugging from church

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x14, 0x10, 0x18));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "TV");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return serve(req.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith(ORIGIN);   // never navigate away from the page
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i(TAG, "js: " + m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
        setContentView(web);
        web.requestFocus();
        load();
    }

    private void load() {
        loadedStamp = stamp();
        web.loadUrl(ORIGIN + "index.html");
    }

    /** deploy.sh writes web/STAMP on each push; a new one means reload on next resume. */
    private String stamp() {
        try {
            return new String(Files.readAllBytes(new File(root, "STAMP").toPath())).trim();
        } catch (IOException e) {
            return "";
        }
    }

    /** Answer requests for our made-up origin from root; let everything else go to the network. */
    private WebResourceResponse serve(Uri url) {
        String u = url.toString();
        if (!u.startsWith(ORIGIN)) return null;
        String path = url.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            File f = new File(root, path).getCanonicalFile();
            if (!f.getPath().startsWith(root.getCanonicalPath() + File.separator) || !f.isFile()) {
                return notFound(path);
            }
            WebResourceResponse r = new WebResourceResponse(mime(f.getName()), "utf-8", new FileInputStream(f));
            r.setResponseHeaders(java.util.Collections.singletonMap("Cache-Control", "no-cache"));
            return r;
        } catch (IOException e) {
            return notFound(path);
        }
    }

    private WebResourceResponse notFound(String path) {
        Log.w(TAG, "not found: " + path);
        String body = path.endsWith("index.html")
            ? "<body style='background:#141018;color:#f7efdf;font:24px sans-serif;padding:2em'>"
              + "The home screen's files aren't on the TV yet. Run deploy.sh on church.</body>"
            : "";
        WebResourceResponse r = new WebResourceResponse("text/html", "utf-8",
            new java.io.ByteArrayInputStream(body.getBytes()));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String mime(String name) {
        String ext = name.substring(name.lastIndexOf('.') + 1).toLowerCase();
        switch (ext) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "ttf": return "font/ttf";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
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
        web.resumeTimers();
        if (!stamp().equals(loadedStamp)) load();   // new files were pushed while we were away
        else js("window.tvResume && tvResume()");
    }

    // While another app is in front, stop the page's timers and animation entirely.
    @Override
    protected void onPause() {
        web.onPause();
        web.pauseTimers();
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
