#!/usr/bin/env python3
"""Build and publish only explicitly curated apps from the merged main tree."""
import argparse
import datetime as dt
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from mupiapp import pack, validate_package

ROOT = Path(__file__).resolve().parents[1]
REPO = "splitti/MuPiBox-NG-Plugins"
# integration-apps holds what needs NG 1.2.0; no older release reads it.
FEEDS = ("apps", "first-party-apps", "capability-apps", "integration-apps")
REVIEWED_FEEDS = ("capability-apps", "integration-apps")
# Explicit enrollment prevents demos and unreviewed prototypes entering the store.
# slug: (asset, build script, optional compatibility feed)
BUILDS = {
    "tic-tac-toe": ("mupi-kreuz-kreis", "build_example.py", None),
    "four-in-a-row": ("four-in-a-row", "build_four_in_a_row.py", None),
    "crumbworm": ("crumbworm", "build_crumbworm.py", None),
    "chess": ("mupi-chess", "build_chess.py", None),
    "klang-memory": ("klang-memory", "build_klang_memory.py", None),
    "webcam-preview": ("webcam-preview", "build_webcam_example.py", None),
    "fotospass": ("fotospass", None, "capability-apps"),
    "Buecherkiste": ("buecherkiste", None, "capability-apps"),
    "mupi-beatbox": ("mupi-beatbox", "build_community_suite.py", None),
    "mupi-soundquiz": ("mupi-soundquiz", "build_community_suite.py", None),
    "mupi-rhythm": ("mupi-rhythm", "build_community_suite.py", None),
    "mupi-muehle": ("mupi-muehle", "build_community_suite.py", None),
    "mupi-reversi": ("mupi-reversi", "build_community_suite.py", None),
    "mupi-dame": ("mupi-dame", "build_community_suite.py", None),
    "mupi-wuerfelrennen": ("mupi-wuerfelrennen", "build_mupi_wuerfelrennen.py", None),
    "mupi-hnefatafl": ("mupi-hnefatafl", "build_community_suite.py", None),
    "mupi-klavier": ("mupi-klavier", "build_mupi_klavier.py", None),
    "mupi-wasserschlacht": ("mupi-wasserschlacht", "build_wasserschlacht.py", None),
    "funny-mupi": ("funny-mupi", "build_funny_mupi.py", None),
    "mupi-weather": ("mupi-weather", None, "capability-apps"),
    "mupi-run-native": ("mupi-run-native", "package_mupi_run_scene.py", None),
    "countdown": ("wie-lange-noch", None, "capability-apps"),
    "cover-memory": ("cover-memory", "build_cover_memory.py", "first-party-apps"),
    "mupi-malbuch": ("mupi-malbuch", "build_malbuch.py", "first-party-apps"),
    "usb-cd-player": ("usb-cd-player", None, "capability-apps"),
    "five-buttons": ("phoniebox-emulator", None, "capability-apps"),
    "mupi-wled": ("mupi-licht", None, "integration-apps"),
    "mupi-hoerbuecher": ("mupi-hoerbuecher", None, "integration-apps"),
    "mupi-homeassistant": ("mupi-homeassistant", None, "integration-apps"),
    "mupi-links": ("mupi-links", None, "integration-apps"),
    "mupi-tidal": ("mupi-tidal", None, "integration-apps"),
    # Timers and football are unknown to Stable 1.1.1, so not in an older feed.
    "mupi-wochenplan": ("mupi-wochenplan", None, "integration-apps"),
    "mupi-football": ("mupi-football", None, "integration-apps"),
    "mupi-escape": ("mupi-escape", None, None),
    "mupi-mathe-mission": ("mupi-mathe-mission", None, None),
    "mupi-rechenspass": ("mupi-rechenspass", None, None),
    "mupi-party": ("mupi-party", None, "capability-apps"),
}
# These examples are intentionally not official installable catalog entries.
EXCLUDED = {
    "admin-audio-recording-demo", "admin-settings-demo", "photo-library-demo",
    "qtquick-scene-demo", "mupi-run", "statusbar-demo",
}
BASE_PERMISSIONS = {"storage", "controller", "audio", "camera", "photo-save", "shared-assets"}
CAPABILITIES = {
    "community.mupi-weather": {"weather", "storage", "audio"},
    "community.countdown": {"storage", "shared-assets", "audio", "media-library-control", "playback-control"},
    "community.usb-cd-player": {"optical-media"},
    "community.fotospass": {"camera","photo-save","shared-assets","photo-import","storage"},
    "community.buecherkiste": {"shared-assets","audio","storage","media-library","media-library-control","playback-control"},
    "community.five-buttons": {"storage","playback-control"},
    "community.wled": {"wled"},
    "community.audiobookshelf": {"audiobookshelf","playback-control"},
    "community.mupi-homeassistant": {"controller","homeassistant"},
    "community.mupi-links": {"links"},
    "community.tidal": {"tidal","playback-control"},
    "community.mupi-wochenplan": {"storage","audio","shared-assets","timers"},
    "community.mupi-football": {"football","storage"},
    "community.mupi-party": {"storage", "audio", "shared-assets", "controller", "media-library-control", "playback", "playback-control"},
}
# Reviewed permissions for new packages; published older feed entries stay immutable.
PUBLICATION_CAPABILITIES = {**CAPABILITIES,
    "community.countdown": {"storage", "shared-assets", "audio", "media-library-control", "playback-control", "playback"},
    "community.five-buttons": {"storage", "playback-control", "media-library-control"},
    "community.mupi-party": {"storage", "audio", "shared-assets", "controller", "media-library-control", "playback", "playback-control"},
}

