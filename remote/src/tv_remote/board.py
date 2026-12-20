"""The whiteboard on Windowsill's sill: keep the current board, save a scrapbook, push it to the TV.

A phone sends a board (the stroke format in home-screen/web/ink.js) plus a PNG it rendered and
whether that PNG was blank. The board becomes the current one and goes onto the TV over adb as
board.json, the way cal and town push theirs. Every board sent is also kept in the scrapbook
(Acacia, 2026-12-19), except exact repeats of the last one kept and completely blank boards.
"""

import json
import logging
import os
import shutil
import subprocess
from datetime import datetime
from pathlib import Path

from tv_remote import config

log = logging.getLogger(__name__)

COLORS = {"black", "red", "blue", "green", "erase"}
MAX_MARKS = 2000
MAX_POINTS = 60_000  # numbers across all lines (x and y each count)
MAX_TEXT = 40

TV_DEST = "/sdcard/Android/data/com.alackles.windowsill/files/web"


def clean(doc: object) -> dict:
    """The board as it will be stored, or ValueError if it isn't one."""
    if not isinstance(doc, dict) or not isinstance(doc.get("marks"), list):
        raise ValueError("not a board")
    marks, numbers = [], 0
    for m in doc["marks"][: MAX_MARKS + 1]:
        if len(marks) == MAX_MARKS:
            raise ValueError("too many marks")
        if not isinstance(m, dict) or m.get("c") not in COLORS:
            raise ValueError("bad mark")
        if m.get("k") == "line":
            p = m.get("p")
            if not isinstance(p, list) or not p or len(p) % 2:
                raise ValueError("bad line")
            numbers += len(p)
            if numbers > MAX_POINTS:
                raise ValueError("too much ink")
            marks.append({"k": "line", "c": m["c"], "p": [_unit(v) for v in p]})
        elif m.get("k") == "text" and m["c"] != "erase":
            t = m.get("t")
            if not isinstance(t, str) or not t.strip() or len(t) > MAX_TEXT:
                raise ValueError("bad text")
            marks.append({"k": "text", "c": m["c"], "x": _unit(m.get("x")), "y": _unit(m.get("y")), "t": t})
        else:
            raise ValueError("bad mark")
    return {"v": 1, "marks": marks}


def _unit(v: object) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not -0.2 <= v <= 1.2:
        raise ValueError("bad coordinate")
    return round(float(v), 4)


def current() -> dict:
    try:
        return json.loads((config.BOARD_DIR / "current.json").read_text())
    except (OSError, ValueError):
        return {"v": 1, "marks": []}


def save(doc: dict, png: bytes | None, blank: bool, now: datetime | None = None) -> bool:
    """Make doc the current board, and keep it in the scrapbook unless it's blank or the same
    as the last one kept. True if it went in the scrapbook."""
    _write(config.BOARD_DIR / "current.json", json.dumps(doc, separators=(",", ":")))
    if blank or not any(m["c"] != "erase" for m in doc["marks"]):
        return False
    book = config.BOARD_DIR / "scrapbook"
    book.mkdir(parents=True, exist_ok=True)
    kept = sorted(book.glob("*.json"))
    if kept:
        last = kept[-1]
        try:
            same_marks = json.loads(last.read_text())["marks"] == doc["marks"]
        except (OSError, ValueError, KeyError):
            same_marks = False
        same_png = png is not None and last.with_suffix(".png").is_file() and last.with_suffix(".png").read_bytes() == png
        if same_marks or same_png:
            return False
    stem = (now or datetime.now()).strftime("%Y-%m-%d_%H%M%S")
    (book / f"{stem}.json").write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    if png is not None:
        (book / f"{stem}.png").write_bytes(png)
    return True


def _write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".new")
    tmp.write_text(text)
    tmp.replace(path)


# ---------- onto the TV ----------

def _adb_env() -> tuple[str, dict] | None:
    adb = shutil.which("adb") or str(Path.home() / ".local/bin/adb")
    env = dict(os.environ)
    if not env.get("ANDROID_SERIAL"):
        devices = subprocess.run([adb, "devices"], capture_output=True, text=True, timeout=30).stdout
        serials = [ln.split()[0] for ln in devices.splitlines()[1:] if ln.strip().endswith("device")]
        if not serials:
            return None
        env["ANDROID_SERIAL"] = serials[0]
    return adb, env


def push() -> bool:
    """Put the current board on the TV, and a copy in Windowsill's web/ so a later deploy carries
    it. False if the TV isn't connected (or adb failed); the board stays saved either way."""
    try:
        found = _adb_env()
        if found is None:
            return False
        adb, env = found
        staged = config.HOME_WEB / "board.json.new"
        staged.write_text(json.dumps(current(), separators=(",", ":")))
        # Push beside it, then rename, so the page never reads half a file.
        subprocess.run([adb, "push", "-q", str(staged), f"{TV_DEST}/board.json.new"], check=True, env=env, timeout=60)
        subprocess.run([adb, "shell", f"mv {TV_DEST}/board.json.new {TV_DEST}/board.json"], check=True, env=env, timeout=60)
        staged.replace(config.HOME_WEB / "board.json")
        return True
    except (OSError, subprocess.SubprocessError) as exc:
        log.warning("board push failed: %s", exc)
        return False
