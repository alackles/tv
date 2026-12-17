"""Settings. Nothing here is secret; the pairing certificate lives in STATE_DIR."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]  # tv/remote/
WEB_DIR = ROOT / "web"
LAYOUT_FILE = ROOT / "layout.yaml"

# Pairing certificate and key. Gitignored: anyone holding them can control the TV.
STATE_DIR = Path(os.environ.get("TV_REMOTE_STATE", ROOT / ".pairing"))
CERT_FILE = STATE_DIR / "cert.pem"
KEY_FILE = STATE_DIR / "key.pem"

# The TV's network name, as it advertises itself over mDNS.
TV_NAME = os.environ.get("TV_NAME", "Upstairs TV")
# Optional fixed address, used only if discovery finds nothing.
TV_HOST = os.environ.get("TV_HOST")

# Shown on the TV during pairing, and in its list of paired remotes.
CLIENT_NAME = "Hub remote"

PORT = int(os.environ.get("TV_REMOTE_PORT", "8740"))
