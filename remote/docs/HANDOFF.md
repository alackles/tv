# Handoff — tv/remote

*For the next Claude session. Last updated 2026-12-17.*

## State

- v1 is built and running as the user service `tv-remote` on `127.0.0.1:8740`. It finds the TV ("Upstairs TV", 192.168.x.x at last look) and reports `unpaired`, which is correct: nobody has paired yet.
- Tailscale Service `svc:remote` is **defined** (API, tag `tag:hub-app`, TailVIP 100.x.x.x) and church's host is approved. The **serve entry is not set**: `tailscale serve --service=svc:remote ...` from `hub` fails with "must be root" because the node's serve config already holds path entries (margins, `svc:hub`), and any rewrite of a config with paths needs root. Acacia has to run, once:
  `sudo tailscale serve --service=svc:remote --https=443 http://127.0.0.1:8740`
- Layout tests: 4, `uv run pytest -q`.

## Next

1. After Acacia's sudo command: check `tailscale serve status` shows `svc:remote`, and add it to the hub registry as live.
2. Pairing: she opens the URL on her phone with the TV on, taps "Show code on TV", and types the code.
3. Things only testing on the real TV can settle:
   - Typing: does `send_text` replace the TV field's contents or append? The page sends the whole box on Send and then clears it. If the TV replaces, live-mirroring (sending on every keystroke) would feel better.
   - Launch packages: Plex `com.plexapp.android`, HBO Max `com.wbd.stream` (an educated guess; check against `current_app` in the log when she opens HBO Max), YouTube `com.google.android.youtube.tv`.
   - Skip back/forward in each app: what MEDIA_REWIND does (jump, or enter scrub mode?). Try MEDIA_SKIP_BACKWARD and DPAD_LEFT too, and record per-app overrides in `layout.yaml`. Acacia wants ~15 s back ("would be AMAZING"); Plex's skip length is a setting inside Plex.
   - Power: KEYCODE_POWER toggles. Does it turn the TV on as well as the Chromecast (CEC)?
   - Latency feel, and whether iPhone haptics work and whether Katie likes them.
4. Couch test with Acacia and Katie, then adjust.

## Ideas after v1 (not committed to)

- Pop the typing sheet up automatically when a TV text field gets focus. The TV sends `remote_ime_show_request`, but `androidtvremote2` exposes no callback for it; it would mean subclassing or a small patch.
- Voice search: `androidtvremote2` supports streaming voice to the TV (`start_voice`). The phone mic could feed it.
- Sleep timer run by church; now-playing card; household display (in `~/apps/TODO.md`).
