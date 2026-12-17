# Decisions — tv/home-screen

Who decided what, and why. Acacia's choices are marked as hers; the rest are conventions Claude applied.

## Acacia's choices (2026-12-17)

- Apps-only mode is better than stock but not enough: the background still scrolls the streaming services' shows. She wants a full replacement, and is curious what Claude can do on the device.
- Developer options, USB debugging, and Wireless debugging are on. ADB may stay on permanently.
- Working pace: step by step, since this changes a device the household shares. Claude may take a couple of steps at a time when it has laid them out and they seem good, and slows down at design-critical steps.
- Google Assistant and voice search aren't used. Nothing needs to keep them working.
- Casting from phones (e.g. YouTube) is used occasionally and must keep working.
- Settings should stay reachable from the TV's home screen. The only remotes are phone apps, so the kid can't wander in anyway.

## Conventions (Claude)

- Every command that changes the TV is logged in `ADB-LOG.md` with its undo, so nothing needs a factory reset to back out.
- `adb` is Google's platform-tools, unpacked in `~/.local/opt/platform-tools` and linked as `~/.local/bin/adb`. No root needed.
