import os

import pytest

from tv_remote.config import LAYOUT_FILE
from tv_remote.layout import LayoutError, LayoutFile, parse


def test_the_real_layout_file_loads():
    layout = LayoutFile(LAYOUT_FILE).get()
    assert {"up", "down", "left", "right", "ok", "back", "home"} <= layout.actions.keys()


def test_an_unknown_key_name_is_rejected():
    with pytest.raises(LayoutError):
        parse({"actions": {"up": {"key": "DPAD_UPP"}}})


def test_per_app_override_applies_only_in_that_app():
    layout = parse({"actions": {"skip_back": {"key": "MEDIA_REWIND", "per_app": {"com.example": "DPAD_LEFT"}}}})
    action = layout.actions["skip_back"]
    assert action.key_for("com.example") == "DPAD_LEFT"
    assert action.key_for("com.other") == "MEDIA_REWIND"
    assert action.key_for(None) == "MEDIA_REWIND"


def test_a_broken_edit_keeps_the_last_good_layout(tmp_path):
    path = tmp_path / "layout.yaml"
    path.write_text("actions:\n  ok: { key: DPAD_CENTER }\n")
    lf = LayoutFile(path)
    assert lf.get().actions["ok"].key == "DPAD_CENTER"

    path.write_text("actions:\n  ok: { key: NOT_A_KEY }\n")
    os.utime(path, (1, 1))  # make sure the mtime differs
    assert lf.get().actions["ok"].key == "DPAD_CENTER"
