# tv — software for the household's Chromecast

Umbrella repo (`alackles/tv`, private) for projects around the one TV: a **Chromecast with Google TV** (mDNS model "Chromecast HD", name "Upstairs TV", on the home LAN over Wi-Fi; church reaches it over Ethernet, same network). It's the only TV. The TV itself is a "dumb" TV, so volume can't be controlled from software (no HDMI-CEC volume); don't try to add volume buttons.

Each project is a subfolder. Ideas waiting in `~/apps/TODO.md` for this repo: casting a household display (e.g. `cal`'s calendar) to the TV, and cleaning ads/telemetry off the Google TV home screen.

| Dir | What | State |
| --- | --- | --- |
| `remote/` | Phone remote, a pinnable web app at `https://remote.example.ts.net` | v1 live and paired 2026-12-17; in use, tuning from real use (see `remote/docs/HANDOFF.md`) |
| `home-screen/` | Replacing or cleaning up the Google TV home screen (ads, telemetry) | Visual design settled 2026-12-17 (mockup on the hub); build phase approved, not started. ADB paired, device surveyed (`home-screen/docs/DEVICE.md`). Start from `home-screen/docs/HANDOFF.md`. Step by step, not free rein (`home-screen/docs/DECISIONS.md`). Every change to the TV goes in `home-screen/docs/ADB-LOG.md` with its undo. |

## How Acacia wants to work on this

- Acacia gave free rein on this project (2026-12-17): build as much as makes sense, and pause only for questions, things she could make easier, or input. That replaces the usual one-step-per-turn rule **for `remote/` only**. `home-screen/` is step by step (see its DECISIONS.md).
- She'll come in and ask "can the remote do X?" Claude is the main coding audience. Most button changes are edits to `remote/layout.yaml`, which the server rereads live.
- Acacia and Katie both use it: Acacia on Android, Katie on iPhone. Buttons, not trackpads (their stated preference).
- Captions are always on in the household, so caption toggling is never needed.

## remote/

- Python (uv), FastAPI, `androidtvremote2` (the Android TV Remote protocol v2, the same library Home Assistant uses). Run tests: `cd remote && uv run pytest -q`.
- `src/tv_remote/tv.py` keeps one connection to the TV and shares it with every phone over a WebSocket (`/ws`). It finds the TV by mDNS name each time it (re)connects, so a DHCP address change is survivable.
- `layout.yaml`: app launchers and named actions (`key`, `repeat`, `per_app` overrides by package name). A broken edit is logged and the last good version is kept.
- `web/`: static page, no build step. `art/icon.svg` → `web/icon-*.png` via `rsvg-convert -w N -h N`.
- Pairing happens from the web page: the TV shows a code, it's typed on the phone. The cert/key land in `remote/.pairing/` (gitignored, a secret).
- Served by the user unit `remote/deploy/tv-remote.service` (linked into `~/.config/systemd/user/`) on `127.0.0.1:8740`. Logs: `journalctl --user -u tv-remote`. Restart after Python changes: `systemctl --user restart tv-remote`. Changes to `web/` and `layout.yaml` don't need a restart.
- Decisions: `remote/docs/DECISIONS.md`. State and next steps: `remote/docs/HANDOFF.md`.

Commits: `git commit --author="Claude <noreply@anthropic.com>"`.
