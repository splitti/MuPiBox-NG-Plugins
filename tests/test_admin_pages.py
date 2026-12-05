"""Custom management pages must declare their privileges and app-only folders."""
import copy
import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from mupiapp import PackageError,validate_manifest

ROOT=Path(__file__).resolve().parents[1]
BOOKS=ROOT/"examples/Buecherkiste"

class AdminPagesManifestTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest=json.loads((BOOKS/"manifest.json").read_text(encoding="utf-8"))
        cls.files={str(p.relative_to(BOOKS)).replace("\\","/") for p in BOOKS.rglob("*") if p.is_file()}

    def test_books_admin_page_valid(self):
        m=copy.deepcopy(self.manifest)
        self.assertEqual(validate_manifest(m,self.files)["admin"]["entry"],"admin/index.html")
        self.assertEqual(m["admin"]["directories"],["books"])

    def test_legacy_manifest_unchanged(self):
        m=copy.deepcopy(self.manifest)
        m.pop("admin")
        m.pop("permissionReasons")
        self.assertEqual(validate_manifest(m,self.files)["id"],"community.buecherkiste")

    def test_unsafe_admin_schema_denied(self):
        for mutation in (
            lambda m:m["admin"].update(entry="../etc/passwd"),
            lambda m:m["admin"].update(entry="index.html"),
            lambda m:m["admin"].update(entry="admin/missing.html"),
            lambda m:m["admin"].update(capabilities=["filesystem.root"]),
            lambda m:m["admin"].update(capabilities=["files.write","files.write"]),
            lambda m:m["admin"].update(capabilities=["files.write"],directories=[]),
            lambda m:m["admin"].update(directories=["../../../etc"]),
            lambda m:m["admin"].update(directories=["accessoires"]),
            lambda m:m["admin"].update(shell="sudo"),
            lambda m:m.update(permissionReasons={"root":"I need root"}),
            lambda m:m.update(permissionReasons={"audio":""}),
            lambda m:m.update(permissions=["audio"]),
            lambda m:m.update(runtime="qtquick-scene",entry="index.html"),
        ):
            m=copy.deepcopy(self.manifest)
            mutation(m)
            with self.subTest(m=m),self.assertRaises(PackageError):
                validate_manifest(m,self.files)

if __name__=="__main__":
    unittest.main()


class NativeAdminSurfaceTests(unittest.TestCase):
    def test_native_scope(self):
        manifest = {"apiVersion":"1","id":"community.native-admin","name":"Native Admin",
                    "version":"1.0.0","runtime":"qtquick-scene","entry":"scene.json",
                    "permissions":["storage"],"admin":{"entry":"admin/index.html",
                    "capabilities":["settings.read","settings.write"]}}
        files = {"manifest.json","scene.json","admin/index.html","admin/app.js"}
        self.assertEqual(validate_manifest(manifest,files)["admin"]["entry"],"admin/index.html")
        for asset in ["evil.js","admin/evil.wasm","outside.html"]:
            with self.assertRaises(PackageError):
                validate_manifest(manifest, files | {asset})
        no_admin = dict(manifest)
        no_admin.pop("admin")
        with self.assertRaises(PackageError):
            validate_manifest(no_admin,files)


class AudioRecordingManifestTests(unittest.TestCase):
    def test_audio_recording_demo_and_scope(self):
        demo = ROOT / "examples/admin-audio-recording-demo"
        manifest = json.loads((demo / "manifest.json").read_text(encoding="utf-8"))
        files = {p.relative_to(demo).as_posix() for p in demo.rglob("*") if p.is_file()}
        self.assertEqual(validate_manifest(copy.deepcopy(manifest), files)["id"], "community.admin-audio-demo")
        only_record = copy.deepcopy(manifest)
        only_record["admin"]["capabilities"] = ["audio.record"]
        validate_manifest(only_record, files)
        for mutation in (
            lambda m: m["permissionReasons"].pop("admin.audio.record"),
            lambda m: m["permissionReasons"].update({"admin.audio.record": " "}),
            lambda m: m["admin"].update(directories=[]),
            lambda m: m.update(permissions=[]),
            lambda m: m["admin"].update(capabilities=["files.read"]),
        ):
            changed = copy.deepcopy(manifest)
            mutation(changed)
            with self.subTest(manifest=changed), self.assertRaises(PackageError):
                validate_manifest(changed, files)


class LibraryPickerManifestTests(unittest.TestCase):
    def test_library_read_separate_and_requires_reason(self):
        manifest = {"apiVersion":"1","id":"community.library-picker","name":"Library picker",
                    "version":"1.0.0","runtime":"web","entry":"index.html",
                    "permissions":["storage"],"admin":{"entry":"admin/index.html",
                    "capabilities":["library.read"]},
                    "permissionReasons":{"admin.library.read":"Assign indexed audiobooks"}}
        files = {"manifest.json","index.html","admin/index.html"}
        validate_manifest(copy.deepcopy(manifest),files)
        for capability in ["library.play","library.folders","library.tracks"]:
            changed=copy.deepcopy(manifest)
            changed["admin"]["capabilities"]=[capability]
            with self.assertRaises(PackageError):
                validate_manifest(changed,files)
        manifest["permissionReasons"]={}
        with self.assertRaises(PackageError):
            validate_manifest(manifest,files)
