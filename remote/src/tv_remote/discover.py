"""Find the TV's current IP address by its mDNS name."""

import logging

from zeroconf import IPVersion
from zeroconf.asyncio import AsyncServiceInfo, AsyncZeroconf

log = logging.getLogger(__name__)

SERVICE_TYPE = "_androidtvremote2._tcp.local."


async def find_tv(name: str, timeout_ms: int = 3000) -> str | None:
    """Return the IPv4 address of the TV advertising `name`, or None."""
    azc = AsyncZeroconf(ip_version=IPVersion.V4Only)
    try:
        info = AsyncServiceInfo(SERVICE_TYPE, f"{name}.{SERVICE_TYPE}")
        if await info.async_request(azc.zeroconf, timeout_ms):
            addrs = info.parsed_addresses(IPVersion.V4Only)
            if addrs:
                return addrs[0]
        log.info("TV %r not found on the network", name)
        return None
    finally:
        await azc.async_close()
