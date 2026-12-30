import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tools"))
import publish_catalog as pub
from test_catalog import INTEGRATION_PERMISSIONS, PERMISSIONS, validate

class PublicationTests(unittest.TestCase):
    def feeds(self):
        return {f:pub.load(ROOT/"catalog"/(f+".json")) for f in pub.FEEDS}

    def test_versions(self):
        self.assertLess(pub.version("1.2.0-beta.9"),pub.version("1.2.0-beta.14"))
        self.assertLess(pub.version("1.2.0-beta.14"),pub.version("1.2.0"))
        self.assertLess(pub.version("1.2.0"),pub.version("1.2.1-alpha.1"))

    def test_phoniebox_publication_requests_album_control_without_rewriting_old_feed(self):
        feeds = self.feeds()
        # Exercise planning even after this package has been officially published.
        for feed in feeds.values():
            for entry in feed["apps"]:
                if entry["id"] == "community.five-buttons":
                    entry["version"] = "0.1.0-beta.2"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "five-buttons")
        self.assertEqual(set(candidate[4]["permissions"]),
                         {"storage", "playback-control", "media-library-control"})
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(pub.CAPABILITIES["community.five-buttons"],
                         {"storage", "playback-control"})

    def test_all_feeds_valid_and_classified(self):
        feeds = self.feeds()
        for name,data in feeds.items():
            # Empty until the first of these apps is published.
            if name != "integration-apps" or data["apps"]:
                validate(data, INTEGRATION_PERMISSIONS if name == "integration-apps" else PERMISSIONS)
        for slug,asset,builder,dest,manifest,old in pub.plan(feeds):
            self.assertIn(slug,pub.BUILDS)
            self.assertNotIn(slug,pub.EXCLUDED)
            self.assertTrue(not old or pub.version(manifest["version"]) > pub.version(old["version"]))

    def test_new_permissions_only_in_the_integration_catalog(self):
        # Published entries, not only the empty file before the first release.
        entry = dict(self.feeds()["capability-apps"]["apps"][0], id="community.tidal", permissions=["tidal", "playback-control"])
        catalog = {"schema": 1, "apps": [entry]}
        validate(catalog, INTEGRATION_PERMISSIONS)
        with self.assertRaises(ValueError):
            validate(catalog)
        with self.assertRaises(ValueError):
            validate({"schema": 1, "apps": [dict(entry, permissions=["unknown"])]}, INTEGRATION_PERMISSIONS)

    def test_countdown_audio_release_uses_capability_catalog(self):
        feeds = self.feeds()
        for feed in feeds.values():
            for entry in feed["apps"]:
                if entry["id"] == "community.countdown":
                    entry["version"] = "1.1.0"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "countdown")
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(set(candidate[4]["permissions"]),
                         {"storage", "shared-assets", "audio", "media-library-control", "playback-control", "playback"})

    def test_weather_only_in_compatible_catalog(self):
        feeds = self.feeds()
        for feed in feeds.values():
            for e in feed["apps"]:
                if e["id"] == "community.mupi-weather":
                    e["version"] = "0.0.1"
        candidate = next(c for c in pub.plan(feeds) if c[0] == "mupi-weather")
        self.assertEqual(candidate[3], "capability-apps")
        self.assertEqual(set(candidate[4]["permissions"]), {"weather", "storage", "audio"})
        self.assertNotIn("weather", pub.BASE_PERMISSIONS)
        self.assertNotIn("community.mupi-weather", [e["id"] for e in feeds["apps"]["apps"]])

    def test_new_apps_are_enrolled_without_putting_timers_in_legacy_feeds(self):
        feeds=self.feeds()
        # Plan them as new again, also after they have been published.
        fresh={pub.load(ROOT/"examples"/slug/"manifest.json")["id"]
               for slug in ('mupi-escape','mupi-mathe-mission','mupi-rechenspass','mupi-party','mupi-wochenplan')}
        for feed in feeds.values():
            feed["apps"]=[entry for entry in feed["apps"] if entry["id"] not in fresh]
        candidates={row[0]:row for row in pub.plan(feeds)}
        for slug in ['mupi-escape','mupi-mathe-mission','mupi-rechenspass']:
            self.assertIn(slug,candidates)
            self.assertEqual(candidates[slug][3],'apps')
            self.assertLessEqual(set(candidates[slug][4]['permissions']),pub.BASE_PERMISSIONS)
        self.assertEqual(candidates['mupi-party'][3],'capability-apps')
        self.assertEqual(candidates['mupi-wochenplan'][3],'integration-apps')
        self.assertEqual(candidates['mupi-wochenplan'][4]['requires'],{'ng':'1.2.0'})
        self.assertNotIn('timers',pub.BASE_PERMISSIONS)
        self.assertTrue(all('timers' not in row[4]['permissions'] for row in candidates.values() if row[3]!='integration-apps'))

    def test_new_app_requires_explicit_review(self):
        with patch.dict(pub.BUILDS,{},clear=True):
            with self.assertRaisesRegex(ValueError,"Classify every app"):
                pub.plan(self.feeds())

    def test_compatibility_feeds(self):
        feeds=self.feeds()
        for e in feeds["apps"]["apps"]:
            self.assertLessEqual(set(e["permissions"]),pub.BASE_PERMISSIONS)
        for e in feeds["capability-apps"]["apps"]:
            self.assertIn(set(e["permissions"]),
                          (pub.CAPABILITIES[e["id"]], pub.PUBLICATION_CAPABILITIES[e["id"]]))

    def test_newer_version_selected_over_legacy(self):
        feeds=self.feeds()
        # A newer capability entry must not be replaced with a legacy release.
        id="community.fotospass"
        candidate=next(e for e in feeds["capability-apps"]["apps"] if e["id"]==id)
        candidate["version"]="99.0.0"
        self.assertNotIn(id,[c[4]["id"] for c in pub.plan(feeds)])

    def test_store_feed_is_current_and_complete(self):
        feeds = self.feeds()
        dates = pub.load(ROOT/"catalog/app-dates.json")
        expected = pub.store_feed(feeds,dates)
        self.assertEqual(pub.load(ROOT/"catalog/store-v2.json"),expected,
                         "run tools/publish_catalog.py --store-feed")
        entries = {e["id"]:e for e in expected["apps"]}
        self.assertEqual(set(entries),{e["id"] for d in feeds.values() for e in d["apps"]})
        # The version older boxes drop because of its permissions.
        self.assertIn("playback",entries["community.countdown"]["permissions"])
        self.assertEqual(entries["community.buecherkiste"]["storeCategories"][0],"audiobooks")

    def test_store_feed_names_the_oldest_release(self):
        entry = {"id":"community.wled","version":"0.1.0"}
        feed = pub.store_feed({"capability-apps":{"apps":[entry]}},{"apps":{}})
        self.assertEqual(feed["apps"][0]["minNg"],"1.2.0")
        self.assertEqual(feed["apps"][0]["storeCategories"],["smart-home"])

    def test_integration_apps_stay_out_of_the_older_catalogs(self):
        integrations = {"community.wled","community.audiobookshelf","community.mupi-homeassistant","community.mupi-links","community.tidal"}
        feeds = self.feeds()
        for feed in ("apps","first-party-apps","capability-apps"):
            self.assertFalse(integrations & {e["id"] for e in feeds[feed]["apps"]},feed)
        feeds["integration-apps"]["apps"] = []
        planned = {c[4]["id"]:c[3] for c in pub.plan(feeds) if c[4]["id"] in integrations}
        self.assertEqual(planned,dict.fromkeys(integrations,"integration-apps"))
        for app in integrations:
            with patch.dict(pub.PUBLICATION_CAPABILITIES,{app:{"storage"}}):
                with self.assertRaisesRegex(ValueError,"Unreviewed capability set"):
                    pub.plan(feeds)
        entry = {"id":"community.mupi-homeassistant","version":"0.1.2"}
        feed = pub.store_feed({"integration-apps":{"apps":[entry]}},{"apps":{}})
        self.assertEqual(feed["apps"][0]["storeCategories"],["smart-home"])

    def test_required_release_matches_the_manifest(self):
        for slug in set(pub.BUILDS):
            manifest = pub.load(ROOT/"examples"/slug/"manifest.json")
            self.assertEqual(manifest.get("requires",{}).get("ng"),pub.MIN_NG.get(manifest["id"]),slug)

if __name__=="__main__":
    unittest.main()
