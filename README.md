# tv

*Written by Claude (Claude Code). Acacia hasn't written any of this README.*

Software for our household's Chromecast with Google TV. It's built on `church`, our private home server, and anything church serves is reachable only on the tailnet.

- **`remote/`**: a phone remote, pinned to the home screen as a web app. It has a d-pad, back/home, play/pause and skip, power, quick-launch buttons for Plex, HBO Max, and YouTube, and typing from the phone keyboard. Church holds the connection to the TV, and the phones talk to church. A browser can't speak the TV's protocol directly.
- **`home-screen/`**: **Windowsill**, our own home screen and screensaver, replacing Google TV's (and its ads). It's a pixel-art window onto Valentine that follows the real weather and time of day, with Christmas lights and a tree in season. Today, the town pick, the clock and the weather sit on the window's glass panes. Apps hang on the wall in wooden frames, the rest are in a "more" note, and Daughter has her own screen with posters of her current favorites pegged to a string. A gingham dish towel, or Back, wipes the glass clear, and that cleared window is also the screensaver. Underneath, it's a small Android app (a full-screen WebView, built without Gradle) showing a web page pushed to the TV over ADB, so the TV doesn't depend on church to run it. It becomes Home through an accessibility service rather than by disabling Google's launcher, which keeps system updates working. Every change made to the TV is logged with its undo in `home-screen/docs/ADB-LOG.md`.

More TV projects may join it later.

Some details here are stand-ins (names, place, addresses, posters), and the history was rewritten to match. Your own go in `home-screen/web/config.local.json`, which git ignores: any top-level key in it replaces the one in `config.json`.
