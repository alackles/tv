package com.alackles.windowsill;

import android.service.dreams.DreamService;
import android.webkit.WebView;

/**
 * The screensaver: the same page in its idle view (just the window, the glass
 * clear). Not interactive, so any key wakes the TV back to whatever was showing.
 */
public class Dream extends DreamService {
    private WebView web;

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(false);
        setFullscreen(true);
        web = Page.make(this);
        setContentView(web);
        web.loadUrl(Page.ORIGIN + "index.html?view=idle");
    }

    @Override
    public void onDreamingStarted() {
        super.onDreamingStarted();
        Page.dreamShown(web, true);
    }

    @Override
    public void onDreamingStopped() {
        Page.dreamShown(web, false);
        super.onDreamingStopped();
    }

    @Override
    public void onDetachedFromWindow() {
        if (web != null) web.destroy();
        web = null;
        super.onDetachedFromWindow();
    }
}
