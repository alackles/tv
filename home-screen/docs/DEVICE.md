# The device — Upstairs TV

*Read-only survey over ADB, 2026-12-17. Facts, not plans. Re-check anything that might change with a Google update.*

## Connecting

- ADB over **Wireless debugging** (Android 11+ style). The classic "USB debugging opens port 5555" route doesn't work on this firmware: 5555 refuses connections.
- Church is paired (2026-12-17, `adb pair` with a code from the TV's Wireless debugging screen). Pairing keys live in `~/.android/` on church. Pairing is one-time; connecting isn't.
- The connect port is random and can change (it was 45555). The TV advertises it over mDNS as `_adb-tls-connect._tcp`. `adb mdns services` lists it, and the adb server auto-connects to paired devices it sees there. Manual: `adb connect 192.168.x.x:<port>`.
- Unknown yet: whether Wireless debugging survives a reboot on this model. Check after the next reboot.
- **Android turns Wireless debugging off whenever Wi-Fi drops**, even briefly (logcat: `AdbDebuggingManager: Network disconnected. Disabling adbwifi.`; seen 2026-12-20 at 03:08, with no reboot). Since 2026-12-20 Windowsill's `AdbKeeper` turns it back on within ~2 s once Wi-Fi is up (it holds `WRITE_SECURE_SETTINGS`, granted over adb). Each time, the port changes; the adb server picks the new one up over mDNS. Stale mDNS entries for old ports can linger in `adb mdns services`.
- Two serials show up for the same TV (the IP one and the mDNS one). Pass `-s` or set `ANDROID_SERIAL` to pick one.

## Hardware and OS

- `google/boreal/boreal:14/UTTA.260813.002`, Android 14 (SDK 34), **32-bit ARM (armeabi-v7a)**.
- **RAM: 1.4 GB total, ~385 MB available** with HBO Max open.
- **Storage: /data was 91% full (404 MB free) at the survey.** After clearing TTS voices and removing 12 apps the same day: 64%, ~1.5 GB free.
- 1920×1080 at density 320 (so 960×540 dp).
- WebView: `com.google.android.webview` 157 (current).

## Home screen

- "Home" is a **role** on Android 14: `cmd role get-role-holders android.app.role.HOME` → `com.google.android.apps.tv.launcherx`. Reassigning the role (`cmd role add-role-holder android.app.role.HOME <pkg>`) may make a launcher default without disabling anything. Untested: whether launcherx takes the role back.
- HOME candidates: launcherx (priority 2), `com.google.android.tungsten.setupwraith/.RecoveryActivity` (1), `com.android.tv.settings/.system.FallbackHome` (-1000).
- launcherx is a system app updated from the Play Store (last update 2026-12-13). It uses ~117 MB PSS plus ~31 MB in `:coreservices`, the second-largest memory user on the TV.
- `com.google.android.tvlauncher` is a stub (`/product/app/TVLauncherStub`), already disabled.
- Already disabled before we arrived: `com.google.android.tvrecommendations`, `com.google.android.apps.education.cast2class`.

## Screensaver and other packages worth knowing

- Screensaver: `com.google.android.apps.tv.dreamx/.service.Backdrop` (Ambient mode), after 10 min (`screen_off_timeout` 600000).
- Casting receiver: `com.google.android.apps.mediashell`. Keep it (casting is used).
- Assistant and search: `com.google.android.katniss` (~57 MB across two processes). Not used by the household.
- The physical-remote service: `com.google.android.tv.remote.service`. This is what the phone remote connects to.
- Private DNS: unset.

## Finding what's on screen

`dumpsys activity activities | grep topResumedActivity` gives the real foreground app (e.g. `com.android.tv.settings/.MainSettings`). `dumpsys media_session` shows playback state per app.

## Installed apps at the survey (27 user-installed; 12 since removed, see ADB-LOG.md)

Amazon Prime Video, Apple TV, MLB, Paramount+, Dropout, Crackle, Crunchyroll, discovery+, Disney+, ESPN, Fox One, Fox Sports, Fubo, YouTube, YouTube TV, Hulu, Instagram, Kanopy, Netflix, Peacock, Plex, Sling, Spotify, Tubi, HBO Max (`com.wbd.stream`, confirmed), PBS Kids, Twitch. Plus system: Settings, Play Store, Play Games, Google TV (`com.google.android.videos`).
