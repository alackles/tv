from datetime import datetime

import pytest

from tv_remote import board, config

HEART = {"k": "line", "c": "red", "p": [0.2, 0.2, 0.5, 0.6, 0.8, 0.2]}
HI = {"k": "text", "c": "blue", "x": 0.5, "y": 0.7, "t": "hi"}


@pytest.fixture(autouse=True)
def board_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "BOARD_DIR", tmp_path)
    return tmp_path


def kept(board_dir):
    return sorted(p.name for p in (board_dir / "scrapbook").glob("*.json")) if (board_dir / "scrapbook").exists() else []


def at(minute):
    return datetime(2026, 12, 19, 20, minute)


def test_a_real_board_is_accepted_and_junk_is_not():
    assert board.clean({"marks": [HEART, HI]})["marks"] == [HEART, HI]
    for bad in [
        None,
        {"marks": "x"},
        {"marks": [{**HEART, "c": "purple"}]},
        {"marks": [{**HEART, "p": [0.1, 5.0]}]},
        {"marks": [{**HEART, "p": [0.1]}]},
        {"marks": [{**HI, "t": "x" * 41}]},
        {"marks": [{**HI, "c": "erase"}]},
    ]:
        with pytest.raises(ValueError):
            board.clean(bad)


def test_every_board_sent_goes_in_the_scrapbook(board_dir):
    assert board.save(board.clean({"marks": [HEART]}), b"png1", False, at(1))
    assert board.save(board.clean({"marks": [HEART, HI]}), b"png2", False, at(2))
    assert kept(board_dir) == ["2026-12-19_200100.json", "2026-12-19_200200.json"]
    assert (board_dir / "scrapbook" / "2026-12-19_200200.png").read_bytes() == b"png2"
    assert board.current()["marks"] == [HEART, HI]


def test_an_exact_repeat_of_the_last_board_kept_is_skipped(board_dir):
    board.save(board.clean({"marks": [HEART]}), b"png1", False, at(1))
    assert not board.save(board.clean({"marks": [HEART]}), b"other-phone", False, at(2))  # same strokes
    assert not board.save(board.clean({"marks": [HI]}), b"png1", False, at(3))  # same pixels
    board.save(board.clean({"marks": []}), None, True, at(4))  # wiped clean in between...
    assert not board.save(board.clean({"marks": [HEART]}), b"png1", False, at(5))  # ...still a repeat
    assert kept(board_dir) == ["2026-12-19_200100.json"]


def test_a_blank_board_is_not_kept_but_does_go_up(board_dir):
    board.save(board.clean({"marks": [HEART]}), b"png1", False, at(1))
    erased = board.clean({"marks": [HEART, {"k": "line", "c": "erase", "p": [0.5, 0.5]}]})
    assert not board.save(erased, b"white", True, at(2))  # the phone saw no ink
    assert not board.save(board.clean({"marks": [{"k": "line", "c": "erase", "p": [0.1, 0.1]}]}), None, False, at(3))
    assert kept(board_dir) == ["2026-12-19_200100.json"]
    assert board.current()["marks"][-1]["c"] == "erase"
