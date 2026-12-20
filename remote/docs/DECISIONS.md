# Decisions — tv/remote

Who decided what, and why. Acacia's choices are marked as hers; the rest are conventions Claude applied.

## Acacia's choices (2026-12-17)

- Project is `tv/`, with the remote in `tv/remote/`, so other Chromecast projects can live alongside it.
- URL: `https://remote.example.ts.net` (`svc:remote`).
- v1 scope: d-pad + OK, Back, Home; play/pause, skip back, skip forward; power; quick launch for Plex, HBO Max, YouTube; typing into the TV's search fields; a connection indicator. Not in v1: now-playing, sleep timer, per-person layouts, household display.
- Look: dark, big thumb-sized buttons, d-pad in the lower half.
- Buttons, not a trackpad.
- No volume: it's a dumb TV, so software can't change the volume.
- No caption features: captions are always on.
- Tailnet-only is fine. A babysitter can use a tailnet iPad if it ever matters.
- Free rein to build this project without stopping after each step.
- Skip back/forward: each app's own skip length is fine (2026-12-17). No need to force 15 s; per-app overrides only if an app's key does something unhelpful (e.g. enters a scrub mode).

- **Quick-launch buttons removed** (2026-12-19): "They don't work anyways and I've been meaning to clear them." `layout.yaml`'s `apps` list is empty (the old entries are in a comment) and the page hides the row while it's empty. Their place went to the whiteboard button; she left where to put it to Claude.

## Conventions (Claude)

- **Talk to the TV with the Android TV Remote protocol (`androidtvremote2`)**, not the Cast protocol. Cast only controls cast sessions; this protocol is what the physical remote speaks (keys, app launch, text).
- **Pairing in the web page**, not a terminal script, so pairing (and re-pairing after a TV reset) doesn't need a Claude session.
- **WebSocket, not a POST per press.** Presses arrive in order over one open connection, and the server can push state (connected, TV on/off, current app) back. Plain POSTs would have worked; this felt better for a d-pad and for the status dot.
- **Hold-to-repeat is done by the phone** (re-sending short presses every 110 ms after 400 ms), not with the protocol's long-press start/end. If the phone dropped mid-hold, a long press would never be released, and the TV would keep scrolling.
- **Press on finger-down**, not on release, so it feels immediate.
- **Apps launch by Android package name**, which also matches the "current app" the TV reports, so the active app's button lights up.
- **Skip back/forward default to MEDIA_REWIND / MEDIA_FAST_FORWARD**, with per-app overrides in `layout.yaml` once each app's behavior is tested.
- **Find the TV by mDNS name**, falling back to the last known address. This avoids depending on a DHCP reservation.
- **A broken `layout.yaml` edit keeps the last good layout** instead of crashing the remote.
- **iOS haptics** via the Safari 18 switch-checkbox trick (a hidden `<input type="checkbox" switch>` toggled on press). Android uses `navigator.vibrate`. Whether Katie wants it is hers to say.
- **Port 8740**, bound to 127.0.0.1. Tailscale serve handles TLS and tailnet-only access.
- **Page files are revalidated on every load** (`Cache-Control: no-cache` on `/static/` and `/board/`, plus a one-time `?v=2` on the links): a pinned remote on Acacia's phone kept a cached `style.css` from before the whiteboard, so the pad opened below the screen (2026-12-19). A 304 per file per load is nothing on the tailnet.
- **The whiteboard button is one wide, labeled button** where the app row was, since it's the remote's one feature that isn't a TV key.
