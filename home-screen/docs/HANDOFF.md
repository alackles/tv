# Handoff — tv/home-screen

*For the next Claude session. Last updated 2026-12-17.*

Start with `DECISIONS.md` (Acacia's choices, the design), then `DEVICE.md` (what's on the TV, how ADB connects), then `ADB-LOG.md` (every change made to the TV, with undo).

## State

- ADB is paired over Wireless debugging and may stay on. 13 unused apps and the TTS voices were removed; /data went from 404 MB to ~1.5 GB free.
- **Mockup 1** is live at `https://hub.example.ts.net/mockups/tv-home/` (files in `~/apps/www/mockups/tv-home/`, tracked in the hub repo, not this one). Acacia hasn't reacted yet.
  - `scene.js` draws the windowsill at 480×270 in code: sky from sun position, clouds, snow/rain/fog, frost below ~32°F, houses, street lamp, sill objects, Christmas lights and tree, radiator. Static layers rebuild on state change; animation is 12 fps.
  - `ui.js` has the panels, dock, More grid, Daughter's screen (posters on a string), focus/arrow-key navigation, and live Open-Meteo weather for Valentine.
  - URL params for screenshots and links: `?view=home|more|daughter|idle&hour=17.25&weather=snow|clear|cloudy|rain|fog&temp=18&holiday=christmas|none&shot=1` (`shot=1` turns off CSS transitions, which headless Chromium doesn't run).
  - Screenshots: serve `~/apps/www` with `python3 -m http.server --bind 127.0.0.1`, then `chromium --headless=new --window-size=1920,1124 --virtual-time-budget=4000 --screenshot=...`. The hub URL itself times out from church.
  - Font: Jersey 15 (OFL), after a specimen comparison: Pixelify's 5 read as S and its C as O. The clock uses its own 5×7 bitmap digits.

## Next

1. Acacia's (and Katie's) reaction to mockup 1. Change the mockup until they like it.
2. Then the code for the TV, which she has said she'll let Claude get into after the mockup:
   - Toolchain on church: JDK, Android command-line tools, Gradle, all in `$HOME`.
   - A thin launcher app: full-screen WebView plus a small JS bridge (launch a package or an intent/deep link, open Settings, list launchable apps). The page is pushed over ADB, so church doesn't serve anything on the LAN.
   - Measure its memory and start time against launcherx (~150 MB) before making it Home. The 1.4 GB of RAM makes this matter.
   - Make it Home via `cmd role add-role-holder android.app.role.HOME <pkg>` (undo: give the role back to `com.google.android.apps.tv.launcherx`). Test the Home button from both phone remotes, casting, Settings, and waking the TV.
3. Daughter's screen: test HBO Max deep links for the Ghibli films (fallback: put them on Plex). Blue's Clues and Mister Rogers are on Plex, and Plex's own artwork could replace the Wikipedia logos used in the mockup.
4. Later: the screensaver (a DreamService showing the idle view, replacing Ambient mode), more holidays, `cal` in the "today" panel once it exists, telemetry (DNS, disabling packages).

## Open questions

- Is Christmas by Dec 25 a target? Claude suggested it; Acacia hasn't said.
- Holiday list and family birthdays: ask Katie.
