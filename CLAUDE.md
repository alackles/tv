# tv — software for the household's Chromecast

Umbrella repo (`alackles/tv`) for projects around the one TV: a **Chromecast with Google TV** (mDNS model "Chromecast HD", name "Upstairs TV", on the home LAN over Wi-Fi; church reaches it over Ethernet, same network). It's the only TV. The TV itself is a "dumb" TV, so volume can't be controlled from software (no HDMI-CEC volume); don't try to add volume buttons.

Each project is a subfolder. Ideas waiting in `~/apps/TODO.md` for this repo: casting a household display (e.g. `cal`'s calendar) to the TV, and cleaning ads/telemetry off the Google TV home screen.

| Dir | What | State |
| --- | --- | --- |
| `remote/` | Phone remote, a pinnable web app at `https://remote.example.ts.net` | v1 live and paired 2026-12-17; in use, tuning from real use (see `remote/docs/HANDOFF.md`) |
| `home-screen/` | Windowsill: the household's own TV home screen and screensaver (Android WebView app + `web/` page) | **Live 2026-12-17**: Windowsill is Home (via an accessibility service; launcherx stays enabled) and the screensaver. Start from `home-screen/docs/HANDOFF.md`. Free rein since 2026-12-19, like `remote/`. Every change to the TV goes in `home-screen/docs/ADB-LOG.md` with its undo. |

## How Acacia wants to work on this

- Acacia gave free rein on this project (2026-12-17): build as much as makes sense, and pause only for questions, things she could make easier, or input. That replaces the usual one-step-per-turn rule. It covered `remote/` only at first; on 2026-12-19 she lifted the step-by-step rule for `home-screen/` too ("I trust that project by now"). Every TV change still goes in its ADB-LOG.md with its undo.
- She'll come in and ask "can the remote do X?" Claude is the main coding audience. Most button changes are edits to `remote/layout.yaml`, which the server rereads live.
- Acacia and Katie both use it: Acacia on Android, Katie on iPhone. Buttons, not trackpads (their stated preference).
- Putting things on the TV's screen for a test is fine while nothing is playing (Acacia, 2026-12-20). Check `dumpsys media_session` / the front activity first.
- Captions are always on in the household, so caption toggling is never needed.

## This repo is meant to be public

- History was rewritten on 2026-12-23 to take out personal details; the original is the private repo `alackles/tv-archive`. Never push from an old clone to this one.
- In anything tracked (code, docs, commit messages), the kid is "Daughter", never her name; the location is a stand-in (Valentine, Nebraska); no LAN or tailnet addresses, and nothing about where media is hosted. Katie's name is fine (Acacia).
- Real values live in the gitignored `home-screen/web/config.local.json`, whose top-level keys replace `config.json`'s. Real posters are in `home-screen/web/posters/local/`. `deploy.sh` pushes both. The tracked posters are placeholders.

## remote/

- Python (uv), FastAPI, `androidtvremote2` (the Android TV Remote protocol v2, the same library Home Assistant uses). Run tests: `cd remote && uv run pytest -q`.
- `src/tv_remote/tv.py` keeps one connection to the TV and shares it with every phone over a WebSocket (`/ws`). It finds the TV by mDNS name each time it (re)connects, so a DHCP address change is survivable.
- `layout.yaml`: app launchers and named actions (`key`, `repeat`, `per_app` overrides by package name). A broken edit is logged and the last good version is kept.
- `web/`: static page, no build step. `art/icon.svg` → `web/icon-*.png` via `rsvg-convert -w N -h N`.
- Pairing happens from the web page: the TV shows a code, it's typed on the phone. The cert/key land in `remote/.pairing/` (gitignored, a secret).
- Served by the user unit `remote/deploy/tv-remote.service` (linked into `~/.config/systemd/user/`) on `127.0.0.1:8740`. Logs: `journalctl --user -u tv-remote`. Restart after Python changes: `systemctl --user restart tv-remote`. Changes to `web/` and `layout.yaml` don't need a restart.
- The whiteboard (2026-12-19): `web/board.js` (the pad) and `src/tv_remote/board.py` (save, scrapbook in `~/.local/share/tv-remote/whiteboard/`, adb push of `board.json` to Windowsill). The stroke renderer is `home-screen/web/ink.js`, served to phones as `/board/ink.js`.
- Decisions: `remote/docs/DECISIONS.md`. State and next steps: `remote/docs/HANDOFF.md`.

Commits: `git commit --author="Claude <noreply@anthropic.com>"`.