# The oldest MuPiBox NG release an app runs on, where it matters. It has to match
# requires.ng in the manifest; the older catalog files cannot carry it.
MIN_NG = {
    "community.wled": "1.2.0",
    "community.audiobookshelf": "1.2.0",
    "community.mupi-links": "1.2.0",
    "community.tidal": "1.2.0",
    "community.mupi-wochenplan": "1.2.0",
    "community.mupi-football": "1.2.1",
}

def run(*args, **kwargs):
    return subprocess.run(args, cwd=ROOT, check=True, text=True, **kwargs)
def output(*args):
    return run(*args, stdout=subprocess.PIPE).stdout.strip()
def load(path):
    return json.loads(path.read_text(encoding="utf-8"))
def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
def version(v):
    match = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?", v)
    if not match:
        raise ValueError(f"Unsupported version: {v}")
    pre = match[4]
    return (*map(int, match.groups()[:3]), pre is None,
            tuple((0, int(x)) if x.isdigit() else (1, x) for x in pre.split(".")) if pre else ())
# Groups that only the new catalog knows; older releases drop an unknown group.
STORE_GROUPS = {"community.wled": ["smart-home"], "community.mupi-homeassistant": ["smart-home"]}

def store_feed(feeds, dates):
    """The one catalog for NG 1.2.0 and later: the newest entry of every app."""
    latest = {}
    for data in feeds.values():
        for entry in data["apps"]:
            old = latest.get(entry["id"])
            if old is None or version(entry["version"]) > version(old["version"]):
                latest[entry["id"]] = entry
    apps = []
    for app, entry in sorted(latest.items()):
        merged = {**entry, **dates["apps"].get(app, {})}
        if app in STORE_GROUPS:
            merged["storeCategories"] = STORE_GROUPS[app]
        if app in MIN_NG:
            merged["minNg"] = MIN_NG[app]
        apps.append(merged)
    return {"schema": 2, "apps": apps}
def plan(feeds):
    examples = {p.parent.name for p in (ROOT/"examples").glob("*/manifest.json")}
    if examples != set(BUILDS) | EXCLUDED or set(BUILDS) & EXCLUDED:
        raise ValueError(f"Classify every app for publication: {examples ^ (set(BUILDS) | EXCLUDED)}")
    latest = {}
    for feed, data in feeds.items():
        for entry in data["apps"]:
            if entry["id"] not in latest or version(entry["version"]) > version(latest[entry["id"]][1]["version"]):
                latest[entry["id"]] = (feed, entry)
    candidates = []
    for slug, (asset, builder, dest) in BUILDS.items():
        manifest = load(ROOT/"examples"/slug/"manifest.json")
        current = latest.get(manifest["id"])
        if current and version(manifest["version"]) <= version(current[1]["version"]):
            continue
        if manifest.get("requires", {}).get("ng") != MIN_NG.get(manifest["id"]):
            raise ValueError(f"requires.ng and MIN_NG differ: {slug}")
        dest = dest or (current[0] if current else "apps")
        perms = set(manifest["permissions"])
        if dest == "apps" and not perms <= BASE_PERMISSIONS:
            raise ValueError(f"New permissions require compatible catalog: {slug}")
        if dest in REVIEWED_FEEDS and perms != PUBLICATION_CAPABILITIES.get(manifest["id"]):
            raise ValueError(f"Unreviewed capability set: {slug}")
        candidates.append((slug, asset, builder, dest, manifest, current[1] if current else {}))
    return candidates

