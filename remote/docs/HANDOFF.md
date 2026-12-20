# Handoff — tv/remote

*For the next Claude session. Last updated 2026-12-17.*

## State

- v1 is **live and paired** (2026-12-17). `svc:remote` serves `http://127.0.0.1:8740` (Acacia ran the sudo serve line). Acacia paired from her phone; the d-pad feel is good on Android.
- Tests: 8, `uv run pytest -q` (4 layout, 4 whiteboard).
- **App buttons removed** (2026-12-19, Acacia): `layout.yaml` `apps: []`; the row hides itself. The current-app highlighting question below is moot for now.
- **Whiteboard** (2026-12-19): the wide Whiteboard button under the header opens a drawing pad (`web/board.js`) for the little whiteboard on Windowsill's sill. `src/tv_remote/board.py` checks and saves each board, keeps the scrapbook (`~/.local/share/tv-remote/whiteboard/`), and pushes `board.json` to the TV over adb; `app.py` has `GET/POST /api/board`, a once-a-minute retry, and serves Windowsill's `ink.js` and font under `/board/`. Design and decisions live in `home-screen/docs/` (DECISIONS.md, "A whiteboard on the sill").

## Next

1. Things only real use can settle:
   - Skip back/forward: Acacia is fine with each app's native skip length. Only override in `layout.yaml` if MEDIA_REWIND/FAST_FORWARD does something unhelpful in an app (scrub mode, nothing at all).
   - Typing: does `send_text` replace the TV field's contents or append? If it replaces, live-mirroring would feel better than Send.
   - Launch packages: HBO Max `com.wbd.stream` is confirmed installed (2026-12-17, via ADB).
   - Power: does KEYCODE_POWER wake the TV too (CEC)?
   - iPhone: haptics, and Katie's opinion of them.
2. **Current-app highlighting may not work.** After pairing, the TV reported `current_app = com.google.android.tv.remote.service` (the remote/IME service), not a foreground app. `androidtvremote2` gets current_app from IME messages, which may only arrive when a text field is involved. Check the log after launching an app from the remote; if it never tracks, drop the highlight or find another signal.

## Ideas after v1 (not committed to)

- **ADB is now set up** (2026-12-17, by `home-screen/`; see `home-screen/docs/DEVICE.md`). Church is paired with the TV over Wireless debugging. That makes possible: the real foreground app (`dumpsys activity activities | grep topResumedActivity`), which would fix the highlight; what's playing (`dumpsys media_session`); a screen thumbnail (`screencap -p`). Not built.

- Pop the typing sheet up automatically when a TV text field gets focus. The TV sends `remote_ime_show_request`, but `androidtvremote2` exposes no callback for it; it would mean subclassing or a small patch.
- Voice search: `androidtvremote2` supports streaming voice to the TV (`start_voice`). The phone mic could feed it.
- Sleep timer run by church; now-playing card; household display (in `~/apps/TODO.md`).
