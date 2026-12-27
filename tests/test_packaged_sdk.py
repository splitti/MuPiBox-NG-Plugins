#!/usr/bin/env python3
"""A package that loads the SDK must carry it: the box does not add it."""

import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import publish_catalog  # noqa: E402

sdk = (ROOT / "sdk/mupibox-sdk.js").read_bytes()
for slug, (_, builder, _) in publish_catalog.BUILDS.items():
    if builder:
        continue  # the build script adds it
    folder = ROOT / "examples" / slug
    page = (folder / "index.html").read_text(encoding="utf-8")
    if "mupibox-sdk.js" in page:
        assert (folder / "mupibox-sdk.js").is_file(), f"{slug}: mupibox-sdk.js missing"
        if slug in ("mupi-wled", "mupi-hoerbuecher", "mupi-tidal"):
            assert (folder / "mupibox-sdk.js").read_bytes() == sdk, f"{slug}: outdated SDK"
print("packaged SDK: OK")
