#!/usr/bin/env python3
"""Convert offline-cached Audiobookshelf items back into lightweight 15s stream stubs."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

CONFIG_PATH = Path("/etc/mupibox-ng/audiobookshelf.json")
SYNC_SCRIPT = Path("/usr/local/lib/mupibox-ng/audiobookshelf-sync.py")


def folder_size_mb(path: Path) -> float:
    total = sum(f.stat().st_size for f in path.rglob("*") if f.is_file())
    return total / (1024 * 1024)


def list_offline_albums(target_dir: Path) -> list[tuple[Path, dict, float]]:
    items: list[tuple[Path, dict, float]] = []
    if not target_dir.exists():
        return items
    for album_dir in sorted(target_dir.iterdir()):
        marker = album_dir / ".abs-sync.json"
        if album_dir.is_dir() and marker.exists():
            try:
                meta = json.loads(marker.read_text(encoding="utf-8"))
                if meta.get("mode") == "offline":
                    items.append((album_dir, meta, folder_size_mb(album_dir)))
            except Exception:
                continue
    return items


def evict_album(album_dir: Path, dry_run: bool = False) -> float:
    size_mb = folder_size_mb(album_dir)
    print(f"[EVICT] {album_dir.name} ({size_mb:.1f} MB)")
    if dry_run:
        return size_mb

    # Cover sichern, Rest entfernen; danach erzeugt audiobookshelf-sync.py direkt neue Stubs
    cover_backup: bytes | None = None
    cover_file = album_dir / "cover.jpg"
    if cover_file.exists():
        cover_backup = cover_file.read_bytes()

    shutil.rmtree(album_dir, ignore_errors=True)
    if cover_backup is not None:
        album_dir.mkdir(parents=True, exist_ok=True)
        (album_dir / "cover.jpg").write_bytes(cover_backup)
    return size_mb


def main() -> int:
    parser = argparse.ArgumentParser(description="Free SD space by reverting offline audiobooks back to stubs.")
    parser.add_argument("--list", action="store_true", help="List all currently offline-cached audiobooks")
    parser.add_argument("--match", type=str, default="", help="Evict offline albums matching substring (case-insensitive)")
    parser.add_argument("--all", action="store_true", help="Evict all offline-cached audiobooks")
    parser.add_argument(
        "--keep-free-gb",
        type=float,
        default=0.0,
        help="Automatically evict oldest offline albums until at least N GB are free on disk",
    )
    parser.add_argument("--dry-run", action="store_true", help="Show what would be evicted without deleting files")
    args = parser.parse_args()

    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    target_dir = Path(cfg.get("music_root", "/srv/mupibox/music")) / cfg.get("target_category", "Audiobookshelf")
    offline = list_offline_albums(target_dir)

    if args.list or (not args.match and not args.all and args.keep_free_gb <= 0):
        total_mb = sum(x[2] for x in offline)
        print(f"Offline cached audiobooks: {len(offline)} ({total_mb:.1f} MB total)")
        for album_dir, _, mb in offline:
            print(f"  - {album_dir.name} ({mb:.1f} MB)")
        return 0

    evicted = 0
    freed_mb = 0.0

    if args.keep_free_gb > 0:
        # Älteste Offline-Ordner zuerst freigeben, bis genug Speicher frei ist
        by_mtime = sorted(offline, key=lambda x: x[0].stat().st_mtime)
        for album_dir, _, _ in by_mtime:
            free_gb = shutil.disk_usage(target_dir).free / (1024 ** 3)
            if free_gb >= args.keep_free_gb:
                break
            freed_mb += evict_album(album_dir, dry_run=args.dry_run)
            evicted += 1
    else:
        needle = args.match.lower().strip()
        for album_dir, _, _ in offline:
            if args.all or (needle and needle in album_dir.name.lower()):
                freed_mb += evict_album(album_dir, dry_run=args.dry_run)
                evicted += 1

    print(f"Evicted: {evicted} audiobook(s), freed ~{freed_mb:.1f} MB.")

    if evicted > 0 and not args.dry_run:
        print("Re-creating stream stubs via audiobookshelf-sync.py...")
        subprocess.run([str(SYNC_SCRIPT)], check=False)
        subprocess.run(["chown", "-R", "mupibox:mupibox", str(target_dir)], check=False)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
