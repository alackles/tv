# Handoff — tv/home-screen

*For the next Claude session. Last updated 2026-12-19.*

Start with `DECISIONS.md` (Acacia's choices, the design), then `DEVICE.md` (what's on the TV, how ADB connects), then `ADB-LOG.md` (every change made to the TV, with undo).

## State

- ADB is paired over Wireless debugging and may stay on. 13 unused apps and the TTS voices were removed; /data went from 404 MB to ~1.5 GB free.
- **The visual design is settled** (2026-12-17, see the end of DECISIONS.md). The design is the mockup at `https://hub.example.ts.net/mockups/tv-home/`, whose files are in `~/apps/www/mockups/tv-home/` (tracked in the hub repo, not this one). Treat that mockup as the visual spec; it's also the starting code.
  - `scene.js` draws the windowsill at 480×270 in code: sky from the sun's position, clouds, snow/rain/fog, frost below ~32°F, houses, street lamp, sill objects, Christmas lights and tree, wall colors (`WALLS`), curtain fabrics (`CURTAINS`). Static layers rebuild on state change; animation runs at 12 fps.
  - `frost.js` draws the white glass panels per view and dissolves between them (the screensaver is the panels clearing).
  - `ui.js` has the panel content, the hung-frame dock, the More note, Daughter's screen, focus and arrow-key navigation, and live Open-Meteo weather for Valentine.
  - URL params: `?view=home|more|daughter|idle&hour=17.25&weather=snow|clear|cloudy|rain|fog&temp=18&holiday=christmas|none&wall=clay&curtain=gingham&dock=frames&shot=1` (`shot=1` turns off CSS transitions, which headless Chromium doesn't run).
  - Screenshots: serve `~/apps/www` with `python3 -m http.server --bind 127.0.0.1`, then `chromium --headless=new --window-size=1920,1124 --virtual-time-budget=4000 --screenshot=...`. The hub URL itself times out from church.
  - Font: Jersey 15 (OFL), chosen from a specimen comparison (Pixelify's 5 read as S and its C as O). The clock uses its own 5×7 bitmap digits.

## Next: build it for the TV

**Acacia gave the go-ahead for steps 1–4 on 2026-12-17.** Start there in a fresh session. Stop before step 5 (making it Home) and check with her: that's the first change the household would see.

1. ~~Toolchain~~ **Done 2026-12-17.** JDK 17 from pacman; SDK at `~/.local/opt/android-sdk` (platform 34, build-tools 35.0.1). No Gradle (Acacia's call): plain Java + `build.sh`.
2. ~~Copy the page~~ **Done 2026-12-17.** `web/` = the mockup minus its controls. `web/config.json` holds the room look, the dock apps, More, Daughter's rotation (each with its Android package; add `"uri"` for a deep link later), the idle timeout and holiday date ranges. Clock and weather are always live; `?hour=/weather=/temp=` freeze them for previews. `ui.js` calls `window.TV.launch(pkg)`, `TV.openUri(uri, pkg)`, `TV.settings()` (returning true/false), and the app should call `window.tvBack()`, `tvHome()`, `tvResume()`. Without `window.TV` it just toasts. Preview: `python3 -m http.server --bind 127.0.0.1` in `web/`, then `chromium --headless=new --window-size=960,540 --force-device-scale-factor=2 ...` (that's the TV exactly).
   - ES modules and `fetch()` don't work from `file://` in a WebView, so the app must serve `web/` under an https origin itself via `shouldInterceptRequest` (what androidx WebViewAssetLoader does).
3. ~~Launcher app~~ **Done 2026-12-17** (built, not yet installed). `app/`: `AndroidManifest.xml`, `src/.../MainActivity.java` (~200 lines), `res/drawable-xhdpi/{icon,banner}.png` (cropped from a native 480×270 render of the idle scene), `build.sh` (aapt2 → javac → d8 → zipalign → apksigner; 2 s, 32 KB APK). Package `com.alackles.windowsill`, label Windowsill.
   - The page is served from `getExternalFilesDir()/web` under `https://appassets.androidplatform.net/`; other URLs go to the network. Bridge = `window.TV`. Back → `tvBack()`, Home while in front → `tvHome()`, resume → `tvResume()`, or a full reload if `web/STAMP` changed. `pauseTimers()` while another app is in front. JS console → logcat tag `windowsill`; WebView debugging is on (chrome://inspect via `adb forward`).
   - The HOME intent filter sits on a **disabled** `activity-alias` `.Home`, so installing can't change the Home button. Step 5 = `pm enable com.alackles.windowsill/.Home` + the role command.
   - Signing key: `app/.signing/` (gitignored). Losing it only means uninstall + reinstall to update.
   - `./deploy.sh` builds, installs, and pushes `web/` (to a fresh folder, then swapped in); `--web-only` just pushes. It starts nothing. Not run yet.
4. ~~Install and measure~~ **Done 2026-12-17.** Installed, not Home (ADB-LOG.md). Works on the TV: the page loads, live weather, D-pad/Enter/Back from `adb input` (same events as the phone remote), the bridge opened Plex, Home went back to launcherx.
   - **Start:** cold 1.0 s, hot 0.39 s.
   - **Memory (PSS):** Windowsill 130 MB + WebView renderer 88 MB ≈ 218 MB, vs. launcherx 128 + coreservices 20 ≈ 148 MB. In the background it shrinks and is killable; a kill just means a 1 s cold start on Home.
   - **CPU in front:** ~43% app + ~35% renderer + ~12% surfaceflinger, steady (of 400% on 4 cores). launcherx in front: 38–65% (its trailers). **In the background: 0%** (`pauseTimers` works).
   - **CPU pass, done 2026-12-17 (Acacia's OK): 84 → ~65 on the home view, ~57 with nothing focused** (sum of app + renderer + surfaceflinger, % of one core). Found by switching parts off live over DevTools: the big costs were things that pump frames at 60 Hz, not drawing. (1) Infinite CSS `steps()` animations on the focused tile (~26): replaced by a `.beat` class ui.js toggles every 600 ms. (2) `requestAnimationFrame` for a 12 fps loop: replaced by a 12 fps `setTimeout`. (3) Scene drawing now goes into one ImageData (`putImageData` once a frame) instead of ~600 `fillRect`s: a small win. A software canvas (`willReadFrequently`) measured worse (79). What's left is mostly showing 12 new frames/s (GPU upload + composite + surfaceflinger); the next lever would be a lower frame rate, which changes the look.
   - Live profiling recipe: `adb forward tcp:9333 localabstract:webview_devtools_remote_$(adb shell pidof com.alackles.windowsill)`, then DevTools protocol at `http://127.0.0.1:9333/json` (`Runtime.evaluate` with `uv run --with websockets`), measuring with `adb shell top -b -d 5`.
   - **Clear the glass on demand** (Acacia, 2026-12-17): a gingham dish towel at the end of the dock (`drawTowel` in ui.js, tinted with `roomColor`) and Back on the home view both go to idle. Tested on the TV. `?focus=N` previews a focused dock item.
   - deploy.sh gotchas (fixed): the app's `Android/data` folder must be created by the app (first run), and `adb push` can't create subfolders there (its mkdir chowns; FUSE refuses), so deploy makes them with the shell's `mkdir` first.
5. **Half done 2026-12-17.**
   - **Screensaver: live.** `Dream` (app/src/.../Dream.java) shows `index.html?view=idle`; ~50% of one core (app 25 + renderer 14 + surfaceflinger 11). JS timers: `Page.shown` keeps them running while either the launcher or the dream is on screen (`pauseTimers` is app-wide). To trigger it for testing: `settings put system screen_off_timeout 20000`, wait, put back `600000`.
   - **Home: done via an accessibility service** (`HomeWatcher.java`; Acacia chose this over disabling setupwraith). Background: launcherx's HOME filter is system priority 2 and beats the role; disabling launcherx hands Home to `setupwraith/.RecoveryActivity` (priority 1); shell can't disable that one component; disabling all of setupwraith would take `SystemUpdateService` with it. The watcher:
     - filters key events: the **Home key from the phone remotes is caught, no flash** (Windowsill up ~70 ms later). `adb shell input keyevent HOME` bypasses accessibility filters, so it goes to launcherx: test Home through the remote server instead (`{"t":"press","action":"home"}` on `ws://127.0.0.1:8740/ws`).
     - watches `TYPE_WINDOW_STATE_CHANGED` from launcherx only; when `…HomeActivity` comes up (leaving an app) it opens Windowsill: **0.17–0.39 s flash** of Google's home, warm.
     - backs off for a minute after 3 opens in 5 s; opens Windowsill on start only within 5 min of boot.
     - launcherx stays enabled, keeps the HOME role, and stays resident (~148 MB).
   - **Tested 2026-12-17** through the real phone-remote path: Home from Settings and from Windowsill, D-pad/OK to the gear → Settings → Home, screensaver start → remote key wakes into Windowsill with timers running.
   - **Not yet tested:** casting from a phone (needs Acacia or Katie), a reboot (does Wireless debugging survive? does the near-boot open work?), and living with it for a while.
6. **New York Timeless tape: live 2026-12-17** on the screensaver/idle view, **real data since that evening**. `web/tape.js` draws the tape and the ticker machine; `web/nytl.json` holds headlines by `MM-DD`, written and pushed by `~/apps/nytl` at about 5 AM and 1 PM (`nytl.timer`; gitignored here, nytl owns it). The tape follows today and swaps at midnight; the page rereads the file once a minute and restarts the tape when today's headlines change. `config.json`'s `nytl.date` would pin a demo date; `?date=11-17` previews another. A date with no headlines leaves the wall bare. Idle CPU ~52% of a core (was ~47%).
7. **Lake and lighthouse: live 2026-12-17** (Katie's request). In `scene.js`: `LAKE`, `LIGHTHOUSE`, `headY()`, `lake()`, `headland()`, and the flash in `draw()` (`info.lighthouse`). The lake has its own random seed (`rng(21)`) so the trees didn't move. The lighthouse has to stay below the window's crossbar (the pane starts at row 100), and its top is at row 104. Settled; nothing open.
8. **In town panel: live 2026-12-17.** `ui.js` `loadTown()` reads `web/town.json` (rereads once a minute, from `tickClock`) and fills `#town-title` (up to two lines, then "…") and `#town-line` ("Mon Jan 11 · venue", one line, "…" if long). label "coming up in town..."; `event: null` → "not much."; the top two panes are rows 40–91 (`frost.js` and `index.html` must agree); no file or a bad read → the placeholder stays. Written and pushed by `~/apps/town` after its ~2 AM run (`src/town/tv.py`; gitignored here, town owns it). Text goes in as `textContent` only: it's from the web.
9. **Totoro in the rain: live 2026-12-18** (Katie's request). `TOTORO` sprite and `totoro()` in scene.js, drawn in `drawOutside` when `s.weather === 'rain'`; preview with `?weather=rain`. The same day, Daughter's four Ghibli posters were replaced with Katie's images (DECISIONS.md). Claude may draw Ghibli characters from a reference the household provides (Acacia, 2026-12-18).
10. **Freighter: live 2026-12-18** (Katie's request). `shipDay()` + `scene.ship(fn)` in ui.js; `SHIP`, the `info.shipShows` mask and the per-frame drawing in scene.js. Preview with `?ship=0.31&dir=-1`; `shipToday()` in DevTools prints today's time. On every view (Acacia): a peek behind the clock pane on home.
11. **Today pane: built 2026-12-19** (Acacia's request; she gave free rein for it). `ui.js` `loadCal()`/`drawCal()` reads `web/cal.json` (reread once a minute, redrawn every clock tick) and fills `#cal-list`, a centered two-column grid: the time label (right-aligned, soft; "now" in full ink for anything under way) and the title (one line, "…"). Up to three rows, or two and "+N more"; maybes faded. Empty: "a free day."; everything finished: "all done for today."; a file two days old: "can't reach the calendar.". Entries carry their own `day`, so midnight rolls over without a push. Written by `~/apps/cal` (`backend/app/tv.py`; gitignored here, cal owns it): Acacia's calendar only, for now. **Pending:** cal's release and its `cal-tv.timer` (auto mode blocked the release); until then the file on the TV is the one pushed by hand on 2026-12-19. Preview: copy `web/` somewhere, write a made-up `cal.json` beside it, serve, and screenshot; never put real titles in shared screenshots.
12. Later: Daughter deep links (HBO Max for the Ghibli films, Plex for Blue's Clues and Mister Rogers; Plex artwork for the posters); more holidays; Katie's and Daughter's calendars in the today pane; telemetry.

## Lessons from the mockup work

- Don't use `mix()` (it rounds) for light multipliers: tints like 0.5 became 1 and turned the room magenta. That's why `mixf()` exists.
- HTML things that live in the room (frames, string, hooks) need the room's night tint: use `roomColor()` from scene.js.
- Check legibility at TV scale with a screenshot before trusting a pixel font.

## Open questions

- Holiday list and family birthdays: ask Katie.
