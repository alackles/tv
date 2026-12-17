package com.alackles.windowsill;

import android.content.Context;
import android.graphics.Color;
import android.net.Uri;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.util.Collections;

/**
 * The WebView both the launcher and the screensaver show: web/ from the app's
 * external files dir (pushed there by deploy.sh), served under a made-up https
 * origin (the host androidx's WebViewAssetLoader uses, which never resolves)
 * rather than file://, because WebView blocks ES modules and fetch() on file://.
 */
final class Page {
    static final String TAG = "windowsill";
    static final String ORIGIN = "https://appassets.androidplatform.net/";

    private Page() {}

    static File root(Context ctx) {
        return new File(ctx.getExternalFilesDir(null), "web");
    }

    /** deploy.sh writes web/STAMP on each push. */
    static String stamp(Context ctx) {
        try {
            return new String(Files.readAllBytes(new File(root(ctx), "STAMP").toPath())).trim();
        } catch (IOException e) {
            return "";
        }
    }

    static WebView make(Context ctx) {
        WebView.setWebContentsDebuggingEnabled(true);   // chrome://inspect over adb, for debugging from church
        final File root = root(ctx);
        WebView web = new WebView(ctx);
        web.setBackgroundColor(Color.rgb(0x14, 0x10, 0x18));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return serve(root, req.getUrl());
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
        return web;
    }

    // ---- JS timers ----
    // WebView.pauseTimers() pauses JavaScript in every WebView in the app at once.
    // So timers run while either the launcher or the screensaver is on screen,
    // and stop only when neither is (another app is in front).
    private static boolean homeShown, dreamShown;

    static synchronized void shown(WebView web, boolean home, boolean dream) {
        homeShown = home;
        dreamShown = dream;
        if (homeShown || dreamShown) web.resumeTimers();
        else web.pauseTimers();
    }
    static synchronized void homeShown(WebView web, boolean on) { shown(web, on, dreamShown); }
    static synchronized void dreamShown(WebView web, boolean on) { shown(web, homeShown, on); }

    // ---- serving web/ ----
    /** Answer requests for our made-up origin from root; let everything else go to the network. */
    private static WebResourceResponse serve(File root, Uri url) {
        if (!url.toString().startsWith(ORIGIN)) return null;
        String path = url.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            File f = new File(root, path).getCanonicalFile();
            if (!f.getPath().startsWith(root.getCanonicalPath() + File.separator) || !f.isFile()) {
                return notFound(path);
            }
            WebResourceResponse r = new WebResourceResponse(mime(f.getName()), "utf-8", new FileInputStream(f));
            r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
            return r;
        } catch (IOException e) {
            return notFound(path);
        }
    }

    private static WebResourceResponse notFound(String path) {
        Log.w(TAG, "not found: " + path);
        String body = path.endsWith("index.html")
            ? "<body style='background:#141018;color:#f7efdf;font:24px sans-serif;padding:2em'>"
              + "The home screen's files aren't on the TV yet. Run deploy.sh on church.</body>"
            : "";
        WebResourceResponse r = new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(body.getBytes()));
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
}
