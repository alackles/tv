# Seed: a better home screen for the Chromecast

*Written by Claude on 2026-12-17, at the end of the session that built `tv/remote`, so a new session can start this project with a clean context. These are notes and ideas, not a spec or a plan. Nothing here has been decided unless it's marked as Acacia's. Facts about Google TV come from Claude's training (cutoff mid-2026) and haven't been checked on this device; verify before relying on them.*

## What Acacia asked for

She wants the ads and telemetry gone from the Chromecast's home screen. She called it "a different, larger project" than the remote. Before this, she's trying Google TV's built-in **Apps-only mode** (Settings → Accounts & sign-in → her account). It removes the recommendation rows, but it also turns off Google Assistant and the watchlist. Ask how that went: it sets the bar any custom solution has to beat.

## Known facts

- Device: Chromecast with Google TV, **HD model** (mDNS model "Chromecast HD", name "Upstairs TV", 192.168.x.x at last look). Wi-Fi on the home LAN. Church is on the same network over Ethernet. It's the only TV, and the TV itself is "dumb" (no volume control over HDMI).
- The household uses Plex, HBO Max, and YouTube, with captions always on.
- The remote (`tv/remote/`) talks to the TV over the Android TV Remote protocol. Its Home button goes to whatever the home screen is, so a launcher change changes what Home does there.
- The remote's "which app is open" signal looked broken: the TV reported `com.google.android.tv.remote.service`. ADB (below) could fix that properly.
- `hub` has no root. Church has no `adb` installed, but Google's platform-tools zip runs from a home directory without root.

## Options, least to most invasive

1. **Apps-only mode.** Built in, reversible, no tools. Loses the Assistant.
2. **A replacement launcher, installed from the Play Store or by sideloading.** Candidates I know of: Projectivy Launcher (popular, polished), FLauncher (open source, minimal), Wolf Launcher, ATV Launcher. Google TV has no setting for picking the default launcher, so the usual routes are:
   - an app that intercepts the Home button through an accessibility service (Projectivy offers this), leaving the stock launcher installed; or
   - disabling the stock launcher over ADB (`pm disable-user --user 0 com.google.android.apps.tv.launcherx`, plus possibly `com.google.android.tungsten.setupwraith`).

   Caveats I remember, to verify: system updates can re-enable the stock launcher; disabling the wrong package can break setup or settings screens; a factory reset is the last-resort undo.
3. **Telemetry.** Two ideas, which can be combined:
   - **Disable Google packages for this user** over ADB (`pm disable-user` or `pm uninstall -k --user 0`, reversible with `cmd package install-existing`). Be careful which ones: some are load-bearing for casting, which the household probably wants to keep. Ask.
   - **DNS blocking on the device itself.** Android's Private DNS (DNS-over-TLS) can be set over ADB even though Google TV hides the menu: `settings put global private_dns_mode hostname` and `settings put global private_dns_specifier <host>`. It could point at a hosted blocker (NextDNS, AdGuard DNS) or at something on church. Self-hosting on church means port 853 plus a certificate the TV trusts. Binding a low port needs root (Acacia), and the Chromecast isn't on the tailnet. So hosted is far simpler; self-hosted is a judgment call for her.
4. **Our own launcher.** The ambitious one, and the most fun. See below.

## The idea I'm most excited about

**A home screen that's also the household display.** `~/apps/TODO.md` already has an entry, "TV as a household display": show `cal`'s family calendar or a photo slideshow on the TV. A custom launcher could make that the home screen itself: a big app-tile row (Plex, HBO Max, YouTube, nothing else) above today's family calendar, the weather, maybe a photo.

Two ways to build it:

- **A small native Android TV launcher app** (Kotlin). It shows app tiles and a panel that renders a page from church. It needs the Android SDK and Gradle on church (installable in `$HOME`, no root), and ADB to install it and make it the home screen.
- **A thin web-view launcher**, where the whole home screen is a web page served from church, plus a tiny bridge so the page can launch apps. All the design then lives in HTML that Claude can change the same way it changes the remote's `layout.yaml`, without rebuilding an app. Catch: the TV isn't on the tailnet, so church would have to serve that page on the home LAN. That goes against the hub convention of binding to `127.0.0.1`, so it needs Acacia's call.

D-pad focus handling is the hard part of any TV UI. Every tile has to be reachable and clearly highlighted with only arrows, and it has to work with the phone remote.

## Ideas this unlocks for the remote (keep them in the remote's context)

ADB access would let the remote:

- know the app that's really on screen (`dumpsys activity` or `dumpsys media_session`), which fixes the highlight;
- show what's playing;
- show a thumbnail of the TV screen (`screencap`).

Note these in `tv/remote/docs/HANDOFF.md` if this project sets up ADB. Don't build them from here.

## Questions to ask Acacia first

- How did Apps-only mode feel? What still bothers her: the ads, the recommendations, the tracking, slowness, clutter?
- Does she want to keep Google Assistant or voice search? That conflicts with Apps-only mode, and possibly with removing Google packages. Voice search from the phone remote was also floated as an idea.
- Is casting from phones to the TV something they use? Keep whatever that needs.
- How does she feel about turning on developer mode and ADB on the TV? On Android TV that's Settings → System → About, then press OK on "Android TV OS build" seven times; then wireless debugging. Is sideloading apps OK with her?
- Hosted DNS blocking or self-hosted? (Self-hosted needs her root.)
- Is the household-display home screen what she wants, or a separate thing that only shows when the TV is idle?
- Is a kid-proof mode wanted, with only certain apps and no wandering into settings? The household has a kid. Don't assume; just ask.

## Working principles for this one

- **Everything reversible, and everything logged.** Keep a running file of every ADB command run on the TV, each with its undo, so any change can be backed out without a factory reset.
- **Start from the least invasive option that satisfies her** (see the list above), and only move up if it falls short.
- The project folder is `tv/home-screen/` (Claude's placeholder name; rename it if Acacia likes). Acacia gave free rein on the `tv` repo for the remote. Confirm whether that also holds here before building, since this project changes a device the whole household uses.
