#!/usr/bin/env python3
"""Sync Audiobookshelf libraries into MuPiBox-NG local music folders using lightweight MP3 stubs."""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

DEFAULT_CONFIG_PATH = Path("/etc/mupibox-ng/audiobookshelf.json")
STUB_MP3_PATH = Path("/usr/local/lib/mupibox-ng/stream-stub.mp3")
INVALID_FS_CHARS = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def sanitize_name(value: str, fallback: str = "Unknown") -> str:
    cleaned = INVALID_FS_CHARS.sub("_", value or "").strip(" .")
    return cleaned[:140] if cleaned else fallback


class AudiobookshelfClient:
    def __init__(self, base_url: str, token: str, timeout: int = 20) -> None:
        self.base_url = base_url.rstrip("/")
        self.token = token.strip()
        self.timeout = timeout

    def _request(self, path: str) -> urllib.request.addinfourl:
        url = f"{self.base_url}{path}"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Accept": "application/json",
                "User-Agent": "MuPiBox-NG-Audiobookshelf-Sync/1.1",
            },
        )
        return urllib.request.urlopen(req, timeout=self.timeout)

    def get_json(self, path: str) -> dict[str, Any]:
        with self._request(path) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def download_to(self, path: str, dest: Path) -> None:
        tmp = dest.with_suffix(dest.suffix + ".tmp")
        with self._request(path) as resp:
            data = resp.read()
        tmp.write_bytes(data)
        tmp.replace(dest)

    def is_reachable(self, timeout: int = 3) -> bool:
        try:
            req = urllib.request.Request(
                f"{self.base_url}/api/libraries",
                headers={
                    "Authorization": f"Bearer {self.token}",
                    "Accept": "application/json",
                    "User-Agent": "MuPiBox-NG-Audiobookshelf-Sync/1.1",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return 200 <= resp.status < 300
        except Exception:
            return False

    def list_libraries(self) -> list[dict[str, Any]]:
        return self.get_json("/api/libraries").get("libraries", [])

    def list_library_items(self, library_id: str) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        page = 0
        limit = 100
        while True:
            query = urllib.parse.urlencode({"limit": limit, "page": page, "minified": 1})
            data = self.get_json(f"/api/libraries/{urllib.parse.quote(library_id)}/items?{query}")
            batch = data.get("results", [])
            items.extend(batch)
            if not batch or len(items) >= int(data.get("total", len(items))):
                break
            page += 1
        return items

    def get_item(self, item_id: str) -> dict[str, Any]:
        return self.get_json(f"/api/items/{urllib.parse.quote(item_id)}?expanded=1")

    def file_url(self, item_id: str, ino: str) -> str:
        token_q = urllib.parse.quote(self.token)
        return f"{self.base_url}/api/items/{urllib.parse.quote(item_id)}/file/{urllib.parse.quote(ino)}?token={token_q}"


def extract_metadata(item: dict[str, Any]) -> tuple[str, str, int]:
    media = item.get("media", {})
    meta = media.get("metadata", {})
    title = meta.get("title") or item.get("name") or item.get("id", "Audiobook")
    author = meta.get("authorName") or ""
    if not author:
        authors = meta.get("authors") or []
        if authors and isinstance(authors, list):
            author = ", ".join(a.get("name", "") for a in authors if isinstance(a, dict) and a.get("name"))
    updated_at = int(item.get("updatedAt") or 0)
    return sanitize_name(author, ""), sanitize_name(title, "Audiobook"), updated_at


def sync_item(
    client: AudiobookshelfClient,
    summary_item: dict[str, Any],
    target_root: Path,
    mode: str,
    dry_run: bool,
) -> bool:
    item_id = summary_item["id"]
    author, title, updated_at = extract_metadata(summary_item)
    folder_name = f"{author} - {title}" if author else title
    album_dir = target_root / folder_name
    marker_path = album_dir / ".abs-sync.json"

    if marker_path.exists():
        try:
            prev = json.loads(marker_path.read_text(encoding="utf-8"))
            # Bereits offline geladene Hörbücher nicht wieder durch Stubs überschreiben
            if prev.get("mode") == "offline" and prev.get("id") == item_id:
                return False
            if prev.get("id") == item_id and prev.get("updatedAt") == updated_at and prev.get("mode") == mode:
                return False
        except (OSError, json.JSONDecodeError):
            pass

    detail = client.get_item(item_id)
    media = detail.get("media", {})
    audio_files = sorted(
        media.get("audioFiles") or [],
        key=lambda f: (int(f.get("discNumber") or 0), int(f.get("trackNumber") or f.get("index") or 0)),
    )
    if not audio_files:
        return False

    print(f"[SYNC] ({mode}) {folder_name} ({len(audio_files)} tracks)")
    if dry_run:
        return True

    album_dir.mkdir(parents=True, exist_ok=True)
    for old_m3u in album_dir.glob("*.m3u"):
        old_m3u.unlink(missing_ok=True)

    cover_path = album_dir / "cover.jpg"
    if media.get("coverPath") and not cover_path.exists():
        try:
            client.download_to(f"/api/items/{urllib.parse.quote(item_id)}/cover", cover_path)
        except urllib.error.URLError:
            pass

    if mode == "offline":
        for idx, af in enumerate(audio_files, start=1):
            ino = str(af.get("ino") or "")
            if not ino:
                continue
            orig_name = Path(af.get("metadata", {}).get("filename") or f"track_{idx:03d}.mp3").name
            ext = Path(orig_name).suffix or ".mp3"
            stem = sanitize_name(Path(orig_name).stem, f"track_{idx:03d}")
            dest_track = album_dir / f"{idx:03d} - {stem}{ext}"
            if not dest_track.exists():
                client.download_to(f"/api/items/{urllib.parse.quote(item_id)}/file/{urllib.parse.quote(ino)}", dest_track)
        (album_dir / ".stream-urls.json").unlink(missing_ok=True)
    else:
        stream_entries: list[dict[str, str]] = []
        for idx, af in enumerate(audio_files, start=1):
            ino = str(af.get("ino") or "")
            if not ino:
                continue
            orig_name = Path(af.get("metadata", {}).get("filename") or f"track_{idx:03d}.mp3").name
            orig_ext = Path(orig_name).suffix or ".mp3"
            stem = sanitize_name(Path(orig_name).stem, f"track_{idx:03d}")
            stub_file = album_dir / f"{idx:03d} - {stem}.mp3"
            real_file = album_dir / f"{idx:03d} - {stem}{orig_ext}"
            if not stub_file.exists() and STUB_MP3_PATH.exists():
                shutil.copyfile(STUB_MP3_PATH, stub_file)
            stream_entries.append({
                "index": idx,
                "stub": stub_file.name,
                "target": real_file.name,
                "url": client.file_url(item_id, ino),
            })
        (album_dir / ".stream-urls.json").write_text(
            json.dumps({"id": item_id, "title": folder_name, "tracks": stream_entries}, indent=2),
            encoding="utf-8",
        )

    marker_path.write_text(
        json.dumps({"id": item_id, "updatedAt": updated_at, "mode": mode, "title": folder_name}, indent=2),
        encoding="utf-8",
    )
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Audiobookshelf libraries into MuPiBox-NG.")
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG_PATH)
    parser.add_argument("--mode", choices=["stream", "offline"])
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    cfg = json.loads(args.config.read_text(encoding="utf-8"))
    mode = args.mode or cfg.get("mode", "stream")
    target_dir = Path(cfg.get("music_root", "/srv/mupibox/music")) / sanitize_name(
        cfg.get("target_category", "Audiobookshelf"), "Audiobookshelf"
    )
    target_dir.mkdir(parents=True, exist_ok=True)

    client = AudiobookshelfClient(cfg["server_url"], cfg["api_token"])
    if not client.is_reachable(timeout=3):
        print(f"[SKIP] Audiobookshelf server unreachable ({cfg['server_url']}) - keeping existing library state.")
        return 0
    libraries = [lib for lib in client.list_libraries() if lib.get("mediaType") == "book"]
    configured_ids = set(cfg.get("library_ids") or [])
    if configured_ids:
        libraries = [lib for lib in libraries if lib.get("id") in configured_ids]

    seen_folders: set[str] = set()
    active_ids: set[str] = set()
    changed = 0
    for lib in libraries:
        for item in client.list_library_items(lib["id"]):
            active_ids.add(item["id"])
            author, title, _ = extract_metadata(item)
            folder_key = f"{author} - {title}" if author else title
            if folder_key in seen_folders:
                continue
            seen_folders.add(folder_key)
            if sync_item(client, item, target_dir, mode=mode, dry_run=args.dry_run):
                changed += 1

    removed = 0
    if cfg.get("prune_removed", True):
        for album_dir in target_dir.iterdir():
            marker = album_dir / ".abs-sync.json"
            if album_dir.is_dir() and marker.exists():
                try:
                    meta = json.loads(marker.read_text(encoding="utf-8"))
                    item_id = meta.get("id")
                    if item_id and item_id not in active_ids and meta.get("mode") != "offline" and not meta.get("downloading"):
                        print(f"[PRUNE] Removing revoked/deleted item: {album_dir.name}")
                        if not args.dry_run:
                            shutil.rmtree(album_dir, ignore_errors=True)
                        removed += 1
                except Exception:
                    pass

    print(f"Done. Updated items: {changed}, Removed items: {removed}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
