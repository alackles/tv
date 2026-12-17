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
