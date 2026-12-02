#!/usr/bin/env python3
"""Seamless on-demand offline caching for Audiobookshelf stub albums in MuPiBox-NG."""

from __future__ import annotations

import glob
import json
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from typing import Any

CONFIG_PATH = Path("/etc/mupibox-ng/audiobookshelf.json")
STATE_API = "http://127.0.0.1:8090/api/library/player-state"
POLL_SECONDS = 0.5
ACTIVE_DOWNLOADS: set[str] = set()


def get_json(url: str) -> dict[str, Any] | None:
    try:
        with urllib.request.urlopen(url, timeout=2) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception:
        return None


def mpv_reload_current_if_stub(current_file: Path) -> bool:
    """Ersetzt die laufende Datei in mpv nur dann, wenn mpv gerade noch den 15s-Stub abspielt."""
    sockets = sorted(glob.glob("/tmp/mupibox-mpv-*/ipc"))
    if not sockets or not current_file.exists():
        return False
    for sock_path in sockets:
        try:
            with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
                s.settimeout(1.5)
                s.connect(sock_path)
                s.sendall(b'{"command":["get_property","duration"]}\n')
                raw = s.recv(1024).decode("utf-8", "ignore")
                # Nur neu laden, wenn mpv noch die ~15s Stub-Dauer meldet
                if '"data":15.' in raw or '"data":14.' in raw or '"data":15,' in raw:
                    cmd = json.dumps({"command": ["loadfile", str(current_file), "replace"]}).encode("utf-8") + b"\n"
                    s.sendall(cmd)
                    s.sendall(b'{"command":["set_property","pause",false]}\n')
                    return True
        except OSError:
            continue
    return False


def find_active_stub_album(target_dir: Path) -> Path | None:
    if not target_dir.exists():
        return None
    state = get_json(STATE_API)
    if not state:
        return None
    pb = state.get("playback") or {}
    if pb.get("state") != "playing":
        return None
    album_name = (pb.get("album") or "").strip()
    if album_name:
        cand = target_dir / album_name
        if cand.is_dir() and (cand / ".stream-urls.json").exists():
            return cand
    return None


def cache_album(album_dir: Path) -> bool:
    key = str(album_dir)
    if key in ACTIVE_DOWNLOADS:
        return False

    urls_file = album_dir / ".stream-urls.json"
    marker = album_dir / ".abs-sync.json"
    if not urls_file.exists():
        return False

    ACTIVE_DOWNLOADS.add(key)
    try:
        meta: dict[str, Any] = {}
        if marker.exists():
            try:
                meta = json.loads(marker.read_text(encoding="utf-8"))
            except Exception:
                meta = {}

        spec = json.loads(urls_file.read_text(encoding="utf-8"))
        tracks = spec.get("tracks") or []
        if not tracks:
            return False

        print(f"[ON-DEMAND] Start caching: {album_dir.name} ({len(tracks)} tracks)", flush=True)

        for idx, tr in enumerate(tracks):
            stub_path = album_dir / tr["stub"]
            target_path = album_dir / tr["target"]
            tmp_path = target_path.with_suffix(target_path.suffix + ".tmp")

            with urllib.request.urlopen(tr["url"], timeout=120) as resp, tmp_path.open("wb") as out:
                while True:
                    chunk = resp.read(1024 * 256)
                    if not chunk:
                        break
                    out.write(chunk)

            tmp_path.replace(target_path)
            if stub_path != target_path and stub_path.exists():
                stub_path.unlink(missing_ok=True)
            subprocess.run(["chown", "mupibox:mupibox", str(target_path)], check=False)

            if idx == 0:
                print(f"[ON-DEMAND] Track 1 bereit: {target_path.name}", flush=True)
                if mpv_reload_current_if_stub(target_path):
                    print(f"[ON-DEMAND] Track 1 direkt im laufenden Player gestartet.", flush=True)

        urls_file.unlink(missing_ok=True)
        meta["id"] = spec.get("id", meta.get("id", ""))
        meta["title"] = spec.get("title", album_dir.name)
        meta["mode"] = "offline"
        meta.pop("downloading", None)
        marker.write_text(json.dumps(meta, indent=2), encoding="utf-8")
        subprocess.run(["chown", "mupibox:mupibox", str(marker)], check=False)
        print(f"[ON-DEMAND] Offline-Cache fertig: {album_dir.name}", flush=True)
        return True
    except Exception as exc:
        print(f"[ON-DEMAND] Fehler bei {album_dir.name}: {exc}", flush=True)
        return False
    finally:
        ACTIVE_DOWNLOADS.discard(key)


def main() -> int:
    print("[ON-DEMAND] Daemon gestartet und bereit.", flush=True)
    while True:
        try:
            if CONFIG_PATH.exists():
                cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
                if cfg.get("cache_on_play", True):
                    target_dir = Path(cfg.get("music_root", "/srv/mupibox/music")) / cfg.get("target_category", "Audiobookshelf")
                    album_dir = find_active_stub_album(target_dir)
                    if album_dir:
                        cache_album(album_dir)
        except Exception as exc:
            print(f"[ON-DEMAND] Loop-Fehler: {exc}", flush=True)
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    raise SystemExit(main())
