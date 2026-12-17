"""Load layout.yaml, rereading it whenever it changes on disk."""

import logging
from dataclasses import dataclass, field
from pathlib import Path

import yaml
from androidtvremote2.remotemessage_pb2 import RemoteKeyCode


log = logging.getLogger(__name__)


class LayoutError(ValueError):
    pass


@dataclass
class Action:
    key: str
    repeat: bool = False
    per_app: dict[str, str] = field(default_factory=dict)

    def key_for(self, app: str | None) -> str:
        return self.per_app.get(app, self.key) if app else self.key


@dataclass
class Layout:
    apps: list[dict]
    actions: dict[str, Action]

    def public(self) -> dict:
        """What the page needs: app buttons, and which actions repeat when held."""
        return {
            "apps": self.apps,
            "repeat": sorted(name for name, a in self.actions.items() if a.repeat),
        }


def _check_key(name: str) -> str:
    full = name.upper() if name.upper().startswith("KEYCODE_") else "KEYCODE_" + name.upper()
    if full not in RemoteKeyCode.keys():
        raise LayoutError(f"unknown key {name!r}")
    return name


def parse(data: dict) -> Layout:
    apps = data.get("apps") or []
    for app in apps:
        for k in ("id", "label", "launch"):
            if not app.get(k):
                raise LayoutError(f"app {app!r} is missing {k!r}")
    actions = {}
    for name, spec in (data.get("actions") or {}).items():
        per_app = {pkg: _check_key(k) for pkg, k in (spec.get("per_app") or {}).items()}
        actions[name] = Action(_check_key(spec["key"]), bool(spec.get("repeat")), per_app)
    return Layout(apps, actions)


class LayoutFile:
    def __init__(self, path: Path) -> None:
        self.path = path
        self._mtime: float | None = None
        self._layout: Layout | None = None

    def get(self) -> Layout:
        mtime = self.path.stat().st_mtime
        if mtime != self._mtime:
            self._mtime = mtime
            try:
                self._layout = parse(yaml.safe_load(self.path.read_text()))
            except (LayoutError, yaml.YAMLError, KeyError, AttributeError) as exc:
                if self._layout is None:
                    raise
                # A typo in an edit shouldn't take the remote down: keep the last good layout.
                log.error("layout.yaml is invalid, keeping the previous version: %s", exc)
        return self._layout
