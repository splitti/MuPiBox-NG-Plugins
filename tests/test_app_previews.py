"""Pictures from inside the apps and their index for the store."""
import json
from pathlib import Path
import struct
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import app_previews


def webp(width=800, height=480, extra=b""):
    return b"RIFF\0\0\0\0WEBPVP8 \0\0\0\0\0\0\0\x9d\x01\x2a" + struct.pack("<HH", width, height) + extra


class AppPreviewTests(unittest.TestCase):
    def test_index_matches_the_pictures(self):
        self.assertEqual(json.loads(app_previews.INDEX.read_text(encoding="utf-8")), app_previews.build())

    def test_apps_without_a_picture_are_named_but_never_stop_a_publication(self):
        store = json.loads((ROOT / "catalog/store-v2.json").read_text(encoding="utf-8"))["apps"]
        index = json.loads(app_previews.INDEX.read_text(encoding="utf-8"))["apps"]
        missing = [app["id"] for app in store if app["id"] not in index]
        if missing:
            print("Apps without pictures in the store:", ", ".join(missing), file=sys.stderr)

    def test_unknown_apps_are_found(self):
        self.assertEqual(app_previews.unknown({"apps": {"official.lost-notes": [], "official.mupi-lost-notes": []}}), ["official.lost-notes"])

    def test_unusable_files_are_refused(self):
        for files, problem in (
            ({"community.x-1.png": webp()}, "name"),
            ({"community.x-9.webp": webp()}, "name"),
            ({"community.x-1.webp": webp(640, 480)}, "800x480"),
            ({"community.x-1.webp": b"<html>"}, "800x480"),
            ({"community.x-1.webp": webp(extra=bytes(app_previews.MAX_BYTES))}, "larger"),
            ({"community.x-1.webp": webp(), "community.x-3.webp": webp()}, "without a gap"),
        ):
            with self.subTest(files=list(files)), tempfile.TemporaryDirectory() as folder:
                for name, data in files.items():
                    (Path(folder) / name).write_bytes(data)
                with self.assertRaisesRegex(ValueError, problem):
                    app_previews.build(Path(folder))


if __name__ == "__main__":
    unittest.main()
