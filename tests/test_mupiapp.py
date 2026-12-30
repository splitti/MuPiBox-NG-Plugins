"""Packaging and adversarial input tests; no external dependencies."""

import io
import json
import stat
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from mupiapp import PackageError, checked_path, pack, validate_manifest, validate_package


class PackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "app"
        self.source.mkdir()
        self.manifest = {
            "apiVersion": "1", "id": "community.testapp", "name": "Test App",
            "version": "0.1.0", "runtime": "web", "entry": "index.html", "permissions": []
        }
        (self.source / "manifest.json").write_text(json.dumps(self.manifest))
        (self.source / "index.html").write_text("<!doctype html><title>test</title>")
        self.output = self.root / "test.mupiapp"

    def test_pack_and_validate(self):
        result = pack(self.source, self.output)
        self.assertEqual(result["id"], "community.testapp")
        self.assertEqual(validate_package(self.output), result)

    def test_pack_is_reproducible(self):
        pack(self.source, self.output)
        a = self.output.read_bytes()
        pack(self.source, self.output)
        self.assertEqual(a, self.output.read_bytes())

    def test_native_qtquick_scene_package(self):
        scene = {
            "sceneVersion": 1, "background": "#112233", "elements": [
                {"type": "text", "x": 10, "y": 10, "width": 250,
                 "height": 44, "text": "Native Qt Quick!"},
                {"type": "button", "x": 50, "y": 100, "width": 200,
                 "height": 70, "text": "Collect", "action": "increment"}
            ]
        }
        self.manifest.update(runtime="qtquick-scene", entry="scene.json")
        (self.source / 'index.html').unlink()
        (self.source / 'manifest.json').write_text(json.dumps(self.manifest))
        (self.source / 'scene.json').write_text(json.dumps(scene))
        built = pack(self.source, self.output)
        self.assertEqual(built['runtime'], 'qtquick-scene')
        scene['elements'][1]['action'] = 'exec'
        (self.source / 'scene.json').write_text(json.dumps(scene))
        with self.assertRaisesRegex(PackageError, 'action'):
            pack(self.source, self.output)
        scene['elements'][1]['action'] = 'increment'
        (self.source / 'scene.json').write_text(json.dumps(scene))
        (self.source / 'danger.js').write_text('Qt.quit()')
        with self.assertRaisesRegex(PackageError, 'executable'):
            pack(self.source, self.output)

    def test_native_sdk_permissions_and_actions(self):
        from mupiapp import validate_qt_scene
        scene = {"sceneVersion":1,"background":"#102539","elements":[
            {"type":"button","x":20,"y":30,"width":190,"height":70,
             "text":"Sound","action":"playSample","asset":"assets/hit.wav"}]}
        raw=json.dumps(scene).encode()
        assets={"assets/hit.wav","scene.json"}
        with self.assertRaises(PackageError):
            validate_qt_scene(raw,assets,[])
        self.assertEqual(validate_qt_scene(raw,assets,["audio"])["sceneVersion"],1)
        scene["elements"][0]["fontSize"]=True
        with self.assertRaises(PackageError):
            validate_qt_scene(json.dumps(scene).encode(),assets,["audio"])
        del scene["elements"][0]["fontSize"]
        scene["elements"][0]["action"]="system.exec"
        with self.assertRaises(PackageError):
            validate_qt_scene(json.dumps(scene).encode(),assets,["audio"])
        self.manifest.update(runtime="qtquick-scene",entry="scene.json",
                             permissions=["storage","audio","controller"])
        self.assertEqual(validate_manifest(self.manifest,assets)["runtime"],"qtquick-scene")
        self.manifest["permissions"].append("camera")
        with self.assertRaisesRegex(PackageError,"only scoped"):
            validate_manifest(self.manifest,assets)

    def test_runner_rollback_controls(self):
        from mupiapp import validate_qt_scene
        layout = Path(__file__).resolve().parents[1] / "tools/runner-art-v1.json"
        assets = set(json.loads(layout.read_text()))
        assets.update(f"assets/audio/{name}.wav" for name in ("music", "jump", "slide", "collect"))
        scene = {"sceneVersion": 1, "engine": "mupi-run-v1", "background": "#112233", "elements": []}

        def validate():
            return validate_qt_scene(json.dumps(scene).encode(), assets, ["audio", "controller", "storage"],
                                     "community.mupi-run-native")

        validate()  # Existing 0.1.0 packages remain valid.
        button = {"type": "button", "x": 20, "y": 100, "width": 200, "height": 70,
                  "text": "Zurück", "action": "exit"}
        scene["elements"] = [button]
        validate()
        for action in ("increment", "saveScore"):
            with self.subTest(action=action):
                button["action"] = action
                with self.assertRaisesRegex(PackageError, "only text and exit"):
                    validate()

    def test_native_example_roundtrip(self):
        example = Path(__file__).resolve().parents[1] / 'examples' / 'qtquick-scene-demo'
        manifest = pack(example, self.output, excluded=['README.md'])
        self.assertEqual(manifest['runtime'], 'qtquick-scene')
        self.assertEqual(manifest['id'], 'community.qtquick-scene-demo')

    def test_readme_requires_explicit_exclusion_from_release_package(self):
        (self.source / "README.md").write_text("Source documentation only")
        with self.assertRaisesRegex(PackageError, "unsupported file type"):
            pack(self.source, self.output)
        result = pack(self.source, self.output, excluded=["README.md"])
        self.assertEqual(result["id"], "community.testapp")
        with zipfile.ZipFile(self.output) as archive:
            self.assertNotIn("README.md", archive.namelist())

    def test_downloaded_archive_with_readme_is_rejected_by_host_contract(self):
        with zipfile.ZipFile(self.output, "w") as archive:
            archive.writestr("manifest.json", json.dumps(self.manifest))
            archive.writestr("index.html", "ok")
            archive.writestr("README.md", "source only")
        with self.assertRaisesRegex(PackageError, "unsupported file type"):
            validate_package(self.output)

    def test_rejects_traversal(self):
        for name in ("../etc/passwd", "/root/.ssh/id_rsa", "a/../b", r"a\b", "a//b", "./index.html"):
            with self.subTest(name=name), self.assertRaises(PackageError):
                checked_path(name)

    def test_missing_entry(self):
        self.manifest["entry"] = "missing.html"
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_rejects_unknown_permissions(self):
        self.manifest["permissions"] = ["filesystem"]
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_new_sdk_permissions_pack_and_validate(self):
        self.manifest['permissions'] = ['device-status', 'playback', 'playback-control', 'media-library', 'media-library-control', 'photo-import']
        self.assertEqual(validate_manifest(self.manifest, {'index.html'})['permissions'], self.manifest['permissions'])
        (self.source / 'manifest.json').write_text(json.dumps(self.manifest))
        pack(self.source, self.output)
        self.assertEqual(validate_package(self.output)['permissions'], self.manifest['permissions'])

    def test_photo_permission_is_explicit_and_supported(self):
        self.manifest["permissions"] = ["camera", "photo-save"]
        validated = validate_manifest(self.manifest, {"index.html"})
        self.assertEqual(validated["permissions"], ["camera", "photo-save"])
        self.manifest["permissions"] = ["photo-save", "photo-save"]
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_presentation_defaults_and_gallery_are_packable(self):
        self.manifest["category"] = "creative"
        self.manifest["permissions"] = ["photo-save"]
        self.manifest["display"] = {
            "orientation": "landscape", "minWidth": 800, "minHeight": 480,
            "showBackButton": False, "showSystemInfo": False,
            "fullScreen": True, "background": "app"
        }
        self.manifest["galleryDirectories"] = [
            {"path": "photos", "name": "My photos"},
            {"path": "photos/portraits"}
        ]
        (self.source / "manifest.json").write_text(json.dumps(self.manifest))
        result = pack(self.source, self.output)
        self.assertEqual(result["category"], "creative")
        self.assertFalse(validate_package(self.output)["display"]["showBackButton"])

    def test_store_category_is_optional_and_independent_of_menu_category(self):
        self.assertNotIn("storeCategory", validate_manifest(self.manifest, {"index.html"}))
        self.manifest.update(category="tools", storeCategory="information")
        (self.source / "manifest.json").write_text(json.dumps(self.manifest))
        pack(self.source, self.output)
        result = validate_package(self.output)
        self.assertEqual(result["category"], "tools")
        self.assertEqual(result["storeCategory"], "information")

    def test_invalid_store_categories_are_rejected(self):
        for value in ("", "unknown", None, ["information"]):
            with self.subTest(value=value):
                self.manifest["storeCategory"] = value
                with self.assertRaisesRegex(PackageError, "invalid app store category"):
                    validate_manifest(self.manifest, {"index.html"})

    def test_integrations_and_required_release(self):
        base = {"apiVersion": "1", "id": "community.lamp", "name": "Lamp", "version": "1.0.0",
                "runtime": "web", "entry": "index.html", "permissions": ["wled"]}
        light = {"point": "smart-home", "use": "wled"}
        validate_manifest({**base, "requires": {"ng": "1.2.0"}, "integrations": [light]}, {"index.html"})
        for bad in ({"requires": {"ng": "1.2"}}, {"requires": {"ng": "1.2.0-test.1"}}, {"requires": {}}, {"requires": "1.2.0"},
                    {"integrations": []}, {"integrations": [light, light]}, {"integrations": ["wled"]},
                    {"integrations": [{"point": "provider", "use": "wled"}]}, {"integrations": [{"point": "smart-home", "use": ["wled"]}]},
                    {"integrations": [{"point": "provider", "use": "audiobookshelf"}]}, {"integrations": [{**light, "url": "http://x"}]}):
            with self.assertRaises(PackageError, msg=str(bad)):
                validate_manifest({**base, **bad}, {"index.html"})

    def test_optional_raster_cover_is_packaged_and_validated(self):
        self.manifest["cover"] = "assets/cover.png"
        (self.source / "assets").mkdir()
        (self.source / "assets" / "cover.png").write_bytes(b"raster-cover")
        (self.source / "manifest.json").write_text(json.dumps(self.manifest))
        installed = pack(self.source, self.output)
        self.assertEqual(installed["cover"], "assets/cover.png")
        self.assertEqual(validate_package(self.output)["cover"], "assets/cover.png")

        for invalid in ("../outside.png", "/root/secret.jpg", "assets/missing.png",
                        "assets/icon.svg", "index.html", "assets/script.js"):
            with self.subTest(filename=invalid):
                self.manifest["cover"] = invalid
                with self.assertRaises(PackageError):
                    validate_manifest(self.manifest, {"index.html", "assets/cover.png"})
        self.manifest.pop("cover")
        validate_manifest(self.manifest, {"index.html"})

    def test_presentation_without_orientation(self):
        self.manifest["display"] = {"showBackButton": False, "showSystemInfo": True}
        result = validate_manifest(self.manifest, {"index.html"})
        self.assertFalse(result["display"]["showBackButton"])

    def test_rejects_invalid_presentation_flags(self):
        self.manifest["display"] = {"orientation": "landscape"}
        for key, bad in (
            ("showBackButton", "false"), ("showSystemInfo", 1),
            ("fullScreen", None), ("background", "https://example.com"),
        ):
            with self.subTest(key=key, bad=bad):
                self.manifest["display"][key] = bad
                with self.assertRaises(PackageError):
                    validate_manifest(self.manifest, {"index.html"})
                del self.manifest["display"][key]
        self.manifest["category"] = "admin"
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_explicit_shared_assets_permission_supported(self):
        self.manifest["permissions"] = ["shared-assets"]
        result = validate_manifest(self.manifest, {"index.html"})
        self.assertEqual(result["permissions"], ["shared-assets"])
        self.manifest["permissions"] = ["shared-assets", "shared-assets"]
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_shared_directories_validate_and_reject_overlap(self):
        self.manifest["permissions"] = ["shared-assets"]
        self.manifest["sharedDirectories"] = ["books", "accessoires/baerte"]
        self.assertEqual(validate_manifest(self.manifest, {"index.html"})["sharedDirectories"], ["books", "accessoires/baerte"])
        (self.source / "manifest.json").write_text(json.dumps(self.manifest))
        self.assertEqual(pack(self.source, self.output)["sharedDirectories"], ["books", "accessoires/baerte"])
        for bad in ("../secret", "/books", "books/../x", "books//x", ".hidden", "my books", "a/b/c/d/e/f/g"):
            with self.subTest(path=bad):
                self.manifest["sharedDirectories"] = [bad]
                with self.assertRaises(PackageError):
                    validate_manifest(self.manifest, {"index.html"})
        for invalid in (["books", "books/other"], ["Books", "books"], ["books", "books"]):
            self.manifest["sharedDirectories"] = invalid
            with self.assertRaises(PackageError):
                validate_manifest(self.manifest, {"index.html"})
        self.manifest["sharedDirectories"] = ["books"]
        self.manifest["permissions"] = []
        with self.assertRaisesRegex(PackageError, "shared-assets"):
            validate_manifest(self.manifest, {"index.html"})

    def test_gallery_registration_requires_scope_and_permission(self):
        self.manifest["galleryDirectories"] = [{"path": "photos"}]
        with self.assertRaisesRegex(PackageError, "photo-save"):
            validate_manifest(self.manifest, {"index.html"})
        self.manifest["permissions"] = ["photo-save"]
        for bad in ("../etc", "/photos", "photos/../secrets",
                    "photos/a//b", "images", "photos/a/b/c/d/e/f"):
            with self.subTest(path=bad):
                self.manifest["galleryDirectories"] = [{"path": bad}]
                with self.assertRaises(PackageError):
                    validate_manifest(self.manifest, {"index.html"})
        self.manifest["galleryDirectories"] = [{"path": "photos", "name": "A"}, {"path": "photos", "name": "B"}]
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})

    def test_requires_network_hosts(self):
        self.manifest["permissions"] = ["network"]
        with self.assertRaises(PackageError):
            validate_manifest(self.manifest, {"index.html"})
        self.manifest["networkHosts"] = ["example.com"]
        self.assertEqual(validate_manifest(self.manifest, {"index.html"})["networkHosts"], ["example.com"])

    def test_rejects_zip_traversal(self):
        with zipfile.ZipFile(self.output, "w") as z:
            z.writestr("manifest.json", json.dumps(self.manifest))
            z.writestr("index.html", "ok")
            z.writestr("../outside.txt", "not ok")
        with self.assertRaises(PackageError):
            validate_package(self.output)

    def test_rejects_archive_symlink(self):
        link = zipfile.ZipInfo("index.html")
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        with zipfile.ZipFile(self.output, "w") as z:
            z.writestr("manifest.json", json.dumps(self.manifest))
            z.writestr(link, "../../../etc/passwd")
        with self.assertRaises(PackageError):
            validate_package(self.output)

    def test_rejects_duplicate_casefold(self):
        with zipfile.ZipFile(self.output, "w") as z:
            z.writestr("manifest.json", json.dumps(self.manifest))
            z.writestr("index.html", "ok")
            z.writestr("INDEX.html", "bad")
        with self.assertRaises(PackageError):
            validate_package(self.output)

    def test_rejects_symlink_in_source(self):
        try:
            (self.source / "link.txt").symlink_to(self.source / "index.html")
        except OSError as error:
            if getattr(error, "winerror", None) == 1314:
                self.skipTest("Windows account cannot create symbolic links")
            raise
        with self.assertRaises(PackageError):
            pack(self.source, self.output)


if __name__ == "__main__":
    unittest.main()