def build(candidates, target):
    built = set()
    for slug, asset, builder, dest, manifest, old in candidates:
        target_file = target/(asset+".mupiapp")
        if builder:
            if builder not in built:
                if builder == "package_mupi_run_scene.py":
                    run(sys.executable, "tools/build_mupi_run_native.py")
                run(sys.executable, "tools/"+builder)
                built.add(builder)
            folder = ROOT/"dist"
            if builder == "build_community_suite.py":
                folder /= "community-preview"
            import shutil
            shutil.copyfile(folder/target_file.name, target_file)
        else:
            # Repository documentation must never enter a host-installable ZIP.
            excludes = [p.relative_to(ROOT/"examples"/slug).as_posix()
                        for p in (ROOT/"examples"/slug).rglob("*.md")]
            if slug == "usb-cd-player":
                excludes += ["cover-art.svg"]
            pack(ROOT/"examples"/slug, target_file, excluded=excludes)
        actual = validate_package(target_file)
        for key in ("id","version","name","permissions"):
            if actual[key] != manifest[key]:
                raise ValueError(f"Package mismatch: {slug}: {key}")
        with __import__("zipfile").ZipFile(target_file) as archive:
            if archive.testzip() is not None:
                raise ValueError(f"Damaged ZIP: {slug}")
        print(f"Built {manifest['id']} {manifest['version']}", flush=True)

