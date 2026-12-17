"""One long-lived connection to the TV, shared by every phone.

Status values the page understands:
  starting     server just started
  searching    looking for the TV on the network
  not_found    TV isn't answering (unplugged, or off the network)
  unpaired     no valid pairing; the page offers to pair
  pairing      a code is showing on the TV, waiting for it to be typed in
  connected    ready
  reconnecting connection dropped; the library is retrying
"""

import asyncio
import logging
from collections.abc import Callable

from androidtvremote2 import (
    AndroidTVRemote,
    CannotConnect,
    ConnectionClosed,
    InvalidAuth,
)

from tv_remote import config
from tv_remote.discover import find_tv

log = logging.getLogger(__name__)

# If the connection stays down this long, look the TV up again in case its IP changed.
REDISCOVER_AFTER = 30


class TV:
    def __init__(self) -> None:
        self.status = "starting"
        self.is_on: bool | None = None
        self.app: str | None = None
        self.host: str | None = None
        self._remote: AndroidTVRemote | None = None
        self._listeners: set[Callable[[dict], None]] = set()
        self._connect_task: asyncio.Task | None = None
        self._watchdog: asyncio.Task | None = None

    # --- state shared with the page ---

    def snapshot(self) -> dict:
        return {"t": "state", "status": self.status, "on": self.is_on, "app": self.app}

    def subscribe(self, fn: Callable[[dict], None]) -> Callable[[], None]:
        self._listeners.add(fn)
        return lambda: self._listeners.discard(fn)

    def _set(self, **changes) -> None:
        changed = False
        for k, v in changes.items():
            if getattr(self, k) != v:
                setattr(self, k, v)
                changed = True
        if changed:
            log.info("state: %s", self.snapshot())
            snap = self.snapshot()
            for fn in list(self._listeners):
                fn(snap)

    # --- connecting ---

    def start(self) -> None:
        self._connect_task = asyncio.create_task(self._connect_loop())

    def stop(self) -> None:
        for task in (self._connect_task, self._watchdog):
            if task:
                task.cancel()
        if self._remote:
            self._remote.disconnect()

    async def _locate(self) -> str | None:
        host = await find_tv(config.TV_NAME) or self.host or config.TV_HOST
        if host and host != self.host:
            log.info("TV %r is at %s", config.TV_NAME, host)
            self.host = host
            if self._remote:
                self._remote.host = host
        return host

    async def _ensure_remote(self) -> AndroidTVRemote:
        if self._remote is None:
            config.STATE_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
            r = AndroidTVRemote(
                config.CLIENT_NAME,
                str(config.CERT_FILE),
                str(config.KEY_FILE),
                self.host,
            )
            await r.async_generate_cert_if_missing()
            r.add_is_on_updated_callback(lambda on: self._set(is_on=on))
            r.add_current_app_updated_callback(lambda app: self._set(app=app))
            r.add_is_available_updated_callback(self._on_available)
            self._remote = r
        return self._remote

    async def _connect_loop(self) -> None:
        delay = 2
        while True:
            if self.status in ("starting", "unpaired"):
                self._set(status="searching")
            if not await self._locate():
                self._set(status="not_found")
                await asyncio.sleep(delay)
                delay = min(delay * 2, 60)
                continue
            remote = await self._ensure_remote()
            try:
                await remote.async_connect()
            except InvalidAuth:
                log.info("TV rejected our certificate; pairing needed")
                self._set(status="unpaired")
                return
            except (CannotConnect, ConnectionClosed) as exc:
                log.info("couldn't connect: %s", exc)
                self._set(status="not_found")
                await asyncio.sleep(delay)
                delay = min(delay * 2, 60)
                continue
            self._set(status="connected", is_on=remote.is_on, app=remote.current_app)
            remote.keep_reconnecting(lambda: self._set(status="unpaired"))
            return

    def _on_available(self, available: bool) -> None:
        if self._watchdog:
            self._watchdog.cancel()
            self._watchdog = None
        if available:
            self._set(status="connected")
        else:
            self._set(status="reconnecting")
            self._watchdog = asyncio.create_task(self._rediscover_later())

    async def _rediscover_later(self) -> None:
        await asyncio.sleep(REDISCOVER_AFTER)
        await self._locate()  # updates remote.host; the library's retry loop picks it up

    # --- pairing ---

    async def start_pairing(self) -> None:
        if self._connect_task:
            self._connect_task.cancel()
        if not await self._locate():
            self._set(status="not_found")
            raise CannotConnect("TV not found on the network")
        remote = await self._ensure_remote()
        await remote.async_start_pairing()
        self._set(status="pairing")

    async def finish_pairing(self, code: str) -> None:
        """Raises InvalidAuth on a wrong code, ConnectionClosed if pairing was cancelled on the TV."""
        if self._remote is None or self.status != "pairing":
            raise ConnectionClosed("No pairing in progress")
        try:
            await self._remote.async_finish_pairing(code.strip())
        except ConnectionClosed:
            self._set(status="unpaired")
            raise
        self.start()

    # --- commands ---

    def _ready(self) -> AndroidTVRemote:
        if self._remote is None or self.status != "connected":
            raise ConnectionClosed(f"TV not connected ({self.status})")
        return self._remote

    def key(self, key: str) -> None:
        self._ready().send_key_command(key)

    def text(self, text: str) -> None:
        self._ready().send_text(text)

    def launch(self, link_or_package: str) -> None:
        self._ready().send_launch_app_command(link_or_package)
