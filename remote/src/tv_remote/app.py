"""Web server: the page, a WebSocket for button presses, and pairing endpoints."""

import asyncio
import base64
import json
import logging
from contextlib import asynccontextmanager

from androidtvremote2 import CannotConnect, ConnectionClosed, InvalidAuth
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from tv_remote import board, config
from tv_remote.layout import LayoutFile
from tv_remote.tv import TV

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger(__name__)

tv = TV()
layout = LayoutFile(config.LAYOUT_FILE)
board_lock = asyncio.Lock()
board_pending = False  # a board that hasn't reached the TV yet (it was off, or adb failed)


async def retry_board():
    """Once a minute, try again to put a board on the TV that didn't make it."""
    global board_pending
    while True:
        await asyncio.sleep(60)
        if board_pending:
            async with board_lock:
                board_pending = not await asyncio.to_thread(board.push)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    layout.get()  # fail at startup, not on first press, if the file is broken
    tv.start()
    retry = asyncio.create_task(retry_board())
    yield
    retry.cancel()
    tv.stop()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=config.WEB_DIR), name="static")


@app.middleware("http")
async def revalidate_static(request, call_next):
    """Phones must check for a newer page file on every load (a 304 when nothing changed), or a
    pinned remote keeps running yesterday's CSS and scripts: the whiteboard pad opened offscreen."""
    response = await call_next(request)
    if request.url.path.startswith(("/static/", "/board/")):
        response.headers["Cache-Control"] = "no-cache"
    return response


@app.get("/")
def index():
    return FileResponse(config.WEB_DIR / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/manifest.webmanifest")
def manifest():
    return FileResponse(config.WEB_DIR / "manifest.webmanifest", media_type="application/manifest+json")


@app.get("/api/layout")
def get_layout():
    return layout.get().public()


# ---------- the whiteboard ----------
# The pad (web/board.js) draws with Windowsill's own renderer and font, served from there.

@app.get("/board/ink.js")
def board_ink():
    return FileResponse(config.HOME_WEB / "ink.js", media_type="text/javascript", headers={"Cache-Control": "no-cache"})


@app.get("/board/font.ttf")
def board_font():
    return FileResponse(config.HOME_WEB / "fonts" / "PatrickHand-Regular.ttf", media_type="font/ttf")


@app.get("/api/board")
def get_board():
    return board.current()


class BoardIn(BaseModel):
    doc: dict
    png: str | None = None  # data:image/png;base64,..., the phone's rendering, for the scrapbook
    blank: bool = False  # the phone found no ink in it


PNG_PREFIX = "data:image/png;base64,"


@app.post("/api/board")
async def post_board(body: BoardIn):
    global board_pending
    try:
        doc = board.clean(body.doc)
    except ValueError as exc:
        raise HTTPException(400, f"That isn't a board: {exc}")
    png = None
    if body.png and body.png.startswith(PNG_PREFIX) and len(body.png) < 4_000_000:
        try:
            png = base64.b64decode(body.png[len(PNG_PREFIX):], validate=True)
        except ValueError:
            png = None
    async with board_lock:
        kept = board.save(doc, png, body.blank)
        on_tv = await asyncio.to_thread(board.push)
        board_pending = not on_tv
    log.info("board: %d marks, scrapbook %s, on the TV %s", len(doc["marks"]), kept, on_tv)
    return {"ok": True, "on_tv": on_tv}


class PairCode(BaseModel):
    code: str


@app.post("/api/pair/start")
async def pair_start():
    try:
        await tv.start_pairing()
    except (CannotConnect, ConnectionClosed) as exc:
        raise HTTPException(503, f"Couldn't reach the TV: {exc}")
    return {"ok": True}


@app.post("/api/pair/finish")
async def pair_finish(body: PairCode):
    try:
        await tv.finish_pairing(body.code)
    except InvalidAuth:
        raise HTTPException(400, "That code didn't match. Try again.")
    except ConnectionClosed:
        raise HTTPException(409, "Pairing was cancelled on the TV. Start again.")
    return {"ok": True}


def handle(msg: dict) -> None:
    """Run one command from a phone. Raises ConnectionClosed if the TV isn't connected."""
    kind = msg.get("t")
    if kind == "press":
        action = layout.get().actions.get(msg.get("action", ""))
        if action is None:
            raise ValueError(f"unknown action {msg.get('action')!r}")
        tv.key(action.key_for(tv.app))
    elif kind == "launch":
        app_ = next((a for a in layout.get().apps if a["id"] == msg.get("app")), None)
        if app_ is None:
            raise ValueError(f"unknown app {msg.get('app')!r}")
        tv.launch(app_["launch"])
    elif kind == "text":
        tv.text(str(msg.get("text", "")))
    elif kind == "ping":
        pass
    else:
        raise ValueError(f"unknown message type {kind!r}")


@app.websocket("/ws")
async def ws(socket: WebSocket):
    await socket.accept()
    queue: asyncio.Queue[dict] = asyncio.Queue()
    unsubscribe = tv.subscribe(queue.put_nowait)
    queue.put_nowait(tv.snapshot())

    async def push_state():
        while True:
            await socket.send_json(await queue.get())

    pusher = asyncio.create_task(push_state())
    try:
        while True:
            raw = await socket.receive_text()
            try:
                handle(json.loads(raw))
            except ConnectionClosed as exc:
                await socket.send_json({"t": "error", "msg": str(exc)})
            except (ValueError, json.JSONDecodeError) as exc:
                log.warning("bad message %r: %s", raw, exc)
                await socket.send_json({"t": "error", "msg": str(exc)})
    except WebSocketDisconnect:
        pass
    finally:
        unsubscribe()
        pusher.cancel()
