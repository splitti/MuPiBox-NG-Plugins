"""Store groups in app-dates.json must stay readable for every NG version."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {"learning", "games", "streaming", "audiobooks", "music", "creative",
          "information", "entertainment", "tools", "other"}


class StoreCategoryTests(unittest.TestCase):
    def test_groups_are_valid_and_the_file_fits_older_releases(self):
        path = ROOT / "catalog/app-dates.json"
        # NG up to 1.1.3 stops reading at 32 KiB and would lose the dates.
        self.assertLess(path.stat().st_size, 32 * 1024)
        for app, item in json.loads(path.read_text())["apps"].items():
            groups = item.get("storeCategories")
            if groups is None:
                continue
            with self.subTest(app=app):
                self.assertTrue(1 <= len(groups) <= 3)
                self.assertEqual(len(groups), len(set(groups)))
                self.assertLessEqual(set(groups), GROUPS)

    def test_no_catalog_carries_the_new_field(self):
        for name in ("apps", "first-party-apps", "capability-apps"):
            for entry in json.loads((ROOT / f"catalog/{name}.json").read_text())["apps"]:
                self.assertNotIn("storeCategories", entry, entry["id"])


if __name__ == "__main__":
    unittest.main()