def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()
def publish(candidates, target, tag, commit, feeds):
    if output("git","ls-remote","origin","refs/heads/main").split()[0] != commit:
        raise SystemExit("main changed; rerun against the latest main")
    # Verify packages locally before requesting any write.
    packages = {}
    for slug, asset, builder, dest, manifest, old in candidates:
        file = target/(asset+".mupiapp")
        m = validate_package(file)
        for key in ("id","version","name","permissions"):
            if m[key] != manifest[key]:
                raise ValueError(f"Package mismatch: {asset}: {key}")
        packages[file.name] = (file, m, sha(file))
    exists = subprocess.run(["gh","release","view",tag,"-R",REPO],
                            stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode == 0
    if not exists:
        run("gh","release","create",tag,*[str(v[0]) for v in packages.values()],
            "-R",REPO,"--target",commit,"--draft","--prerelease","--title","Community Apps "+tag,
            "--notes","Reviewed main commit: "+commit)
    # Draft releases may not resolve through the public tag endpoint.
    # Resolve their authenticated numeric release ID through gh first.
    api_url = json.loads(output("gh","release","view",tag,"-R",REPO,"--json","apiUrl"))["apiUrl"]
    match = re.fullmatch(r"https://api\.github\.com/repos/"+re.escape(REPO)+r"/releases/(\d+)",api_url)
    if not match:
        raise ValueError("Unexpected GitHub release URL")
    release_path = f"repos/{REPO}/releases/{match[1]}"
    def verified_release():
        release = json.loads(output("gh","api",release_path))
        if release["tag_name"] != tag:
            raise ValueError("Release tag mismatch")
        if release["target_commitish"] != commit:
            raise ValueError("Release points at a different commit")
        assets = {asset["name"]:asset for asset in release["assets"]}
        if set(assets) != set(packages):
            raise ValueError("Release asset set differs from build")
        for name,(file,m,digest) in packages.items():
            remote = assets[name]
            if remote["state"] != "uploaded" or remote["size"] != file.stat().st_size or remote.get("digest") != "sha256:"+digest:
                raise ValueError(f"GitHub asset digest or size mismatch: {name}")
        return release
    release = verified_release()
    if release["draft"]:
        run("gh","release","edit",tag,"-R",REPO,"--draft=false")
    if verified_release()["draft"]:
        raise ValueError("Release is not public")
    dates_path = ROOT/"catalog/app-dates.json"
    dates = load(dates_path)
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for slug, asset, builder, dest, manifest, old in candidates:
        name = asset+".mupiapp"
        file,m,digest = packages[name]
        entry = {k:m[k] for k in ("id","name","version","permissions")}
        entry.update(description=m.get("description",old.get("description","")),
                     category=m.get("category",old.get("category","other")),
                     author=m.get("author",old.get("author","MuPiBox Community")),
                     releaseTag=tag,asset=name,sha256=digest)
        icon = m.get("cover",m.get("icon",""))
        if re.fullmatch(r"[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+){0,3}\.(?:png|jpg|jpeg|webp)",icon):
            for prefix in ("", "web/"):
                path = ROOT/"examples"/slug/(prefix+icon)
                if path.is_file():
                    entry["icon"] = path.relative_to(ROOT).as_posix()
                    break
        apps = feeds[dest]["apps"]
        pos = next((i for i,a in enumerate(apps) if a["id"]==m["id"]),None)
        if pos is None:
            apps.append(entry)
        else:
            apps[pos] = entry
        # An app may already have an entry with its store categories only.
        known = dates["apps"].setdefault(m["id"],{})
        if not old:
            known.setdefault("publishedAt",now)
        known["updatedAt"] = now
        if dest in REVIEWED_FEEDS:
            # Store groups stay in app-dates.json only.
            entry.update({k:v for k,v in dates["apps"][m["id"]].items() if k != "storeCategories"})
    for feed,data in feeds.items():
        save(ROOT/"catalog"/(feed+".json"),data)
    save(dates_path,dates)
    save(ROOT/"catalog/store-v2.json",store_feed(feeds,dates))
def check_pr(base):
    """Require a version bump for changed curated app runtime files."""
    if not re.fullmatch(r"[0-9a-f]{40}",base):
        raise ValueError("Expected immutable base commit")
    changed=output("git","diff","--name-only",base,"HEAD").splitlines()
    for slug in BUILDS:
        prefix=f"examples/{slug}/"
        paths=[name[len(prefix):] for name in changed if name.startswith(prefix)]
        runtime=[name for name in paths if not (
            name.endswith((".md",".txt")) or name.startswith(("screenshots/","docs/"))
            or Path(name).name.startswith("screenshot-") or name=="mupibox-sdk.js")]
        if not runtime:
            continue
        manifest=load(ROOT/"examples"/slug/"manifest.json")
        prev=subprocess.run(["git","show",f"{base}:{prefix}manifest.json"],
                            cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
        if prev.returncode==0 and version(manifest["version"])<=version(json.loads(prev.stdout)["version"]):
            raise ValueError(f"{slug}: bump manifest version for runtime changes")
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--publish",action="store_true")
    parser.add_argument("--check-pr",metavar="BASE_SHA")
    parser.add_argument("--needs-release",action="store_true")
    parser.add_argument("--store-feed",action="store_true",help="rewrite catalog/store-v2.json from the other catalog files")
    parser.add_argument("--tag")
    parser.add_argument("--packages",type=Path,default=ROOT/"dist/catalog-publish")
    parser.add_argument("--use-built",action="store_true")
    args = parser.parse_args()
    feeds = {f:load(ROOT/"catalog"/(f+".json")) for f in FEEDS}
    if args.store_feed:
        save(ROOT/"catalog/store-v2.json",store_feed(feeds,load(ROOT/"catalog/app-dates.json")))
        return
    candidates = plan(feeds)
    if args.needs_release:
        print("true" if candidates else "false")
        return
    if args.check_pr:
        check_pr(args.check_pr)
        return
    for slug,asset,builder,dest,m,old in candidates:
        print(f"{m['id']}: {old.get('version','NEW')} -> {m['version']} ({dest})",flush=True)
    if not candidates:
        return
    args.packages = args.packages.resolve()
    args.packages.mkdir(parents=True,exist_ok=True)
    if not args.use_built:
        build(candidates,args.packages)
    if args.publish:
        if not args.tag or not re.fullmatch(r"v0\.1\.0-preview\.\d+",args.tag):
            raise ValueError("A unique official preview release tag is required")
        publish(candidates,args.packages,args.tag,output("git","rev-parse","HEAD"),feeds)
if __name__ == "__main__":
    main()
