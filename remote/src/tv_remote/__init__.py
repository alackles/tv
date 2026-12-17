"""Phone remote for the Chromecast with Google TV, served from church."""


def main() -> None:
    import uvicorn

    from tv_remote.config import PORT

    uvicorn.run("tv_remote.app:app", host="127.0.0.1", port=PORT, log_level="info")
