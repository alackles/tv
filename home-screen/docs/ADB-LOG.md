# ADB log — Upstairs TV

Every command that **changes** the TV, newest last, each with how to undo it. Read-only commands (dumpsys, pm list, getprop) aren't logged.

| Date | Command | Why | Undo |
| --- | --- | --- | --- |
| 2026-12-17 | `pm clear com.google.android.tts` | Free ~315 MB of downloaded text-to-speech voices (Acacia: nobody uses TTS, Assistant, or TalkBack) | None needed; voices download again if something asks for them. If they come back on their own, consider `pm disable-user --user 0 com.google.android.tts` |
| 2026-12-17 | `uninstall com.sling` | Unused app (Acacia's list) | Reinstall from Play Store and sign in again |
| 2026-12-17 | `uninstall com.google.android.youtube.tvunplugged` (YouTube TV) | Unused | Same |
| 2026-12-17 | `uninstall com.netflix.ninja` | Unused | Same |
| 2026-12-17 | `uninstall com.fox.foxone` | Unused | Same |
| 2026-12-17 | `uninstall tv.twitch.android.app` | Unused | Same |
| 2026-12-17 | `uninstall com.instagram.airwave` | Unused | Same |
| 2026-12-17 | `uninstall com.cbs.ott` (Paramount+) | Unused | Same |
| 2026-12-17 | `uninstall com.espn.score_center` | Unused (MLB postseason only) | Same |
| 2026-12-17 | `uninstall com.apple.atve.androidtv.appletv` | Unused | Same |
| 2026-12-17 | `uninstall com.foxsports.android` | Unused (MLB postseason only) | Same |
| 2026-12-17 | `uninstall com.fubo.firetv.screen` | Unused (MLB postseason only) | Same |
| 2026-12-17 | `uninstall com.crackle.androidtv` | Unused | Same |
| 2026-12-17 | `uninstall com.tubitv` | Unused; it was archived (icon only) | Reinstall from Play Store |
| 2026-12-17 | `install -r app/build/windowsill.apk` (via `deploy.sh`) | Step 4: Windowsill installed alongside launcherx, **not** Home (its HOME alias ships disabled; HOME candidates unchanged afterwards). A "Windowsill" tile appears in Google's app list | `adb uninstall com.alackles.windowsill` (also removes its pushed page) |
| 2026-12-17 | `push web/ → /sdcard/Android/data/com.alackles.windowsill/files/web` | The page the app shows | Removed with the app |
| 2026-12-17 | `am start -n com.alackles.windowsill/.MainActivity`, test keys, `keyevent HOME` | Measuring; opened Plex once through the bridge | None needed; the TV was left on Google's home screen |
| 2026-12-17 | `install -r` Windowsill v2 (adds the `Dream` screensaver service), then v3 (Home alias now enabled in the manifest, so Windowsill is a HOME *candidate*; the role decides) | Step 5 | `adb uninstall com.alackles.windowsill` |
| 2026-12-17 | `pm enable com.alackles.windowsill/.Home` | Failed, no change: Android 14 won't let shell enable a manifest-disabled component of a non-debuggable app (hence v3) | — |
| 2026-12-17 | `settings put secure screensaver_components com.alackles.windowsill/.Dream` | **Kept.** The screensaver is now Windowsill's idle window (Acacia's OK). Tested: starts on timeout, a key wakes it | `settings put secure screensaver_components com.google.android.apps.tv.dreamx/.service.Backdrop` |
| 2026-12-17 | `settings put system screen_off_timeout 20000`, then back to `600000` | To trigger the screensaver for a test (`cmd dreams` needs root; no Somnambulator on this firmware) | Already restored to 600000 |
| 2026-12-17 | `cmd role add-role-holder android.app.role.HOME com.alackles.windowsill` and `cmd package set-home-activity com.alackles.windowsill/.Home` | Make Windowsill Home. **No effect on the Home button**: launcherx's HOME filter has priority 2 (system app), and the resolver takes a higher-priority match without consulting preferences or the role | **Reverted** the same day: role and preferred home are launcherx again |
| 2026-12-17 | Experiment: HOME role + `set-home-activity` → Windowsill, then `pm disable-user --user 0 com.google.android.apps.tv.launcherx`, press Home | Test whether Windowsill becomes Home with launcherx out of the way. **Result: `com.google.android.tungsten.setupwraith/.RecoveryActivity` (HOME priority 1) took Home instead**, showing a grey skeleton of Google's home | **Undone within a minute:** `pm enable com.google.android.apps.tv.launcherx`, role and preferred home back to launcherx. Verified Google's home shows again |
| 2026-12-17 | `pm disable-user --user 0 com.google.android.tungsten.setupwraith/.RecoveryActivity` | Option A: disable only the recovery screen | Refused ("Shell cannot change component state"); no change |
| 2026-12-17 | `install -r` Windowsill v4 (adds `HomeWatcher` accessibility service), v5 (watcher opens Windowsill when it starts within 5 min of boot) | Home via accessibility (Acacia's OK) | `adb uninstall com.alackles.windowsill` |
| 2026-12-17 | `settings put secure enabled_accessibility_services com.alackles.windowsill/com.alackles.windowsill.HomeWatcher` and `settings put secure accessibility_enabled 1` (both were unset/0 before) | **Windowsill is Home in practice.** The Home key (from the phone remotes) is caught and opens Windowsill; launcherx's home coming to the front (leaving an app) opens Windowsill over it. launcherx stays enabled and keeps the HOME role | `settings delete secure enabled_accessibility_services` and `settings put secure accessibility_enabled 0`; then Home is Google's again. Or turn off "Windowsill home button" in Settings → Accessibility |
| 2026-12-17 | `settings put system screen_off_timeout 20000`, then `600000` | Screensaver wake test, again | Restored |
| 2026-12-17 | `deploy.sh --web-only` (twice), then `location.reload()` and `tvBack()` over DevTools | The New York Timeless ticker tape on the screensaver (Acacia's go-ahead, demo date 12-26). Second push moved the tape onto the scene's own frames: idle CPU 47% → 64% with its own timer, → ~52% sharing the scene's | Push the previous `web/` (git) with `deploy.sh --web-only`, or set `nytl.date` to a date with no headlines to leave the wall bare |
| 2026-12-17 | `deploy.sh --web-only` | Real New York Timeless data: `config.json` loses the demo `nytl.date` (the tape follows today), and `ui.js` rereads `nytl.json` once a minute, restarting the tape only when today's headlines change (Acacia's go-ahead) | Push the previous `web/` (git) with `deploy.sh --web-only` |
| 2026-12-17 | `deploy.sh --web-only` | A lake and a lighthouse in the scene (Katie's request, Acacia's go-ahead): `scene.js` only. The TV was asleep; the page loads on next wake | Push the previous `web/` (git) with `deploy.sh --web-only` |
| 2026-12-18 | `deploy.sh --web-only` | New posters for HOWL and TOTORO on Daughter's screen (Katie's images, cropped to the artwork; Acacia's request). The TV was awake; the page reloads next time Windowsill comes to the front | Push the previous `web/` (git) with `deploy.sh --web-only` |
| 2026-12-17 | **Routine, not logged each time:** `nytl` (`~/apps/nytl/scripts/run.py`, on `nytl.timer`) pushes `files/web/nytl.json` at about 5 AM and 1 PM (push to `nytl.json.new`, then `mv`) | Today's tape: history headlines plus that edition's news (Acacia's go-ahead) | `systemctl --user disable --now nytl.timer` stops the pushes; the last file stays |
| 2026-12-17 | `deploy.sh --web-only`, then `location.reload()` and `tvHome()` over DevTools | The "in town" panel shows town's daily pick from `town.json` (Acacia's go-ahead). The push also carried the first `town.json` | Push the previous `web/` (git) with `deploy.sh --web-only`; the panel then shows its placeholder |
| 2026-12-18 | `deploy.sh --web-only` | New posters for HOWL and TOTORO on Daughter's screen (Katie's images, cropped to the artwork; Acacia's request). The TV was awake; the page reloads next time Windowsill comes to the front | Push the previous `web/` (git) with `deploy.sh --web-only` |
| 2026-12-17 | **Routine, not logged each time:** `town` (`~/apps/town`, `uv run town run` on `town.timer`) pushes `files/web/town.json` at about 2 AM (push to `town.json.new`, then `mv`) | The day's "in town" event (Acacia's go-ahead) | `systemctl --user disable --now town.timer` stops town entirely; to stop just the push, drop the push step in `src/town/cli.py`. The last file stays |
| 2026-12-17 | `deploy.sh --web-only`, then `location.reload()` over DevTools | Acacia's tweaks: the two top panes start at row 40 (halfway down the moon) instead of 50, the label reads "coming up in town...", the empty message "not much." | Push the previous `web/` (git) with `deploy.sh --web-only` |
