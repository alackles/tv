"""Web server: the page, a WebSocket for button presses, and pairing endpoints."""

import asyncio
import json
import logging
from contextlib import asynccontextmanager

from androidtvremote2 import CannotConnect, ConnectionClosed, InvalidAuth
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from tv_remote import config
from tv_remote.layout import LayoutFile
from tv_remote.tv import TV

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger(__name__)

tv = TV()
layout = LayoutFile(config.LAYOUT_FILE)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    layout.get()  # fail at startup, not on first press, if the file is broken
    tv.start()
    yield
    tv.stop()


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=config.WEB_DIR), name="static")


@app.get("/")
def index():
    return FileResponse(config.WEB_DIR / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/manifest.webmanifest")
def manifest():
    return FileResponse(config.WEB_DIR / "manifest.webmanifest", media_type="application/manifest+json")


@app.get("/api/layout")
def get_layout():
    return layout.get().public()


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
