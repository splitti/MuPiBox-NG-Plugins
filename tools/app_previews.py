"""Index of the pictures from inside the apps, for the store of MuPiBox NG.

The pictures are catalog/app-previews/<app id>-<number>.webp (800x480,
numbered from 1). After adding or replacing one, run

    python tools/app_previews.py

which writes catalog/app-previews.json. With --check nothing is written; the
exit code is 1 if the index does not match the pictures.
"""
import hashlib
import json
from pathlib import Path
import re
import struct
import sys

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "catalog" / "app-previews"
INDEX = ROOT / "catalog" / "app-previews.json"
NAME = re.compile(r"([a-z][a-z0-9.-]{0,99})-([1-8])\.webp")
MAX_BYTES = 400 << 10


def webp_size(data):
    """Width and height of a WebP picture, or None."""
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return None
    if data[12:16] == b"VP8 " and data[23:26] == b"\x9d\x01\x2a":
        width, height = struct.unpack("<HH", data[26:30])
        return width & 0x3FFF, height & 0x3FFF
    if data[12:16] == b"VP8L" and data[20:21] == b"\x2f":
        bits = struct.unpack("<I", data[21:25])[0]
        return (bits & 0x3FFF) + 1, (bits >> 14 & 0x3FFF) + 1
    return None


def build(folder=FOLDER):
    """The index of a folder; ValueError names the first unusable file."""
    found = {}
    for path in sorted(folder.iterdir()):
        match = NAME.fullmatch(path.name)
        if not match:
            raise ValueError(f"{path.name}: the name must be <app id>-<1 to 8>.webp")
        data = path.read_bytes()
        if webp_size(data) != (800, 480):
            raise ValueError(f"{path.name}: not a WebP picture of 800x480")
        if len(data) > MAX_BYTES:
            raise ValueError(f"{path.name}: larger than {MAX_BYTES >> 10} KiB")
        found.setdefault(match[1], {})[int(match[2])] = hashlib.sha256(data).hexdigest()[:16]
    for app, pictures in found.items():
        if sorted(pictures) != list(range(1, len(pictures) + 1)):
            raise ValueError(f"{app}: the numbers must be 1, 2, 3 … without a gap")
    return {"schema": 1, "apps": {app: [found[app][n] for n in sorted(found[app])] for app in sorted(found)}}


def unknown(index):
    """App IDs of the index that no catalog file names."""
    known = {app["id"] for name in ("store-v2.json", "apps.json")
             for app in json.loads((ROOT / "catalog" / name).read_text(encoding="utf-8"))["apps"]}
    known.add(json.loads((ROOT / "catalog/lost-notes.json").read_text(encoding="utf-8"))["app"]["id"])
    return sorted(set(index["apps"]) - known)


def text(index):
    return json.dumps(index, indent=1, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    wanted = text(build())
    if "--check" in sys.argv[1:]:
        if INDEX.read_text(encoding="utf-8") != wanted:
            sys.exit("catalog/app-previews.json is out of date: run python tools/app_previews.py")
    else:
        # Only here: an app that leaves the store must not stop a publication.
        if names := unknown(json.loads(wanted)):
            sys.exit("no such app in the store: " + ", ".join(names))
        INDEX.write_text(wanted, encoding="utf-8", newline="\n")
        print(f"{len(json.loads(wanted)['apps'])} apps")
